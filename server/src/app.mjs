import http from 'node:http';
import {
  SHARE_CODE_REGEX,
  generateClassInviteCode,
  generateId,
  generateSessionToken,
  generateShareCode,
  hashPassword,
  hashSessionToken,
  normalizeClassInviteCode,
  verifyDummyPassword,
  verifyPassword,
} from './crypto.mjs';
import {
  getStorageMetrics,
  hardDeleteClass,
  hardDeleteUser,
  purgeExpiredRecords,
  reclaimDiskSpace,
  runInTransaction,
} from './db.mjs';

export const SESSION_COOKIE_NAME = 'physim_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_JSON_BODY_BYTES = 8 * 1024 * 1024; // 8 MiB for rich 3D scene snapshots
const MAX_INVITE_TTL_MS = 366 * 24 * 60 * 60 * 1000; // 1 year max expiration

class HttpError extends Error {
  constructor(status, message, code = undefined) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

function isSecureRequest(req, forceInsecureCookies = false) {
  if (forceInsecureCookies) return false;
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  if (proto === 'https') return true;
  if (req.socket && req.socket.encrypted) return true;
  return process.env.NODE_ENV === 'production';
}

function buildSessionCookie(rawToken, secure) {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

function buildClearSessionCookie(secure) {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || '127.0.0.1';
}

async function readJsonBody(req) {
  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    throw new HttpError(415, 'Content-Type must be application/json.');
  }
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_JSON_BODY_BYTES) {
      throw new HttpError(413, 'Request payload too large.');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new HttpError(400, 'JSON body must be an object.');
    }
    return parsed;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(400, 'Malformed JSON request body.');
  }
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(body);
}

function safeJsonParse(raw, fallback) {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function validateUsername(raw) {
  if (typeof raw !== 'string') {
    throw new HttpError(400, 'Username is required.');
  }
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 2 || trimmed.length > 48) {
    throw new HttpError(400, 'Username must be between 2 and 48 characters.');
  }
  return trimmed;
}

function validateEmail(raw) {
  if (typeof raw !== 'string') {
    throw new HttpError(400, 'Email address is required.');
  }
  const trimmed = raw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) || trimmed.length > 120) {
    throw new HttpError(400, 'Please provide a valid email address.');
  }
  return trimmed;
}

function validatePassword(raw) {
  if (typeof raw !== 'string' || raw.length < 8 || raw.length > 128) {
    throw new HttpError(400, 'Password must be between 8 and 128 characters.');
  }
  return raw;
}

function serializeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.username,
    username: row.username,
    email: row.email,
    role: row.role,
    avatar: row.avatar || '🔬',
    classId: row.class_id || '',
    className: row.class_name || 'Unassigned',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function serializeClass(row, callerRole = 'guest') {
  const hideInstructor =
    callerRole !== 'super_admin' &&
    (row.instructor_role === 'admin' || row.instructor_role === 'super_admin');
  return {
    id: row.id,
    name: row.name,
    course: row.course,
    instructorId: hideInstructor ? null : row.instructor_id || null,
    instructorName: hideInstructor ? null : row.instructor_name || null,
    studentCount: Number(row.student_count || 0),
    createdAt: row.created_at,
  };
}

function serializeInviteCode(row, callerRole = 'instructor') {
  const hideCreator =
    callerRole !== 'super_admin' &&
    (row.creator_role === 'admin' || row.creator_role === 'super_admin');
  return {
    id: row.id,
    classId: row.class_id,
    className: row.class_name || 'Class',
    course: row.class_course || 'em',
    code: row.code_formatted,
    createdById: hideCreator ? null : row.created_by_id || null,
    createdByName: hideCreator ? 'Administrator' : row.created_by_name || 'Instructor',
    expiresAt: row.expires_at,
    createdAt: row.created_at,
  };
}

function serializeAssignment(row, targetsByAssnId = new Map(), classNameById = new Map()) {
  const targets = targetsByAssnId.get(row.id) || [];
  const targetScope = row.target_scope === 'users' ? 'users' : 'class';
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle || '',
    topic: row.topic || '',
    description: row.description || '',
    course: row.course || 'em',
    classId: row.class_id || null,
    className: row.class_id ? classNameById.get(row.class_id) || row.class_name || null : null,
    targetScope,
    targetUserIds: targets.map(t => t.id),
    targetUsers: targets,
    dueDate: row.due_date || '',
    assignedBy: row.assigned_by_name || 'Instructor',
    assignedById: row.assigned_by_id || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    objectives: safeJsonParse(row.objectives_json, []),
    fixedParameters: safeJsonParse(row.fixed_params_json, {}),
    rubric: safeJsonParse(row.rubric_json, {
      hypothesisMax: 20,
      dataAccuracyMax: 40,
      analysisMax: 25,
      explanationMax: 15,
      totalMax: 100,
    }),
  };
}

function serializeScene(row) {
  return {
    id: row.id,
    shareCode: row.share_code || '',
    userId: row.user_id,
    userName: row.username || 'User',
    userEmail: row.email || '',
    userRole: row.user_role || 'student',
    title: row.title,
    description: row.description || '',
    mode: row.mode,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    snapshot: safeJsonParse(row.snapshot_json, {}),
  };
}

function serializePublicSharedScene(row) {
  return {
    shareCode: row.share_code,
    title: row.title,
    description: row.description || '',
    mode: row.mode,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    snapshot: safeJsonParse(row.snapshot_json, {}),
  };
}

function serializeAutoSave(row) {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.username || 'User',
    userEmail: row.email || '',
    userRole: row.user_role || 'student',
    mode: row.mode,
    updatedAt: row.updated_at,
    snapshot: safeJsonParse(row.snapshot_json, {}),
  };
}

function serializeSession(row) {
  return {
    userId: row.user_id,
    userName: row.username || 'User',
    userEmail: row.email || '',
    userRole: row.user_role || 'student',
    ipAddress: row.ip_address || '',
    userAgent: row.user_agent || '',
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  };
}

function serializeSubmission(row, commentsBySubId) {
  return {
    id: row.id,
    assignmentId: row.assignment_id,
    assignmentTitle: row.assignment_title || 'Physics Lab Assignment',
    studentId: row.student_id,
    studentName: row.student_name || 'Student',
    studentEmail: row.student_email || '',
    studentRole: row.student_role || 'student',
    classId: row.class_id || row.student_class_id || '',
    className: row.class_name || row.student_class_name || 'Unassigned',
    status: row.status,
    submittedAt: row.submitted_at || undefined,
    updatedAt: row.updated_at,
    hypothesis: row.hypothesis || '',
    dataTable: safeJsonParse(row.data_table_json, []),
    analysisExplanation: row.analysis_explanation || '',
    conclusion: row.conclusion || '',
    sceneSnapshot: safeJsonParse(row.scene_snapshot_json, {}),
    grade: row.grade !== null && row.grade !== undefined ? Number(row.grade) : undefined,
    feedback: row.feedback || undefined,
    gradedAt: row.graded_at || undefined,
    gradedBy: row.graded_by_name || undefined,
    comments: commentsBySubId.get(row.id) || [],
  };
}

/**
 * Strict Admin Isolation Policy:
 * - No one can manage/edit/delete a `super_admin` record via admin management endpoints.
 * - `super_admin` can manage `student`, `instructor`, and `admin`.
 * - Regular `admin` can ONLY manage `student` and `instructor` (ZERO access to `admin` or `super_admin`).
 */
export function canAdminManageTargetRole(callerRole, targetRole) {
  if (targetRole === 'super_admin') return false;
  if (callerRole === 'super_admin') {
    return targetRole === 'student' || targetRole === 'instructor' || targetRole === 'admin';
  }
  if (callerRole === 'admin') {
    return targetRole === 'student' || targetRole === 'instructor';
  }
  return false;
}

export function createApiServer(db, options = {}) {
  const forceInsecureCookies = Boolean(options.forceInsecureCookies);
  const authRateLimitMax = options.authRateLimitMax ?? 25;
  const authRateLimitWindowMs = options.authRateLimitWindowMs ?? 60_000;
  const sweepIntervalMs = options.sweepIntervalMs ?? 5 * 60_000;
  const rateBuckets = new Map();

  // Periodic background sweep to hard-delete expired sessions & expired class join codes
  let sweepTimer = null;
  if (sweepIntervalMs > 0) {
    sweepTimer = setInterval(() => {
      try {
        purgeExpiredRecords(db);
      } catch {
        // Ignore sweep error if DB is closing
      }
    }, sweepIntervalMs);
    if (typeof sweepTimer.unref === 'function') {
      sweepTimer.unref();
    }
  }

  function checkAuthRateLimit(req) {
    if (authRateLimitMax <= 0) return;
    const ip = getClientIp(req);
    const now = Date.now();
    const cutoff = now - authRateLimitWindowMs;
    const prev = (rateBuckets.get(ip) || []).filter(ts => ts > cutoff);
    if (prev.length >= authRateLimitMax) {
      throw new HttpError(429, 'Too many authentication attempts. Please wait a minute and try again.');
    }
    prev.push(now);
    rateBuckets.set(ip, prev);
  }

  function getUserByIdWithClass(userId) {
    return db
      .prepare(
        `SELECT u.*, c.name AS class_name
         FROM users u
         LEFT JOIN classes c ON c.id = u.class_id
         WHERE u.id = ?`
      )
      .get(userId);
  }

  function generateUniqueShareCode() {
    const check = db.prepare(`SELECT 1 FROM saved_scenes WHERE share_code = ? LIMIT 1`);
    for (let i = 0; i < 20; i++) {
      const code = generateShareCode();
      if (!check.get(code)) return code;
    }
    throw new HttpError(500, 'Could not allocate unique scene share code.');
  }

  function generateUniqueInviteCode() {
    const check = db.prepare(`SELECT 1 FROM class_invite_codes WHERE code_normalized = ? LIMIT 1`);
    for (let i = 0; i < 20; i++) {
      const pair = generateClassInviteCode();
      if (!check.get(pair.normalized)) return pair;
    }
    throw new HttpError(500, 'Could not allocate unique class join code.');
  }

  function assertUniqueIdentity({ username, email, excludeUserId = null, excludeRequestId = null }) {
    if (username) {
      const uLower = username.toLowerCase();
      const conflictUser = excludeUserId
        ? db
            .prepare(`SELECT id FROM users WHERE username_lower = ? AND id != ? LIMIT 1`)
            .get(uLower, excludeUserId)
        : db.prepare(`SELECT id FROM users WHERE username_lower = ? LIMIT 1`).get(uLower);
      if (conflictUser) {
        throw new HttpError(409, 'Username is already taken.');
      }
      const conflictReq = excludeRequestId
        ? db
            .prepare(
              `SELECT id FROM pending_admin_requests
               WHERE username_lower = ? AND status = 'pending' AND id != ? LIMIT 1`
            )
            .get(uLower, excludeRequestId)
        : db
            .prepare(
              `SELECT id FROM pending_admin_requests
               WHERE username_lower = ? AND status = 'pending' LIMIT 1`
            )
            .get(uLower);
      if (conflictReq) {
        throw new HttpError(409, 'Username is already reserved by a pending registration.');
      }
    }

    if (email) {
      const eLower = email.toLowerCase();
      const conflictUser = excludeUserId
        ? db
            .prepare(`SELECT id FROM users WHERE email_lower = ? AND id != ? LIMIT 1`)
            .get(eLower, excludeUserId)
        : db.prepare(`SELECT id FROM users WHERE email_lower = ? LIMIT 1`).get(eLower);
      if (conflictUser) {
        throw new HttpError(409, 'Email address is already registered.');
      }
      const conflictReq = excludeRequestId
        ? db
            .prepare(
              `SELECT id FROM pending_admin_requests
               WHERE email_lower = ? AND status = 'pending' AND id != ? LIMIT 1`
            )
            .get(eLower, excludeRequestId)
        : db
            .prepare(
              `SELECT id FROM pending_admin_requests
               WHERE email_lower = ? AND status = 'pending' LIMIT 1`
            )
            .get(eLower);
      if (conflictReq) {
        throw new HttpError(409, 'Email address already has a pending Administrator request.');
      }
    }
  }

  function resolveOrCreateClass({ classId, className, course = 'em', instructorId = null, allowCreate = false }) {
    if (classId) {
      const byId = db.prepare(`SELECT * FROM classes WHERE id = ?`).get(classId);
      if (byId) return byId;
    }
    if (className && typeof className === 'string' && className.trim()) {
      const trimmed = className.trim();
      const byName = db
        .prepare(`SELECT * FROM classes WHERE name_lower = ?`)
        .get(trimmed.toLowerCase());
      if (byName) return byName;
      if (allowCreate) {
        const id = generateId('cls');
        const now = new Date().toISOString();
        const validCourse = course === 'mechanics' ? 'mechanics' : 'em';
        db.prepare(
          `INSERT INTO classes (id, name, name_lower, course, instructor_id, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        ).run(id, trimmed, trimmed.toLowerCase(), validCourse, instructorId, now);
        return db.prepare(`SELECT * FROM classes WHERE id = ?`).get(id);
      }
    }
    return null;
  }

  /**
   * Issues a single active session for `userId`, deleting any prior session for that user.
   */
  function issueSingleSession(userId, req) {
    const { rawToken, tokenHash } = generateSessionToken();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();
    const ua = String(req.headers['user-agent'] || '').slice(0, 250);
    const ip = getClientIp(req);

    runInTransaction(db, () => {
      db.prepare(`DELETE FROM sessions WHERE user_id = ?`).run(userId);
      db.prepare(
        `INSERT INTO sessions (token_hash, user_id, created_at, expires_at, user_agent, ip_address)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(tokenHash, userId, now.toISOString(), expiresAt, ua, ip);
    });

    return rawToken;
  }

  function resolveCaller(req) {
    const cookies = parseCookies(req.headers.cookie);
    const rawToken = cookies[SESSION_COOKIE_NAME];
    if (!rawToken) {
      return { authenticated: false, role: 'guest', user: null, staleCookie: false, tokenHash: null };
    }

    const tokenHash = hashSessionToken(rawToken);
    const row = db
      .prepare(
        `SELECT s.token_hash, s.expires_at, u.*, c.name AS class_name
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         LEFT JOIN classes c ON c.id = u.class_id
         WHERE s.token_hash = ?`
      )
      .get(tokenHash);

    if (!row) {
      return { authenticated: false, role: 'guest', user: null, staleCookie: true, tokenHash: null };
    }

    if (new Date(row.expires_at).getTime() <= Date.now()) {
      db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash);
      reclaimDiskSpace(db);
      return { authenticated: false, role: 'guest', user: null, staleCookie: true, tokenHash: null };
    }

    return {
      authenticated: true,
      role: row.role,
      user: row,
      staleCookie: false,
      tokenHash,
    };
  }

  function requireAuth(caller) {
    if (!caller.authenticated || !caller.user) {
      throw new HttpError(401, 'Authentication required. Please sign in to continue.', 'AUTH_REQUIRED');
    }
    return caller.user;
  }

  function requireRoles(caller, allowedRoles) {
    const user = requireAuth(caller);
    if (!allowedRoles.includes(user.role)) {
      throw new HttpError(403, 'You do not have permission to perform this action.', 'FORBIDDEN');
    }
    return user;
  }

  function getInstructorClassIds(instructorUser) {
    const rows = db
      .prepare(`SELECT id FROM classes WHERE instructor_id = ? OR id = ?`)
      .all(instructorUser.id, instructorUser.class_id || '');
    return rows.map(r => r.id);
  }

  function loadClassNameMap() {
    const map = new Map();
    const rows = db.prepare(`SELECT id, name FROM classes`).all();
    for (const r of rows) map.set(r.id, r.name);
    return map;
  }

  function loadAssignmentTargetsMap(assignmentIds, callerRole) {
    const map = new Map();
    if (!assignmentIds || assignmentIds.length === 0) return map;
    const placeholders = assignmentIds.map(() => '?').join(',');
    const rows = db
      .prepare(
        `SELECT at.assignment_id, u.id, u.username, u.email, u.role
         FROM assignment_targets at
         JOIN users u ON u.id = at.user_id
         WHERE at.assignment_id IN (${placeholders})
         ORDER BY u.username ASC`
      )
      .all(...assignmentIds);

    for (const r of rows) {
      // Never expose admin/super_admin targets to non-super-admins
      if (callerRole !== 'super_admin' && (r.role === 'admin' || r.role === 'super_admin')) {
        continue;
      }
      const list = map.get(r.assignment_id) || [];
      list.push({ id: r.id, name: r.username, email: r.email });
      map.set(r.assignment_id, list);
    }
    return map;
  }

  function serializeAssignmentRows(rows, callerRole) {
    if (!rows || rows.length === 0) return [];
    const classNameMap = loadClassNameMap();
    const targetsMap = loadAssignmentTargetsMap(
      rows.map(r => r.id),
      callerRole
    );
    return rows.map(r => serializeAssignment(r, targetsMap, classNameMap));
  }

  function isUserAssignedToAssignment(user, assignmentRow) {
    if (!user || !assignmentRow) return false;
    if (assignmentRow.target_scope === 'users') {
      const hit = db
        .prepare(`SELECT 1 FROM assignment_targets WHERE assignment_id = ? AND user_id = ? LIMIT 1`)
        .get(assignmentRow.id, user.id);
      return Boolean(hit);
    }
    // Class-wide target
    return Boolean(assignmentRow.class_id && user.class_id && assignmentRow.class_id === user.class_id);
  }

  function listAssignedLabReportsForUser(user) {
    if (!user) return [];
    const rows = db
      .prepare(
        `SELECT a.*
         FROM assignments a
         WHERE (a.target_scope = 'class' AND a.class_id IS NOT NULL AND a.class_id = ?)
            OR (a.target_scope = 'users' AND EXISTS (
                  SELECT 1 FROM assignment_targets t
                  WHERE t.assignment_id = a.id AND t.user_id = ?
               ))
         ORDER BY a.created_at DESC`
      )
      .all(user.class_id || '__none__', user.id);
    return serializeAssignmentRows(rows, user.role);
  }

  function listManagedAssignmentsForCaller(user) {
    if (!user) return [];
    if (user.role === 'super_admin') {
      const rows = db.prepare(`SELECT * FROM assignments ORDER BY created_at DESC`).all();
      return serializeAssignmentRows(rows, 'super_admin');
    }
    if (user.role === 'admin') {
      const rows = db
        .prepare(
          `SELECT a.*
           FROM assignments a
           LEFT JOIN users u ON u.id = a.assigned_by_id
           WHERE a.assigned_by_id = ?
              OR a.assigned_by_id IS NULL
              OR u.role IN ('student', 'instructor')
           ORDER BY a.created_at DESC`
        )
        .all(user.id);
      return serializeAssignmentRows(rows, 'admin');
    }
    if (user.role === 'instructor') {
      const classIds = getInstructorClassIds(user);
      if (classIds.length === 0) {
        const rows = db
          .prepare(`SELECT * FROM assignments WHERE assigned_by_id = ? ORDER BY created_at DESC`)
          .all(user.id);
        return serializeAssignmentRows(rows, 'instructor');
      }
      const ph = classIds.map(() => '?').join(',');
      const rows = db
        .prepare(
          `SELECT * FROM assignments
           WHERE assigned_by_id = ? OR class_id IN (${ph})
           ORDER BY created_at DESC`
        )
        .all(user.id, ...classIds);
      return serializeAssignmentRows(rows, 'instructor');
    }
    return [];
  }

  function listInviteCodesForCaller(user) {
    purgeExpiredRecords(db);
    if (!user) return [];
    if (user.role === 'admin' || user.role === 'super_admin') {
      const rows = db
        .prepare(
          `SELECT ic.*, c.name AS class_name, c.course AS class_course, u.role AS creator_role
           FROM class_invite_codes ic
           JOIN classes c ON c.id = ic.class_id
           LEFT JOIN users u ON u.id = ic.created_by_id
           ORDER BY ic.expires_at ASC`
        )
        .all();
      return rows.map(r => serializeInviteCode(r, user.role));
    }
    if (user.role === 'instructor') {
      const classIds = getInstructorClassIds(user);
      if (classIds.length === 0) return [];
      const ph = classIds.map(() => '?').join(',');
      const rows = db
        .prepare(
          `SELECT ic.*, c.name AS class_name, c.course AS class_course, u.role AS creator_role
           FROM class_invite_codes ic
           JOIN classes c ON c.id = ic.class_id
           LEFT JOIN users u ON u.id = ic.created_by_id
           WHERE ic.class_id IN (${ph})
           ORDER BY ic.expires_at ASC`
        )
        .all(...classIds);
      return rows.map(r => serializeInviteCode(r, user.role));
    }
    return [];
  }

  function loadCommentsMap(submissionIds, callerRole) {
    const map = new Map();
    if (!submissionIds || submissionIds.length === 0) return map;
    const placeholders = submissionIds.map(() => '?').join(',');
    const rows = db
      .prepare(
        `SELECT sc.*, u.role AS live_author_role
         FROM submission_comments sc
         LEFT JOIN users u ON u.id = sc.author_id
         WHERE sc.submission_id IN (${placeholders})
         ORDER BY sc.created_at ASC`
      )
      .all(...submissionIds);

    for (const r of rows) {
      // Mask super_admin author_id from non-super-admin callers
      const isProtectedAuthor =
        callerRole !== 'super_admin' &&
        (r.live_author_role === 'super_admin' || r.author_role === 'super_admin');
      const list = map.get(r.submission_id) || [];
      list.push({
        id: r.id,
        authorId: isProtectedAuthor ? 'protected' : r.author_id,
        authorName: r.author_name,
        authorRole: r.author_role,
        text: r.text,
        timestamp: r.created_at,
      });
      map.set(r.submission_id, list);
    }
    return map;
  }

  function listAllClasses(callerRole = 'guest') {
    const rows = db
      .prepare(
        `SELECT c.*,
                inst.username AS instructor_name,
                inst.role AS instructor_role,
                (SELECT COUNT(*) FROM users stu WHERE stu.class_id = c.id AND stu.role = 'student') AS student_count
         FROM classes c
         LEFT JOIN users inst ON inst.id = c.instructor_id
         ORDER BY c.created_at ASC`
      )
      .all();
    return rows.map(r => serializeClass(r, callerRole));
  }

  function buildBootstrapPayload(caller) {
    const classes = listAllClasses(caller.role);

    // Guests get ZERO assigned lab reports (blank Lab Reports panel)
    if (!caller.authenticated || !caller.user) {
      return {
        authenticated: false,
        role: 'guest',
        user: null,
        classes,
        assignments: [],
        managedAssignments: [],
        classInviteCodes: [],
        savedScenes: [],
        studentScenes: [],
        autoSaves: {},
        mySubmissions: [],
        teacherRoster: [],
        teacherSubmissions: [],
        pendingAdminRequestCount: 0,
      };
    }

    const user = caller.user;

    // Strictly only lab reports explicitly assigned to this user (blank if none)
    const assignments = listAssignedLabReportsForUser(user);
    const managedAssignments = listManagedAssignmentsForCaller(user);
    const classInviteCodes = listInviteCodesForCaller(user);

    // Caller's own saved scenes
    const ownSceneRows = db
      .prepare(
        `SELECT s.*, u.username, u.email, u.role AS user_role
         FROM saved_scenes s
         JOIN users u ON u.id = s.user_id
         WHERE s.user_id = ?
         ORDER BY s.updated_at DESC`
      )
      .all(user.id);
    const savedScenes = ownSceneRows.map(serializeScene);

    // Caller's own auto-saves keyed by simulation mode
    const ownAutoRows = db
      .prepare(`SELECT mode, snapshot_json FROM auto_saves WHERE user_id = ?`)
      .all(user.id);
    const autoSaves = {};
    for (const r of ownAutoRows) {
      autoSaves[r.mode] = safeJsonParse(r.snapshot_json, null);
    }

    // Caller's own lab submissions
    const mySubRows = db
      .prepare(
        `SELECT sub.*, a.title AS assignment_title,
                u.username AS student_name, u.email AS student_email, u.role AS student_role,
                u.class_id AS student_class_id,
                COALESCE(c.name, uc.name) AS class_name,
                uc.name AS student_class_name
         FROM submissions sub
         JOIN assignments a ON a.id = sub.assignment_id
         JOIN users u ON u.id = sub.student_id
         LEFT JOIN classes c ON c.id = sub.class_id
         LEFT JOIN classes uc ON uc.id = u.class_id
         WHERE sub.student_id = ?
         ORDER BY sub.updated_at DESC`
      )
      .all(user.id);
    const myComments = loadCommentsMap(
      mySubRows.map(r => r.id),
      user.role
    );
    const mySubmissions = mySubRows.map(r => serializeSubmission(r, myComments));

    let teacherRoster = [];
    let teacherSubmissions = [];
    let studentScenes = [];

    if (user.role === 'instructor') {
      const classIds = getInstructorClassIds(user);
      if (classIds.length > 0) {
        const ph = classIds.map(() => '?').join(',');
        const rosterRows = db
          .prepare(
            `SELECT u.*, c.name AS class_name
             FROM users u
             LEFT JOIN classes c ON c.id = u.class_id
             WHERE u.role = 'student' AND u.class_id IN (${ph})
             ORDER BY u.username ASC`
          )
          .all(...classIds);
        teacherRoster = rosterRows.map(serializeUser);

        const subRows = db
          .prepare(
            `SELECT sub.*, a.title AS assignment_title,
                    u.username AS student_name, u.email AS student_email, u.role AS student_role,
                    u.class_id AS student_class_id,
                    COALESCE(c.name, uc.name) AS class_name,
                    uc.name AS student_class_name
             FROM submissions sub
             JOIN assignments a ON a.id = sub.assignment_id
             JOIN users u ON u.id = sub.student_id
             LEFT JOIN classes c ON c.id = sub.class_id
             LEFT JOIN classes uc ON uc.id = u.class_id
             WHERE u.role = 'student' AND (u.class_id IN (${ph}) OR sub.class_id IN (${ph}))
             ORDER BY sub.updated_at DESC`
          )
          .all(...classIds, ...classIds);
        const commentsMap = loadCommentsMap(
          subRows.map(r => r.id),
          user.role
        );
        teacherSubmissions = subRows.map(r => serializeSubmission(r, commentsMap));

        const stuSceneRows = db
          .prepare(
            `SELECT s.*, u.username, u.email, u.role AS user_role
             FROM saved_scenes s
             JOIN users u ON u.id = s.user_id
             WHERE u.role = 'student' AND u.class_id IN (${ph})
             ORDER BY s.updated_at DESC`
          )
          .all(...classIds);
        studentScenes = stuSceneRows.map(serializeScene);
      }
    } else if (user.role === 'admin' || user.role === 'super_admin') {
      const rosterRows = db
        .prepare(
          `SELECT u.*, c.name AS class_name
           FROM users u
           LEFT JOIN classes c ON c.id = u.class_id
           WHERE u.role = 'student'
           ORDER BY u.username ASC`
        )
        .all();
      teacherRoster = rosterRows.map(serializeUser);

      const allowedSubRoles =
        user.role === 'super_admin' ? `('student', 'instructor', 'admin')` : `('student', 'instructor')`;
      const subRows = db
        .prepare(
          `SELECT sub.*, a.title AS assignment_title,
                  u.username AS student_name, u.email AS student_email, u.role AS student_role,
                  u.class_id AS student_class_id,
                  COALESCE(c.name, uc.name) AS class_name,
                  uc.name AS student_class_name
           FROM submissions sub
           JOIN assignments a ON a.id = sub.assignment_id
           JOIN users u ON u.id = sub.student_id
           LEFT JOIN classes c ON c.id = sub.class_id
           LEFT JOIN classes uc ON uc.id = u.class_id
           WHERE u.role IN ${allowedSubRoles}
           ORDER BY sub.updated_at DESC`
        )
        .all();
      const commentsMap = loadCommentsMap(
        subRows.map(r => r.id),
        user.role
      );
      teacherSubmissions = subRows.map(r => serializeSubmission(r, commentsMap));
    }

    let pendingAdminRequestCount = 0;
    if (user.role === 'super_admin') {
      const cnt = db
        .prepare(`SELECT COUNT(*) AS cnt FROM pending_admin_requests WHERE status = 'pending'`)
        .get();
      pendingAdminRequestCount = Number(cnt?.cnt || 0);
    }

    return {
      authenticated: true,
      role: user.role,
      user: serializeUser(user),
      classes,
      assignments,
      managedAssignments,
      classInviteCodes,
      savedScenes,
      studentScenes,
      autoSaves,
      mySubmissions,
      teacherRoster,
      teacherSubmissions,
      pendingAdminRequestCount,
    };
  }

  function buildAdminOverview(adminUser) {
    purgeExpiredRecords(db);
    const isSuper = adminUser.role === 'super_admin';
    const roleFilterSql = isSuper
      ? `('student', 'instructor', 'admin')`
      : `('student', 'instructor')`;

    const userRows = db
      .prepare(
        `SELECT u.*, c.name AS class_name
         FROM users u
         LEFT JOIN classes c ON c.id = u.class_id
         WHERE u.role IN ${roleFilterSql}
         ORDER BY
           CASE u.role WHEN 'admin' THEN 1 WHEN 'instructor' THEN 2 ELSE 3 END,
           u.created_at DESC`
      )
      .all();

    const sessionRows = db
      .prepare(
        `SELECT s.user_id, s.created_at, s.expires_at, s.ip_address, s.user_agent,
                u.username, u.email, u.role AS user_role
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE u.role IN ${roleFilterSql}
         ORDER BY s.created_at DESC`
      )
      .all();

    const sceneRows = db
      .prepare(
        `SELECT s.*, u.username, u.email, u.role AS user_role
         FROM saved_scenes s
         JOIN users u ON u.id = s.user_id
         WHERE u.role IN ${roleFilterSql}
         ORDER BY s.updated_at DESC`
      )
      .all();

    const autoSaveRows = db
      .prepare(
        `SELECT a.*, u.username, u.email, u.role AS user_role
         FROM auto_saves a
         JOIN users u ON u.id = a.user_id
         WHERE u.role IN ${roleFilterSql}
         ORDER BY a.updated_at DESC`
      )
      .all();

    const subRows = db
      .prepare(
        `SELECT sub.*, assn.title AS assignment_title,
                u.username AS student_name, u.email AS student_email, u.role AS student_role,
                u.class_id AS student_class_id,
                COALESCE(c.name, uc.name) AS class_name,
                uc.name AS student_class_name
         FROM submissions sub
         JOIN assignments assn ON assn.id = sub.assignment_id
         JOIN users u ON u.id = sub.student_id
         LEFT JOIN classes c ON c.id = sub.class_id
         LEFT JOIN classes uc ON uc.id = u.class_id
         WHERE u.role IN ${roleFilterSql}
         ORDER BY sub.updated_at DESC`
      )
      .all();

    const commentsMap = loadCommentsMap(
      subRows.map(r => r.id),
      adminUser.role
    );

    let pendingAdminRequests = [];
    if (isSuper) {
      const reqRows = db
        .prepare(
          `SELECT r.*, rev.username AS reviewed_by_name
           FROM pending_admin_requests r
           LEFT JOIN users rev ON rev.id = r.reviewed_by
           WHERE r.status = 'pending'
           ORDER BY r.created_at DESC`
        )
        .all();
      pendingAdminRequests = reqRows.map(r => ({
        id: r.id,
        username: r.username,
        email: r.email,
        avatar: r.avatar,
        status: r.status,
        createdAt: r.created_at,
        reviewedAt: r.reviewed_at || null,
        reviewedByName: r.reviewed_by_name || null,
      }));
    }

    return {
      users: userRows.map(serializeUser),
      sessions: sessionRows.map(serializeSession),
      pendingAdminRequests,
      classes: listAllClasses(adminUser.role),
      classInviteCodes: listInviteCodesForCaller(adminUser),
      savedScenes: sceneRows.map(serializeScene),
      autoSaves: autoSaveRows.map(serializeAutoSave),
      assignments: listManagedAssignmentsForCaller(adminUser),
      submissions: subRows.map(r => serializeSubmission(r, commentsMap)),
      storageMetrics: getStorageMetrics(db, options.dbPath || null, isSuper),
    };
  }

  function validateAndResolveAssignmentTargets({
    user,
    targetScope,
    classId,
    targetUserIds,
  }) {
    const scope = targetScope === 'users' ? 'users' : 'class';
    let resolvedClassId = classId ? String(classId).trim() : null;

    if (resolvedClassId) {
      const cls = db.prepare(`SELECT id FROM classes WHERE id = ?`).get(resolvedClassId);
      if (!cls) throw new HttpError(404, 'Selected class does not exist.');
      if (user.role === 'instructor') {
        const instClassIds = getInstructorClassIds(user);
        if (!instClassIds.includes(resolvedClassId)) {
          throw new HttpError(403, 'You can only assign lab reports to classes you teach.');
        }
      }
    } else if (scope === 'class') {
      if (user.role === 'instructor') {
        const instClassIds = getInstructorClassIds(user);
        resolvedClassId = instClassIds[0] || null;
      }
    }

    if (scope === 'class') {
      if (!resolvedClassId) {
        throw new HttpError(400, 'Please select a target class for a class-wide lab assignment.');
      }
      return { targetScope: 'class', classId: resolvedClassId, targetUserIds: [] };
    }

    // Specific users targeting
    const uniqueIds = Array.from(
      new Set(
        (Array.isArray(targetUserIds) ? targetUserIds : [])
          .map(x => String(x || '').trim())
          .filter(Boolean)
      )
    );
    if (uniqueIds.length === 0) {
      throw new HttpError(400, 'Please select at least one recipient user for this targeted lab assignment.');
    }

    const instClassIds = user.role === 'instructor' ? getInstructorClassIds(user) : [];
    const ph = uniqueIds.map(() => '?').join(',');
    const targetRows = db
      .prepare(`SELECT id, role, class_id FROM users WHERE id IN (${ph})`)
      .all(...uniqueIds);

    if (targetRows.length !== uniqueIds.length) {
      throw new HttpError(404, 'One or more selected recipient users do not exist.');
    }

    for (const t of targetRows) {
      if (t.role === 'super_admin') {
        throw new HttpError(403, 'Cannot target the protected Super Administrator account.');
      }
      if (user.role === 'instructor') {
        if (t.role !== 'student' || !t.class_id || !instClassIds.includes(t.class_id)) {
          throw new HttpError(403, 'Teachers can only assign lab reports to students enrolled in their classes.');
        }
      } else if (user.role === 'admin' && !canAdminManageTargetRole('admin', t.role)) {
        throw new HttpError(403, 'Regular Administrators cannot target Administrator accounts.');
      }
    }

    return {
      targetScope: 'users',
      classId: resolvedClassId || (targetRows[0]?.class_id || null),
      targetUserIds: uniqueIds,
    };
  }

  const server = http.createServer(async (req, res) => {
    const secure = isSecureRequest(req, forceInsecureCookies);
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const pathname = urlObj.pathname.replace(/\/+$/, '') || '/';
    const method = (req.method || 'GET').toUpperCase();

    try {
      // Health check
      if (method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, { ok: true });
      }

      // ======================================================================
      // PUBLIC SHARED SAVED SCENE LOOKUP (ZERO PRIVATE OWNER METADATA)
      // ======================================================================
      const sharedSceneMatch = pathname.match(/^\/api\/shared-scenes\/([^/]+)$/);
      if (sharedSceneMatch && method === 'GET') {
        const shareCode = decodeURIComponent(sharedSceneMatch[1]).trim();
        if (!SHARE_CODE_REGEX.test(shareCode)) {
          throw new HttpError(404, 'This shared scene was deleted or is no longer available.', 'SCENE_NOT_FOUND');
        }
        const row = db
          .prepare(
            `SELECT share_code, title, description, mode, snapshot_json, created_at, updated_at
             FROM saved_scenes
             WHERE share_code = ?
             LIMIT 1`
          )
          .get(shareCode);
        if (!row) {
          throw new HttpError(404, 'This shared scene was deleted or is no longer available.', 'SCENE_NOT_FOUND');
        }
        return sendJson(res, 200, { scene: serializePublicSharedScene(row) });
      }

      const caller = resolveCaller(req);
      const defaultHeaders = caller.staleCookie
        ? { 'Set-Cookie': buildClearSessionCookie(secure) }
        : {};

      // ======================================================================
      // BOOTSTRAP & AUTHENTICATION
      // ======================================================================
      if (method === 'GET' && (pathname === '/api/bootstrap' || pathname === '/api/auth/me')) {
        return sendJson(res, 200, buildBootstrapPayload(caller), defaultHeaders);
      }

      if (method === 'POST' && pathname === '/api/auth/register') {
        checkAuthRateLimit(req);
        const body = await readJsonBody(req);
        const username = validateUsername(body.username ?? body.name);
        const email = validateEmail(body.email);
        const password = validatePassword(body.password);
        const requestedRole = String(body.role || 'student');

        if (!['student', 'instructor', 'admin'].includes(requestedRole)) {
          throw new HttpError(400, 'Invalid account role requested.');
        }

        const defaultAvatar =
          requestedRole === 'admin' ? '🛡️' : requestedRole === 'instructor' ? '👨‍🏫' : '🧑‍🎓';
        const avatar =
          typeof body.avatar === 'string' && body.avatar.trim().length <= 8
            ? body.avatar.trim() || defaultAvatar
            : defaultAvatar;

        const passwordHash = await hashPassword(password);
        const now = new Date().toISOString();

        if (requestedRole === 'admin') {
          const reqId = generateId('admreq');
          runInTransaction(db, () => {
            assertUniqueIdentity({ username, email });
            db.prepare(
              `INSERT INTO pending_admin_requests (
                 id, username, username_lower, email, email_lower,
                 password_hash, avatar, status, created_at
               ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
            ).run(
              reqId,
              username,
              username.toLowerCase(),
              email,
              email.toLowerCase(),
              passwordHash,
              avatar,
              now
            );
          });

          return sendJson(res, 202, {
            status: 'pending_admin_approval',
            requestId: reqId,
            message:
              'Your Administrator registration request has been submitted and is awaiting approval from Yul Jiang. Until approved, administrator access is not active.',
          });
        }

        const userId = generateId('usr');
        let createdUser = null;
        runInTransaction(db, () => {
          assertUniqueIdentity({ username, email });
          const cls = resolveOrCreateClass({
            classId: body.classId,
            className: body.className,
            course: body.course || 'em',
            instructorId: requestedRole === 'instructor' ? userId : null,
            allowCreate: requestedRole === 'instructor',
          });

          db.prepare(
            `INSERT INTO users (
               id, username, username_lower, email, email_lower,
               password_hash, role, avatar, class_id, created_at, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            userId,
            username,
            username.toLowerCase(),
            email,
            email.toLowerCase(),
            passwordHash,
            requestedRole,
            avatar,
            cls ? cls.id : null,
            now,
            now
          );

          if (requestedRole === 'instructor' && cls && !cls.instructor_id) {
            db.prepare(`UPDATE classes SET instructor_id = ? WHERE id = ?`).run(userId, cls.id);
          }

          createdUser = getUserByIdWithClass(userId);
        });

        const rawToken = issueSingleSession(userId, req);
        return sendJson(
          res,
          201,
          {
            status: 'authenticated',
            user: serializeUser(createdUser),
          },
          { 'Set-Cookie': buildSessionCookie(rawToken, secure) }
        );
      }

      if (method === 'POST' && pathname === '/api/auth/login') {
        checkAuthRateLimit(req);
        const body = await readJsonBody(req);
        const rawIdentifier = String(body.identifier ?? body.email ?? '').trim();
        const password = typeof body.password === 'string' ? body.password : '';

        if (!rawIdentifier || !password) {
          throw new HttpError(400, 'Please enter your email/username and password.');
        }

        const lower = rawIdentifier.toLowerCase();
        const userRow = db
          .prepare(
            `SELECT u.*, c.name AS class_name
             FROM users u
             LEFT JOIN classes c ON c.id = u.class_id
             WHERE u.email_lower = ? OR u.username_lower = ?
             LIMIT 1`
          )
          .get(lower, lower);

        if (userRow) {
          const valid = await verifyPassword(password, userRow.password_hash);
          if (!valid) {
            throw new HttpError(401, 'Invalid email/username or password.');
          }
          const rawToken = issueSingleSession(userRow.id, req);
          return sendJson(
            res,
            200,
            {
              status: 'authenticated',
              user: serializeUser(userRow),
            },
            { 'Set-Cookie': buildSessionCookie(rawToken, secure) }
          );
        }

        // Check pending administrator registration requests
        const pendingRow = db
          .prepare(
            `SELECT * FROM pending_admin_requests
             WHERE (email_lower = ? OR username_lower = ?) AND status = 'pending'
             ORDER BY created_at DESC
             LIMIT 1`
          )
          .get(lower, lower);

        if (pendingRow) {
          const validPending = await verifyPassword(password, pendingRow.password_hash);
          if (validPending) {
            throw new HttpError(
              403,
              'Your Administrator registration request is pending approval from Yul Jiang. Administrator privileges are not active yet.',
              'ADMIN_APPROVAL_PENDING'
            );
          }
        } else {
          await verifyDummyPassword(password);
        }

        throw new HttpError(401, 'Invalid email/username or password.');
      }

      if (method === 'POST' && pathname === '/api/auth/logout') {
        if (caller.tokenHash) {
          db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(caller.tokenHash);
          reclaimDiskSpace(db);
        }
        return sendJson(
          res,
          200,
          { ok: true },
          { 'Set-Cookie': buildClearSessionCookie(secure) }
        );
      }

      // ======================================================================
      // SELF ACCOUNT MANAGEMENT
      // ======================================================================
      if (method === 'PATCH' && pathname === '/api/account/profile') {
        const user = requireAuth(caller);
        const body = await readJsonBody(req);
        const nextUsername =
          body.username !== undefined || body.name !== undefined
            ? validateUsername(body.username ?? body.name)
            : user.username;
        const nextAvatar =
          typeof body.avatar === 'string' && body.avatar.trim().length <= 8
            ? body.avatar.trim() || user.avatar
            : user.avatar;

        let nextClassId = user.class_id;
        if (body.classId !== undefined || body.className !== undefined) {
          if (body.classId === '' || body.classId === null) {
            nextClassId = null;
          } else {
            const cls = resolveOrCreateClass({
              classId: body.classId,
              className: body.className,
              allowCreate: user.role === 'instructor' || user.role === 'admin' || user.role === 'super_admin',
              instructorId: user.role === 'instructor' ? user.id : null,
            });
            if (cls) nextClassId = cls.id;
          }
        }

        const now = new Date().toISOString();
        runInTransaction(db, () => {
          if (nextUsername.toLowerCase() !== user.username_lower) {
            assertUniqueIdentity({ username: nextUsername, excludeUserId: user.id });
          }
          db.prepare(
            `UPDATE users
             SET username = ?, username_lower = ?, avatar = ?, class_id = ?, updated_at = ?
             WHERE id = ?`
          ).run(nextUsername, nextUsername.toLowerCase(), nextAvatar, nextClassId, now, user.id);
        });

        const updated = getUserByIdWithClass(user.id);
        return sendJson(res, 200, { user: serializeUser(updated) }, defaultHeaders);
      }

      if (method === 'POST' && pathname === '/api/account/password') {
        checkAuthRateLimit(req);
        const user = requireAuth(caller);
        const body = await readJsonBody(req);
        const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
        const newPassword = validatePassword(body.newPassword);

        const valid = await verifyPassword(currentPassword, user.password_hash);
        if (!valid) {
          throw new HttpError(401, 'Current password is incorrect.');
        }

        const newHash = await hashPassword(newPassword);
        const now = new Date().toISOString();
        db.prepare(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`).run(
          newHash,
          now,
          user.id
        );

        const rawToken = issueSingleSession(user.id, req);
        return sendJson(
          res,
          200,
          { ok: true, message: 'Password updated successfully.' },
          { 'Set-Cookie': buildSessionCookie(rawToken, secure) }
        );
      }

      if (method === 'POST' && pathname === '/api/account/reset-progress') {
        const user = requireAuth(caller);
        db.prepare(`DELETE FROM submissions WHERE student_id = ?`).run(user.id);
        reclaimDiskSpace(db);
        return sendJson(res, 200, { ok: true }, defaultHeaders);
      }

      if (method === 'DELETE' && pathname === '/api/account') {
        const user = requireAuth(caller);
        if (user.role === 'super_admin') {
          throw new HttpError(
            403,
            'The protected Super Administrator account cannot be deleted.'
          );
        }
        hardDeleteUser(db, user.id);
        return sendJson(
          res,
          200,
          { ok: true },
          { 'Set-Cookie': buildClearSessionCookie(secure) }
        );
      }

      // ======================================================================
      // SAVED SCENES & AUTO-SAVES (CLOUD STORAGE)
      // ======================================================================
      if (method === 'GET' && pathname === '/api/scenes') {
        const user = requireAuth(caller);
        const rows = db
          .prepare(
            `SELECT s.*, u.username, u.email, u.role AS user_role
             FROM saved_scenes s
             JOIN users u ON u.id = s.user_id
             WHERE s.user_id = ?
             ORDER BY s.updated_at DESC`
          )
          .all(user.id);
        return sendJson(res, 200, { scenes: rows.map(serializeScene) }, defaultHeaders);
      }

      if (method === 'POST' && pathname === '/api/scenes') {
        const user = requireAuth(caller);
        const body = await readJsonBody(req);
        const title = String(body.title || 'Untitled Experiment').trim().slice(0, 140) || 'Untitled Experiment';
        const description = String(body.description || '').trim().slice(0, 1000);
        const snapshot = body.snapshot;
        if (!snapshot || typeof snapshot !== 'object') {
          throw new HttpError(400, 'Valid scene snapshot object is required.');
        }
        const mode = String(snapshot.mode || body.mode || 'field').slice(0, 40);
        const id = generateId('exp');
        const shareCode = generateUniqueShareCode();
        const now = new Date().toISOString();
        const storedSnapshot = { ...snapshot, id: snapshot.id || id, title, mode };

        db.prepare(
          `INSERT INTO saved_scenes (
             id, share_code, user_id, title, description, mode, snapshot_json, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(id, shareCode, user.id, title, description, mode, JSON.stringify(storedSnapshot), now, now);

        const created = db
          .prepare(
            `SELECT s.*, u.username, u.email, u.role AS user_role
             FROM saved_scenes s
             JOIN users u ON u.id = s.user_id
             WHERE s.id = ?`
          )
          .get(id);
        return sendJson(res, 201, { scene: serializeScene(created) }, defaultHeaders);
      }

      const sceneIdMatch = pathname.match(/^\/api\/scenes\/([^/]+)$/);
      if (sceneIdMatch && method === 'DELETE') {
        const user = requireAuth(caller);
        const sceneId = decodeURIComponent(sceneIdMatch[1]);
        const row = db
          .prepare(
            `SELECT s.id, s.user_id, u.role AS owner_role
             FROM saved_scenes s
             JOIN users u ON u.id = s.user_id
             WHERE s.id = ?`
          )
          .get(sceneId);
        if (!row) throw new HttpError(404, 'Saved scene not found.');

        const canDelete =
          row.user_id === user.id || canAdminManageTargetRole(user.role, row.owner_role);
        if (!canDelete) {
          throw new HttpError(403, 'You do not have permission to delete this saved scene.');
        }
        db.prepare(`DELETE FROM saved_scenes WHERE id = ?`).run(sceneId);
        reclaimDiskSpace(db);
        return sendJson(res, 200, { ok: true }, defaultHeaders);
      }

      const autoSaveMatch = pathname.match(/^\/api\/autosaves\/([^/]+)$/);
      if (autoSaveMatch) {
        const user = requireAuth(caller);
        const mode = decodeURIComponent(autoSaveMatch[1]).slice(0, 40);
        if (method === 'PUT') {
          const body = await readJsonBody(req);
          if (!body.snapshot || typeof body.snapshot !== 'object') {
            throw new HttpError(400, 'Snapshot object is required.');
          }
          const now = new Date().toISOString();
          const id = `${user.id}:${mode}`;
          db.prepare(
            `INSERT INTO auto_saves (id, user_id, mode, snapshot_json, updated_at)
             VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(user_id, mode)
             DO UPDATE SET snapshot_json = excluded.snapshot_json, updated_at = excluded.updated_at`
          ).run(id, user.id, mode, JSON.stringify(body.snapshot), now);
          return sendJson(res, 200, { ok: true, updatedAt: now }, defaultHeaders);
        }
        if (method === 'DELETE') {
          db.prepare(`DELETE FROM auto_saves WHERE user_id = ? AND mode = ?`).run(user.id, mode);
          reclaimDiskSpace(db);
          return sendJson(res, 200, { ok: true }, defaultHeaders);
        }
      }

      // ======================================================================
      // CLASSES, EXPIRING JOIN CODES & INSTRUCTOR ROSTER MANAGEMENT
      // ======================================================================
      if (method === 'POST' && pathname === '/api/classes') {
        const user = requireRoles(caller, ['instructor', 'admin', 'super_admin']);
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        if (name.length < 2 || name.length > 100) {
          throw new HttpError(400, 'Class name must be between 2 and 100 characters.');
        }
        const course = body.course === 'mechanics' ? 'mechanics' : 'em';
        const existing = db.prepare(`SELECT id FROM classes WHERE name_lower = ?`).get(name.toLowerCase());
        if (existing) {
          throw new HttpError(409, 'A class with this name already exists.');
        }
        const id = generateId('cls');
        const now = new Date().toISOString();
        const instructorId =
          user.role === 'instructor' ? user.id : body.instructorId || null;

        db.prepare(
          `INSERT INTO classes (id, name, name_lower, course, instructor_id, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        ).run(id, name, name.toLowerCase(), course, instructorId, now);

        return sendJson(res, 201, { classes: listAllClasses(user.role), createdClassId: id }, defaultHeaders);
      }

      if (method === 'GET' && pathname === '/api/classes/invite-codes') {
        const user = requireRoles(caller, ['instructor', 'admin', 'super_admin']);
        return sendJson(res, 200, { inviteCodes: listInviteCodesForCaller(user) }, defaultHeaders);
      }

      const createInviteMatch = pathname.match(/^\/api\/classes\/([^/]+)\/invite-codes$/);
      if (createInviteMatch && method === 'POST') {
        const user = requireRoles(caller, ['instructor', 'admin', 'super_admin']);
        const classId = decodeURIComponent(createInviteMatch[1]);
        const cls = db.prepare(`SELECT * FROM classes WHERE id = ?`).get(classId);
        if (!cls) throw new HttpError(404, 'Class not found.');

        if (user.role === 'instructor') {
          const allowed = getInstructorClassIds(user);
          if (!allowed.includes(classId)) {
            throw new HttpError(403, 'You can only generate join codes for your own classes.');
          }
        }

        const body = await readJsonBody(req);
        const expiresAtDate = new Date(String(body.expiresAt || ''));
        const nowMs = Date.now();
        if (Number.isNaN(expiresAtDate.getTime())) {
          throw new HttpError(400, 'A valid expiration date and time is required.');
        }
        if (expiresAtDate.getTime() <= nowMs + 30_000) {
          throw new HttpError(400, 'Expiration date/time must be in the future.');
        }
        if (expiresAtDate.getTime() > nowMs + MAX_INVITE_TTL_MS) {
          throw new HttpError(400, 'Expiration cannot exceed 1 year from now.');
        }

        purgeExpiredRecords(db);
        const { normalized, formatted } = generateUniqueInviteCode();
        const id = generateId('inv');
        const nowIso = new Date().toISOString();
        const expiresIso = expiresAtDate.toISOString();

        db.prepare(
          `INSERT INTO class_invite_codes (
             id, class_id, code_normalized, code_formatted,
             created_by_id, created_by_name, expires_at, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(id, classId, normalized, formatted, user.id, user.username, expiresIso, nowIso);

        const row = db
          .prepare(
            `SELECT ic.*, c.name AS class_name, c.course AS class_course, u.role AS creator_role
             FROM class_invite_codes ic
             JOIN classes c ON c.id = ic.class_id
             LEFT JOIN users u ON u.id = ic.created_by_id
             WHERE ic.id = ?`
          )
          .get(id);

        return sendJson(
          res,
          201,
          { inviteCode: serializeInviteCode(row, user.role) },
          defaultHeaders
        );
      }

      const deleteInviteMatch = pathname.match(/^\/api\/classes\/invite-codes\/([^/]+)$/);
      if (deleteInviteMatch && method === 'DELETE') {
        const user = requireRoles(caller, ['instructor', 'admin', 'super_admin']);
        const codeId = decodeURIComponent(deleteInviteMatch[1]);
        const row = db
          .prepare(`SELECT * FROM class_invite_codes WHERE id = ?`)
          .get(codeId);
        if (!row) throw new HttpError(404, 'Class join code not found.');

        if (user.role === 'instructor') {
          const allowed = getInstructorClassIds(user);
          if (!allowed.includes(row.class_id)) {
            throw new HttpError(403, 'You can only revoke join codes for your own classes.');
          }
        }

        db.prepare(`DELETE FROM class_invite_codes WHERE id = ?`).run(codeId);
        reclaimDiskSpace(db);
        return sendJson(res, 200, { ok: true }, defaultHeaders);
      }

      if (method === 'POST' && pathname === '/api/classes/join-by-code') {
        checkAuthRateLimit(req);
        const user = requireRoles(caller, ['student']);
        const body = await readJsonBody(req);
        const normalized = normalizeClassInviteCode(body.code);
        if (normalized.length !== 12) {
          throw new HttpError(400, 'Please enter a valid 12-character class join code (e.g. XXXX-XXXX-XXXX).');
        }

        const codeRow = db
          .prepare(
            `SELECT ic.*, c.name AS class_name, c.course AS class_course
             FROM class_invite_codes ic
             JOIN classes c ON c.id = ic.class_id
             WHERE ic.code_normalized = ?
             LIMIT 1`
          )
          .get(normalized);

        if (!codeRow) {
          throw new HttpError(404, 'Invalid or expired class join code.', 'INVITE_CODE_INVALID');
        }

        if (new Date(codeRow.expires_at).getTime() <= Date.now()) {
          // Immediately hard-delete and retire expired code on check
          db.prepare(`DELETE FROM class_invite_codes WHERE id = ?`).run(codeRow.id);
          reclaimDiskSpace(db);
          throw new HttpError(
            410,
            'This class join code has expired and has been retired.',
            'INVITE_CODE_EXPIRED'
          );
        }

        const now = new Date().toISOString();
        db.prepare(`UPDATE users SET class_id = ?, updated_at = ? WHERE id = ?`).run(
          codeRow.class_id,
          now,
          user.id
        );

        const updated = getUserByIdWithClass(user.id);
        return sendJson(
          res,
          200,
          {
            user: serializeUser(updated),
            joinedClass: {
              id: codeRow.class_id,
              name: codeRow.class_name,
              course: codeRow.class_course,
            },
          },
          defaultHeaders
        );
      }

      if (method === 'POST' && pathname === '/api/classes/enroll') {
        const user = requireRoles(caller, ['instructor', 'admin', 'super_admin']);
        const body = await readJsonBody(req);
        const emailRaw = body.email ? validateEmail(body.email) : '';
        const usernameRaw = body.username || body.name ? String(body.username ?? body.name).trim() : '';

        let targetClass = resolveOrCreateClass({
          classId: body.classId || user.class_id,
          className: body.className,
          allowCreate: true,
          instructorId: user.role === 'instructor' ? user.id : null,
        });
        if (!targetClass) {
          const allCls = db.prepare(`SELECT * FROM classes ORDER BY created_at ASC LIMIT 1`).get();
          targetClass = allCls;
        }
        if (!targetClass) {
          throw new HttpError(400, 'Target class could not be resolved.');
        }

        // Look up existing user by email or username
        const existingUser = db
          .prepare(
            `SELECT * FROM users
             WHERE (? != '' AND email_lower = ?) OR (? != '' AND username_lower = ?)
             LIMIT 1`
          )
          .get(emailRaw, emailRaw, usernameRaw.toLowerCase(), usernameRaw.toLowerCase());

        if (existingUser) {
          if (existingUser.role !== 'student') {
            throw new HttpError(403, 'Only student accounts can be enrolled into a class roster.');
          }
          const now = new Date().toISOString();
          db.prepare(`UPDATE users SET class_id = ?, updated_at = ? WHERE id = ?`).run(
            targetClass.id,
            now,
            existingUser.id
          );
          if (user.role === 'instructor' && !user.class_id) {
            db.prepare(`UPDATE users SET class_id = ? WHERE id = ?`).run(targetClass.id, user.id);
          }
          const updated = getUserByIdWithClass(existingUser.id);
          return sendJson(res, 200, { student: serializeUser(updated) }, defaultHeaders);
        }

        // Otherwise create a new student account if password + username + email are provided
        if (!emailRaw || !usernameRaw || !body.password) {
          throw new HttpError(
            404,
            'No existing student found with that email/username. Provide name, email, and an initial password (8+ chars) to register and enroll a new student.'
          );
        }
        const validName = validateUsername(usernameRaw);
        const validPass = validatePassword(body.password);
        const passHash = await hashPassword(validPass);
        const stuId = generateId('usr');
        const now = new Date().toISOString();

        runInTransaction(db, () => {
          assertUniqueIdentity({ username: validName, email: emailRaw });
          db.prepare(
            `INSERT INTO users (
               id, username, username_lower, email, email_lower,
               password_hash, role, avatar, class_id, created_at, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, 'student', '🧑‍🎓', ?, ?, ?)`
          ).run(
            stuId,
            validName,
            validName.toLowerCase(),
            emailRaw,
            emailRaw,
            passHash,
            targetClass.id,
            now,
            now
          );
          if (user.role === 'instructor' && !user.class_id) {
            db.prepare(`UPDATE users SET class_id = ? WHERE id = ?`).run(targetClass.id, user.id);
          }
        });

        const created = getUserByIdWithClass(stuId);
        return sendJson(res, 201, { student: serializeUser(created) }, defaultHeaders);
      }

      const instStuMatch = pathname.match(/^\/api\/instructor\/students\/([^/]+)$/);
      if (instStuMatch) {
        const user = requireRoles(caller, ['instructor', 'admin', 'super_admin']);
        const studentId = decodeURIComponent(instStuMatch[1]);
        const target = db.prepare(`SELECT * FROM users WHERE id = ?`).get(studentId);
        if (!target) throw new HttpError(404, 'Student not found.');
        if (target.role !== 'student') {
          throw new HttpError(403, 'Instructor roster actions apply only to student accounts.');
        }

        if (user.role === 'instructor') {
          const allowedClasses = getInstructorClassIds(user);
          if (!target.class_id || !allowedClasses.includes(target.class_id)) {
            throw new HttpError(403, 'This student is not enrolled in your class.');
          }
        }

        if (method === 'PATCH') {
          const body = await readJsonBody(req);
          const nextName =
            body.name !== undefined || body.username !== undefined
              ? validateUsername(body.username ?? body.name)
              : target.username;
          const nextEmail = body.email !== undefined ? validateEmail(body.email) : target.email;
          let nextClassId = target.class_id;
          if (body.classId !== undefined || body.className !== undefined) {
            const cls = resolveOrCreateClass({
              classId: body.classId,
              className: body.className,
              allowCreate: true,
              instructorId: user.role === 'instructor' ? user.id : null,
            });
            if (cls) nextClassId = cls.id;
          }
          const now = new Date().toISOString();
          runInTransaction(db, () => {
            if (nextName.toLowerCase() !== target.username_lower) {
              assertUniqueIdentity({ username: nextName, excludeUserId: target.id });
            }
            if (nextEmail.toLowerCase() !== target.email_lower) {
              assertUniqueIdentity({ email: nextEmail, excludeUserId: target.id });
            }
            db.prepare(
              `UPDATE users
               SET username = ?, username_lower = ?, email = ?, email_lower = ?, class_id = ?, updated_at = ?
               WHERE id = ?`
            ).run(
              nextName,
              nextName.toLowerCase(),
              nextEmail,
              nextEmail.toLowerCase(),
              nextClassId,
              now,
              target.id
            );
          });
          return sendJson(res, 200, { student: serializeUser(getUserByIdWithClass(target.id)) }, defaultHeaders);
        }

        if (method === 'DELETE') {
          // Unenroll student from the class roster without destroying their platform account
          const now = new Date().toISOString();
          db.prepare(`UPDATE users SET class_id = NULL, updated_at = ? WHERE id = ?`).run(now, target.id);
          return sendJson(res, 200, { ok: true }, defaultHeaders);
        }
      }

      // ======================================================================
      // TARGETED LAB ASSIGNMENTS & SUBMISSIONS
      // ======================================================================
      if (method === 'POST' && pathname === '/api/assignments') {
        const user = requireRoles(caller, ['instructor', 'admin', 'super_admin']);
        const body = await readJsonBody(req);
        const title = String(body.title || '').trim().slice(0, 160);
        if (!title) throw new HttpError(400, 'Assignment title is required.');

        const targeting = validateAndResolveAssignmentTargets({
          user,
          targetScope: body.targetScope,
          classId: body.classId,
          targetUserIds: body.targetUserIds,
        });

        const id = generateId('lab');
        const now = new Date().toISOString();
        const course = body.course === 'mechanics' ? 'mechanics' : 'em';
        const subtitle = String(body.subtitle || 'Experimental Calculus Investigation').trim().slice(0, 200);
        const topic = String(body.topic || 'Laboratory Analysis').trim().slice(0, 160);
        const description = String(body.description || '').trim().slice(0, 4000);
        const dueDate = String(body.dueDate || '').trim().slice(0, 40);
        const objectives = Array.isArray(body.objectives) ? body.objectives.map(String) : [];
        const fixedParameters =
          body.fixedParameters && typeof body.fixedParameters === 'object'
            ? body.fixedParameters
            : { q1Micro: 5.0, q2Micro: -5.0, kConstant: 8.98755e9 };
        const rubric =
          body.rubric && typeof body.rubric === 'object'
            ? body.rubric
            : {
                hypothesisMax: 20,
                dataAccuracyMax: 40,
                analysisMax: 25,
                explanationMax: 15,
                totalMax: 100,
              };

        runInTransaction(db, () => {
          db.prepare(
            `INSERT INTO assignments (
               id, title, subtitle, topic, description, course, class_id, target_scope, due_date,
               assigned_by_id, assigned_by_name, objectives_json, fixed_params_json, rubric_json,
               created_at, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            id,
            title,
            subtitle,
            topic,
            description,
            course,
            targeting.classId,
            targeting.targetScope,
            dueDate,
            user.id,
            user.username,
            JSON.stringify(objectives),
            JSON.stringify(fixedParameters),
            JSON.stringify(rubric),
            now,
            now
          );

          if (targeting.targetScope === 'users' && targeting.targetUserIds.length > 0) {
            const insTarget = db.prepare(
              `INSERT OR IGNORE INTO assignment_targets (assignment_id, user_id, created_at)
               VALUES (?, ?, ?)`
            );
            for (const uid of targeting.targetUserIds) {
              insTarget.run(id, uid, now);
            }
          }
        });

        const created = db.prepare(`SELECT * FROM assignments WHERE id = ?`).get(id);
        const [serialized] = serializeAssignmentRows([created], user.role);
        return sendJson(res, 201, { assignment: serialized }, defaultHeaders);
      }

      const assnMatch = pathname.match(/^\/api\/assignments\/([^/]+)$/);
      if (assnMatch) {
        const user = requireRoles(caller, ['instructor', 'admin', 'super_admin']);
        const assnId = decodeURIComponent(assnMatch[1]);
        const row = db
          .prepare(
            `SELECT a.*, u.role AS creator_role
             FROM assignments a
             LEFT JOIN users u ON u.id = a.assigned_by_id
             WHERE a.id = ?`
          )
          .get(assnId);
        if (!row) throw new HttpError(404, 'Assignment not found.');

        // Enforce authorization for instructors and regular admins
        if (user.role === 'instructor') {
          const instClassIds = getInstructorClassIds(user);
          const ownsAssn =
            row.assigned_by_id === user.id ||
            (row.class_id && instClassIds.includes(row.class_id));
          if (!ownsAssn) {
            throw new HttpError(403, 'You can only modify or delete lab reports for your own classes.');
          }
        } else if (
          user.role === 'admin' &&
          row.assigned_by_id &&
          row.assigned_by_id !== user.id &&
          (row.creator_role === 'admin' || row.creator_role === 'super_admin')
        ) {
          throw new HttpError(403, 'You do not have permission to modify this assignment.');
        }

        if (method === 'PATCH') {
          const body = await readJsonBody(req);
          const now = new Date().toISOString();
          const title = body.title !== undefined ? String(body.title).trim().slice(0, 160) || row.title : row.title;
          const subtitle =
            body.subtitle !== undefined ? String(body.subtitle).trim().slice(0, 200) : row.subtitle;
          const topic = body.topic !== undefined ? String(body.topic).trim().slice(0, 160) : row.topic;
          const description =
            body.description !== undefined ? String(body.description).trim().slice(0, 4000) : row.description;
          const course =
            body.course === 'mechanics' || body.course === 'em' ? body.course : row.course;
          const dueDate = body.dueDate !== undefined ? String(body.dueDate).trim().slice(0, 40) : row.due_date;
          const objectivesJson = Array.isArray(body.objectives)
            ? JSON.stringify(body.objectives.map(String))
            : row.objectives_json;
          const fixedParamsJson =
            body.fixedParameters && typeof body.fixedParameters === 'object'
              ? JSON.stringify(body.fixedParameters)
              : row.fixed_params_json;
          const rubricJson =
            body.rubric && typeof body.rubric === 'object'
              ? JSON.stringify(body.rubric)
              : row.rubric_json;

          const updatingTargeting =
            body.targetScope !== undefined ||
            body.classId !== undefined ||
            body.targetUserIds !== undefined;

          let nextTargetScope = row.target_scope || 'class';
          let nextClassId = row.class_id;
          let nextTargetUserIds = null;

          if (updatingTargeting) {
            const existingTargets = db
              .prepare(`SELECT user_id FROM assignment_targets WHERE assignment_id = ?`)
              .all(assnId)
              .map(r => r.user_id);

            const targeting = validateAndResolveAssignmentTargets({
              user,
              targetScope: body.targetScope ?? row.target_scope ?? 'class',
              classId: body.classId !== undefined ? body.classId : row.class_id,
              targetUserIds: body.targetUserIds !== undefined ? body.targetUserIds : existingTargets,
            });
            nextTargetScope = targeting.targetScope;
            nextClassId = targeting.classId;
            nextTargetUserIds = targeting.targetUserIds;
          }

          runInTransaction(db, () => {
            db.prepare(
              `UPDATE assignments
               SET title = ?, subtitle = ?, topic = ?, description = ?, course = ?,
                   class_id = ?, target_scope = ?, due_date = ?,
                   objectives_json = ?, fixed_params_json = ?, rubric_json = ?, updated_at = ?
               WHERE id = ?`
            ).run(
              title,
              subtitle,
              topic,
              description,
              course,
              nextClassId,
              nextTargetScope,
              dueDate,
              objectivesJson,
              fixedParamsJson,
              rubricJson,
              now,
              assnId
            );

            if (updatingTargeting) {
              db.prepare(`DELETE FROM assignment_targets WHERE assignment_id = ?`).run(assnId);
              if (nextTargetScope === 'users' && Array.isArray(nextTargetUserIds)) {
                const insTarget = db.prepare(
                  `INSERT OR IGNORE INTO assignment_targets (assignment_id, user_id, created_at)
                   VALUES (?, ?, ?)`
                );
                for (const uid of nextTargetUserIds) {
                  insTarget.run(assnId, uid, now);
                }
              }
            }
          });

          if (updatingTargeting) {
            reclaimDiskSpace(db);
          }

          const updated = db.prepare(`SELECT * FROM assignments WHERE id = ?`).get(assnId);
          const [serialized] = serializeAssignmentRows([updated], user.role);
          return sendJson(res, 200, { assignment: serialized }, defaultHeaders);
        }

        if (method === 'DELETE') {
          db.prepare(`DELETE FROM assignments WHERE id = ?`).run(assnId);
          reclaimDiskSpace(db);
          return sendJson(res, 200, { ok: true }, defaultHeaders);
        }
      }

      if (
        (method === 'PUT' && pathname === '/api/submissions/draft') ||
        (method === 'POST' && pathname === '/api/submissions/submit')
      ) {
        const user = requireAuth(caller);
        const body = await readJsonBody(req);
        const assignmentId = String(body.assignmentId || '').trim();
        const assn = db.prepare(`SELECT * FROM assignments WHERE id = ?`).get(assignmentId);
        if (!assn) throw new HttpError(404, 'Target lab assignment not found.');

        if (!isUserAssignedToAssignment(user, assn)) {
          throw new HttpError(
            403,
            'This lab report is not assigned to you or your class.',
            'ASSIGNMENT_NOT_ASSIGNED'
          );
        }

        const isFinalSubmit = pathname.endsWith('/submit');
        const now = new Date().toISOString();
        const hypothesis = String(body.hypothesis || '');
        const dataTable = Array.isArray(body.dataTable) ? body.dataTable : [];
        const analysisExplanation = String(body.analysisExplanation || '');
        const conclusion = String(body.conclusion || '');
        const sceneSnapshot =
          body.sceneSnapshot && typeof body.sceneSnapshot === 'object' ? body.sceneSnapshot : {};

        let subId = null;
        runInTransaction(db, () => {
          const existing = db
            .prepare(`SELECT * FROM submissions WHERE assignment_id = ? AND student_id = ?`)
            .get(assignmentId, user.id);

          if (existing) {
            subId = existing.id;
            const nextStatus = isFinalSubmit
              ? 'submitted'
              : existing.status === 'graded'
              ? 'graded'
              : existing.status;
            const submittedAt = isFinalSubmit ? now : existing.submitted_at;
            db.prepare(
              `UPDATE submissions
               SET status = ?, hypothesis = ?, data_table_json = ?, analysis_explanation = ?,
                   conclusion = ?, scene_snapshot_json = ?, class_id = ?, submitted_at = ?, updated_at = ?
               WHERE id = ?`
            ).run(
              nextStatus,
              hypothesis,
              JSON.stringify(dataTable),
              analysisExplanation,
              conclusion,
              JSON.stringify(sceneSnapshot),
              user.class_id || assn.class_id || existing.class_id || null,
              submittedAt,
              now,
              existing.id
            );
          } else {
            subId = generateId('sub');
            db.prepare(
              `INSERT INTO submissions (
                 id, assignment_id, student_id, class_id, status,
                 hypothesis, data_table_json, analysis_explanation, conclusion,
                 scene_snapshot_json, submitted_at, updated_at
               ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            ).run(
              subId,
              assignmentId,
              user.id,
              user.class_id || assn.class_id || null,
              isFinalSubmit ? 'submitted' : 'draft',
              hypothesis,
              JSON.stringify(dataTable),
              analysisExplanation,
              conclusion,
              JSON.stringify(sceneSnapshot),
              isFinalSubmit ? now : null,
              now
            );
          }
        });

        const subRow = db
          .prepare(
            `SELECT sub.*, a.title AS assignment_title,
                    u.username AS student_name, u.email AS student_email, u.role AS student_role,
                    u.class_id AS student_class_id,
                    COALESCE(c.name, uc.name) AS class_name,
                    uc.name AS student_class_name
             FROM submissions sub
             JOIN assignments a ON a.id = sub.assignment_id
             JOIN users u ON u.id = sub.student_id
             LEFT JOIN classes c ON c.id = sub.class_id
             LEFT JOIN classes uc ON uc.id = u.class_id
             WHERE sub.id = ?`
          )
          .get(subId);
        const commentsMap = loadCommentsMap([subId], user.role);
        return sendJson(
          res,
          200,
          { submission: serializeSubmission(subRow, commentsMap) },
          defaultHeaders
        );
      }

      const subActionMatch = pathname.match(/^\/api\/submissions\/([^/]+)\/(grade|reset|comments)$/);
      if (subActionMatch && method === 'POST') {
        const user = requireAuth(caller);
        const subId = decodeURIComponent(subActionMatch[1]);
        const action = subActionMatch[2];

        const subRow = db
          .prepare(
            `SELECT sub.*, u.role AS owner_role, u.class_id AS owner_class_id
             FROM submissions sub
             JOIN users u ON u.id = sub.student_id
             WHERE sub.id = ?`
          )
          .get(subId);
        if (!subRow) throw new HttpError(404, 'Submission not found.');

        // Enforce strict isolation on admin/super_admin owned submissions
        if (
          user.role === 'admin' &&
          subRow.student_id !== user.id &&
          !canAdminManageTargetRole('admin', subRow.owner_role)
        ) {
          throw new HttpError(403, 'Access denied to protected account submission.');
        }

        if (action === 'grade') {
          requireRoles(caller, ['instructor', 'admin', 'super_admin']);
          if (user.role === 'instructor') {
            const classIds = getInstructorClassIds(user);
            const inClass =
              subRow.owner_role === 'student' &&
              (classIds.includes(subRow.class_id) || classIds.includes(subRow.owner_class_id));
            if (!inClass) {
              throw new HttpError(403, 'You can only grade submissions from students in your class.');
            }
          }
          const body = await readJsonBody(req);
          const grade = Math.max(0, Math.min(100, Number(body.grade ?? 0)));
          if (!Number.isFinite(grade)) throw new HttpError(400, 'Grade must be a number between 0 and 100.');
          const feedback = String(body.feedback || '').trim().slice(0, 4000);
          const now = new Date().toISOString();

          db.prepare(
            `UPDATE submissions
             SET grade = ?, feedback = ?, status = 'graded',
                 graded_at = ?, graded_by_id = ?, graded_by_name = ?, updated_at = ?
             WHERE id = ?`
          ).run(grade, feedback, now, user.id, user.username, now, subId);

          return sendJson(res, 200, { ok: true }, defaultHeaders);
        }

        if (action === 'reset') {
          const isOwner = subRow.student_id === user.id;
          if (!isOwner) {
            requireRoles(caller, ['instructor', 'admin', 'super_admin']);
            if (user.role === 'instructor') {
              const classIds = getInstructorClassIds(user);
              const inClass =
                subRow.owner_role === 'student' &&
                (classIds.includes(subRow.class_id) || classIds.includes(subRow.owner_class_id));
              if (!inClass) {
                throw new HttpError(403, 'You can only reset submissions for students in your class.');
              }
            }
          }
          db.prepare(`DELETE FROM submissions WHERE id = ?`).run(subId);
          reclaimDiskSpace(db);
          return sendJson(res, 200, { ok: true }, defaultHeaders);
        }

        if (action === 'comments') {
          const isOwner = subRow.student_id === user.id;
          if (!isOwner) {
            requireRoles(caller, ['instructor', 'admin', 'super_admin']);
            if (user.role === 'instructor') {
              const classIds = getInstructorClassIds(user);
              const inClass =
                subRow.owner_role === 'student' &&
                (classIds.includes(subRow.class_id) || classIds.includes(subRow.owner_class_id));
              if (!inClass) {
                throw new HttpError(403, 'You can only comment on submissions in your class.');
              }
            }
          }

          const body = await readJsonBody(req);
          const text = String(body.text || '').trim().slice(0, 2000);
          if (!text) throw new HttpError(400, 'Comment text cannot be empty.');
          const commentId = generateId('cmt');
          const now = new Date().toISOString();

          db.prepare(
            `INSERT INTO submission_comments (id, submission_id, author_id, author_name, author_role, text, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).run(commentId, subId, user.id, user.username, user.role, text, now);
          db.prepare(`UPDATE submissions SET updated_at = ? WHERE id = ?`).run(now, subId);

          return sendJson(
            res,
            201,
            {
              comment: {
                id: commentId,
                authorId: user.id,
                authorName: user.username,
                authorRole: user.role,
                text,
                timestamp: now,
              },
            },
            defaultHeaders
          );
        }
      }

      // ======================================================================
      // ADMINISTRATOR & SUPER-ADMIN CONTROL PANEL ENDPOINTS (/api/admin/*)
      // ======================================================================
      if (pathname.startsWith('/api/admin')) {
        const adminUser = requireRoles(caller, ['admin', 'super_admin']);

        if (method === 'GET' && pathname === '/api/admin/overview') {
          return sendJson(res, 200, buildAdminOverview(adminUser), defaultHeaders);
        }

        if (method === 'POST' && pathname === '/api/admin/maintenance/reclaim') {
          const purged = purgeExpiredRecords(db);
          reclaimDiskSpace(db);
          return sendJson(
            res,
            200,
            {
              ok: true,
              purged,
              storageMetrics: getStorageMetrics(
                db,
                options.dbPath || null,
                adminUser.role === 'super_admin'
              ),
            },
            defaultHeaders
          );
        }

        // Revoke active session (hard-delete from sessions)
        const adminSessionMatch = pathname.match(/^\/api\/admin\/sessions\/([^/]+)$/);
        if (adminSessionMatch && method === 'DELETE') {
          const targetUserId = decodeURIComponent(adminSessionMatch[1]);
          const target = db.prepare(`SELECT id, role FROM users WHERE id = ?`).get(targetUserId);
          if (!target) throw new HttpError(404, 'User not found.');
          if (!canAdminManageTargetRole(adminUser.role, target.role)) {
            throw new HttpError(403, 'Access denied: cannot revoke sessions of protected accounts.');
          }
          db.prepare(`DELETE FROM sessions WHERE user_id = ?`).run(target.id);
          reclaimDiskSpace(db);
          return sendJson(res, 200, { ok: true }, defaultHeaders);
        }

        // Admin invite code hard-delete
        const adminInviteMatch = pathname.match(/^\/api\/admin\/invite-codes\/([^/]+)$/);
        if (adminInviteMatch && method === 'DELETE') {
          const codeId = decodeURIComponent(adminInviteMatch[1]);
          const row = db.prepare(`SELECT id FROM class_invite_codes WHERE id = ?`).get(codeId);
          if (!row) throw new HttpError(404, 'Class join code not found.');
          db.prepare(`DELETE FROM class_invite_codes WHERE id = ?`).run(codeId);
          reclaimDiskSpace(db);
          return sendJson(res, 200, { ok: true }, defaultHeaders);
        }

        // Pending Administrator Registration Requests — EXCLUSIVE to Yul Jiang (super_admin)
        if (pathname === '/api/admin/requests' && method === 'GET') {
          if (adminUser.role !== 'super_admin') {
            throw new HttpError(
              403,
              'Only the Super Administrator can view pending Administrator requests.'
            );
          }
          const overview = buildAdminOverview(adminUser);
          return sendJson(res, 200, { requests: overview.pendingAdminRequests }, defaultHeaders);
        }

        const adminReqMatch = pathname.match(/^\/api\/admin\/requests\/([^/]+)(?:\/(approve|reject))?$/);
        if (adminReqMatch) {
          if (adminUser.role !== 'super_admin') {
            throw new HttpError(
              403,
              'Only the Super Administrator can review Administrator registration requests.'
            );
          }
          const reqId = decodeURIComponent(adminReqMatch[1]);
          const action = adminReqMatch[2];
          const reqRow = db
            .prepare(`SELECT * FROM pending_admin_requests WHERE id = ?`)
            .get(reqId);
          if (!reqRow) throw new HttpError(404, 'Administrator request not found.');

          if (method === 'POST' && action === 'approve') {
            if (reqRow.status !== 'pending') {
              throw new HttpError(409, `Request has already been ${reqRow.status}.`);
            }
            const now = new Date().toISOString();
            const newAdminId = generateId('usr');

            runInTransaction(db, () => {
              assertUniqueIdentity({
                username: reqRow.username,
                email: reqRow.email,
                excludeRequestId: reqRow.id,
              });

              db.prepare(
                `INSERT INTO users (
                   id, username, username_lower, email, email_lower,
                   password_hash, role, avatar, class_id, created_at, updated_at
                 ) VALUES (?, ?, ?, ?, ?, ?, 'admin', ?, NULL, ?, ?)`
              ).run(
                newAdminId,
                reqRow.username,
                reqRow.username_lower,
                reqRow.email,
                reqRow.email_lower,
                reqRow.password_hash,
                reqRow.avatar || '🛡️',
                now,
                now
              );

              // Hard-delete processed request row so zero duplicate password hashes linger
              db.prepare(`DELETE FROM pending_admin_requests WHERE id = ?`).run(reqRow.id);
            });
            reclaimDiskSpace(db);

            return sendJson(
              res,
              200,
              {
                ok: true,
                user: serializeUser(getUserByIdWithClass(newAdminId)),
              },
              defaultHeaders
            );
          }

          if (method === 'POST' && action === 'reject') {
            if (reqRow.status !== 'pending') {
              throw new HttpError(409, `Request has already been ${reqRow.status}.`);
            }
            // Hard-delete rejected request immediately to wipe password hash & free space
            db.prepare(`DELETE FROM pending_admin_requests WHERE id = ?`).run(reqRow.id);
            reclaimDiskSpace(db);
            return sendJson(res, 200, { ok: true }, defaultHeaders);
          }

          if (method === 'DELETE' && !action) {
            db.prepare(`DELETE FROM pending_admin_requests WHERE id = ?`).run(reqRow.id);
            reclaimDiskSpace(db);
            return sendJson(res, 200, { ok: true }, defaultHeaders);
          }
        }

        // Admin User Management (Strict Isolation!)
        const adminUserMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)$/);
        if (adminUserMatch) {
          const targetId = decodeURIComponent(adminUserMatch[1]);
          const target = db.prepare(`SELECT * FROM users WHERE id = ?`).get(targetId);
          if (!target) throw new HttpError(404, 'User account not found.');

          if (!canAdminManageTargetRole(adminUser.role, target.role)) {
            throw new HttpError(
              403,
              'Access denied: Administrators cannot inspect, modify, or delete Administrator or Super Administrator accounts.'
            );
          }

          if (method === 'GET') {
            return sendJson(
              res,
              200,
              { user: serializeUser(getUserByIdWithClass(target.id)) },
              defaultHeaders
            );
          }

          if (method === 'PATCH') {
            const body = await readJsonBody(req);
            const nextUsername =
              body.username !== undefined || body.name !== undefined
                ? validateUsername(body.username ?? body.name)
                : target.username;
            const nextEmail = body.email !== undefined ? validateEmail(body.email) : target.email;
            const nextAvatar =
              typeof body.avatar === 'string' && body.avatar.trim().length <= 8
                ? body.avatar.trim() || target.avatar
                : target.avatar;

            let nextRole = target.role;
            if (body.role !== undefined && body.role !== target.role) {
              const candidateRole = String(body.role);
              if (adminUser.role === 'admin') {
                if (!['student', 'instructor'].includes(candidateRole)) {
                  throw new HttpError(
                    403,
                    'Regular Administrators can only assign student or instructor roles.'
                  );
                }
              } else if (adminUser.role === 'super_admin') {
                if (!['student', 'instructor', 'admin'].includes(candidateRole)) {
                  throw new HttpError(403, 'Invalid target role.');
                }
              }
              nextRole = candidateRole;
            }

            let nextClassId = target.class_id;
            if (body.classId !== undefined || body.className !== undefined) {
              if (body.classId === '' || body.classId === null) {
                nextClassId = null;
              } else {
                const cls = resolveOrCreateClass({
                  classId: body.classId,
                  className: body.className,
                  allowCreate: true,
                });
                nextClassId = cls ? cls.id : null;
              }
            }

            let nextPasswordHash = target.password_hash;
            let invalidateSession = nextRole !== target.role;
            if (body.newPassword !== undefined && String(body.newPassword).length > 0) {
              nextPasswordHash = await hashPassword(validatePassword(String(body.newPassword)));
              invalidateSession = true;
            }

            const now = new Date().toISOString();
            runInTransaction(db, () => {
              if (nextUsername.toLowerCase() !== target.username_lower) {
                assertUniqueIdentity({ username: nextUsername, excludeUserId: target.id });
              }
              if (nextEmail.toLowerCase() !== target.email_lower) {
                assertUniqueIdentity({ email: nextEmail, excludeUserId: target.id });
              }

              db.prepare(
                `UPDATE users
                 SET username = ?, username_lower = ?, email = ?, email_lower = ?,
                     password_hash = ?, role = ?, avatar = ?, class_id = ?, updated_at = ?
                 WHERE id = ?`
              ).run(
                nextUsername,
                nextUsername.toLowerCase(),
                nextEmail,
                nextEmail.toLowerCase(),
                nextPasswordHash,
                nextRole,
                nextAvatar,
                nextClassId,
                now,
                target.id
              );

              if (invalidateSession) {
                db.prepare(`DELETE FROM sessions WHERE user_id = ?`).run(target.id);
              }
            });

            return sendJson(
              res,
              200,
              { user: serializeUser(getUserByIdWithClass(target.id)) },
              defaultHeaders
            );
          }

          if (method === 'DELETE') {
            hardDeleteUser(db, target.id);
            return sendJson(res, 200, { ok: true }, defaultHeaders);
          }
        }

        // Admin Classes Management
        const adminClassMatch = pathname.match(/^\/api\/admin\/classes\/([^/]+)$/);
        if (adminClassMatch) {
          const classId = decodeURIComponent(adminClassMatch[1]);
          const cls = db.prepare(`SELECT * FROM classes WHERE id = ?`).get(classId);
          if (!cls) throw new HttpError(404, 'Class not found.');

          if (method === 'PATCH') {
            const body = await readJsonBody(req);
            const nextName =
              body.name !== undefined ? String(body.name).trim() || cls.name : cls.name;
            const nextCourse =
              body.course === 'mechanics' || body.course === 'em' ? body.course : cls.course;
            let nextInstructorId = cls.instructor_id;
            if (body.instructorId !== undefined) {
              if (!body.instructorId) {
                nextInstructorId = null;
              } else {
                const inst = db.prepare(`SELECT id, role FROM users WHERE id = ?`).get(body.instructorId);
                if (!inst || !canAdminManageTargetRole(adminUser.role, inst.role)) {
                  throw new HttpError(403, 'Invalid instructor assignment.');
                }
                nextInstructorId = inst.id;
              }
            }
            if (nextName.toLowerCase() !== cls.name_lower) {
              const dup = db
                .prepare(`SELECT id FROM classes WHERE name_lower = ? AND id != ?`)
                .get(nextName.toLowerCase(), classId);
              if (dup) throw new HttpError(409, 'A class with that name already exists.');
            }
            db.prepare(
              `UPDATE classes SET name = ?, name_lower = ?, course = ?, instructor_id = ? WHERE id = ?`
            ).run(nextName, nextName.toLowerCase(), nextCourse, nextInstructorId, classId);
            return sendJson(res, 200, { classes: listAllClasses(adminUser.role) }, defaultHeaders);
          }

          if (method === 'DELETE') {
            hardDeleteClass(db, classId);
            return sendJson(res, 200, { ok: true }, defaultHeaders);
          }
        }

        // Admin Scenes & Auto-Saves Management
        const adminSceneMatch = pathname.match(/^\/api\/admin\/scenes\/([^/]+)$/);
        if (adminSceneMatch && method === 'DELETE') {
          const sceneId = decodeURIComponent(adminSceneMatch[1]);
          const row = db
            .prepare(
              `SELECT s.id, s.user_id, u.role AS owner_role
               FROM saved_scenes s
               JOIN users u ON u.id = s.user_id
               WHERE s.id = ?`
            )
            .get(sceneId);
          if (!row) throw new HttpError(404, 'Scene not found.');
          if (!canAdminManageTargetRole(adminUser.role, row.owner_role)) {
            throw new HttpError(403, 'Access denied to protected account scene.');
          }
          db.prepare(`DELETE FROM saved_scenes WHERE id = ?`).run(sceneId);
          reclaimDiskSpace(db);
          return sendJson(res, 200, { ok: true }, defaultHeaders);
        }

        const adminAutoMatch = pathname.match(/^\/api\/admin\/autosaves\/([^/]+)$/);
        if (adminAutoMatch && method === 'DELETE') {
          const autoId = decodeURIComponent(adminAutoMatch[1]);
          const row = db
            .prepare(
              `SELECT a.id, a.user_id, u.role AS owner_role
               FROM auto_saves a
               JOIN users u ON u.id = a.user_id
               WHERE a.id = ?`
            )
            .get(autoId);
          if (!row) throw new HttpError(404, 'Auto-save not found.');
          if (!canAdminManageTargetRole(adminUser.role, row.owner_role)) {
            throw new HttpError(403, 'Access denied to protected account auto-save.');
          }
          db.prepare(`DELETE FROM auto_saves WHERE id = ?`).run(autoId);
          reclaimDiskSpace(db);
          return sendJson(res, 200, { ok: true }, defaultHeaders);
        }

        // Admin Submissions & Comments Management
        const adminSubMatch = pathname.match(/^\/api\/admin\/submissions\/([^/]+)$/);
        if (adminSubMatch) {
          const subId = decodeURIComponent(adminSubMatch[1]);
          const row = db
            .prepare(
              `SELECT sub.*, u.role AS owner_role
               FROM submissions sub
               JOIN users u ON u.id = sub.student_id
               WHERE sub.id = ?`
            )
            .get(subId);
          if (!row) throw new HttpError(404, 'Submission not found.');
          if (!canAdminManageTargetRole(adminUser.role, row.owner_role)) {
            throw new HttpError(403, 'Access denied to protected account submission.');
          }

          if (method === 'PATCH') {
            const body = await readJsonBody(req);
            const now = new Date().toISOString();
            const nextStatus = ['draft', 'submitted', 'graded'].includes(body.status)
              ? body.status
              : row.status;
            const nextGrade =
              body.grade === null
                ? null
                : body.grade !== undefined
                ? Math.max(0, Math.min(100, Number(body.grade)))
                : row.grade;
            const nextFeedback =
              body.feedback !== undefined ? String(body.feedback).trim() : row.feedback;
            const nextHypothesis =
              body.hypothesis !== undefined ? String(body.hypothesis) : row.hypothesis;
            const nextAnalysis =
              body.analysisExplanation !== undefined
                ? String(body.analysisExplanation)
                : row.analysis_explanation;
            const nextConclusion =
              body.conclusion !== undefined ? String(body.conclusion) : row.conclusion;

            db.prepare(
              `UPDATE submissions
               SET status = ?, grade = ?, feedback = ?, hypothesis = ?,
                   analysis_explanation = ?, conclusion = ?,
                   graded_at = CASE WHEN ? = 'graded' THEN ? ELSE graded_at END,
                   graded_by_id = CASE WHEN ? = 'graded' THEN ? ELSE graded_by_id END,
                   graded_by_name = CASE WHEN ? = 'graded' THEN ? ELSE graded_by_name END,
                   updated_at = ?
               WHERE id = ?`
            ).run(
              nextStatus,
              nextGrade,
              nextFeedback,
              nextHypothesis,
              nextAnalysis,
              nextConclusion,
              nextStatus,
              now,
              nextStatus,
              adminUser.id,
              nextStatus,
              adminUser.username,
              now,
              subId
            );
            return sendJson(res, 200, { ok: true }, defaultHeaders);
          }

          if (method === 'DELETE') {
            db.prepare(`DELETE FROM submissions WHERE id = ?`).run(subId);
            reclaimDiskSpace(db);
            return sendJson(res, 200, { ok: true }, defaultHeaders);
          }
        }

        const adminCommentMatch = pathname.match(/^\/api\/admin\/comments\/([^/]+)$/);
        if (adminCommentMatch && method === 'DELETE') {
          const commentId = decodeURIComponent(adminCommentMatch[1]);
          const row = db
            .prepare(
              `SELECT sc.id, sc.author_id, au.role AS author_role, su.role AS sub_owner_role
               FROM submission_comments sc
               LEFT JOIN users au ON au.id = sc.author_id
               JOIN submissions sub ON sub.id = sc.submission_id
               JOIN users su ON su.id = sub.student_id
               WHERE sc.id = ?`
            )
            .get(commentId);
          if (!row) throw new HttpError(404, 'Comment not found.');

          if (
            adminUser.role !== 'super_admin' &&
            (!canAdminManageTargetRole('admin', row.sub_owner_role) ||
              (row.author_role && !canAdminManageTargetRole('admin', row.author_role)))
          ) {
            throw new HttpError(403, 'Access denied to protected account comment.');
          }
          db.prepare(`DELETE FROM submission_comments WHERE id = ?`).run(commentId);
          reclaimDiskSpace(db);
          return sendJson(res, 200, { ok: true }, defaultHeaders);
        }
      }

      throw new HttpError(404, `API route not found: ${method} ${pathname}`);
    } catch (err) {
      if (err instanceof HttpError) {
        return sendJson(res, err.status, {
          error: err.message,
          ...(err.code ? { code: err.code } : {}),
        });
      }
      console.error('[physim-api] Internal server error:', err);
      return sendJson(res, 500, { error: 'Internal server error.' });
    }
  });

  server.on('close', () => {
    if (sweepTimer) {
      clearInterval(sweepTimer);
      sweepTimer = null;
    }
  });

  return server;
}
