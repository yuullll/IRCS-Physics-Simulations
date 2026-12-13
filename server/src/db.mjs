import fs from 'node:fs';
import path from 'node:path';
import { generateId, generateShareCode, hashPassword } from './crypto.mjs';

const DEFAULT_CLASSES = [
  {
    id: 'cls_ap_mech',
    name: 'AP Physics C: Mechanics',
    course: 'mechanics',
  },
  {
    id: 'cls_ap_em',
    name: 'AP Physics C: Electricity & Magnetism',
    course: 'em',
  },
];

function readPragmaSingleValue(db, pragmaName) {
  try {
    const row = db.prepare(`PRAGMA ${pragmaName}`).get();
    if (!row || typeof row !== 'object') return 0;
    const vals = Object.values(row);
    return Number(vals[0] ?? 0);
  } catch {
    return 0;
  }
}

/**
 * Opens a persistent SQLite WAL database with INCREMENTAL auto_vacuum enabled.
 * Supports `better-sqlite3` (Node 20 LTS on Ubuntu) and Node's built-in `node:sqlite`.
 */
export async function openDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true, mode: 0o700 });
  }

  let db = null;
  try {
    const mod = await import('better-sqlite3');
    const BetterSqlite3 = mod.default || mod;
    db = new BetterSqlite3(dbPath);
  } catch {
    const sqliteMod = await import('node:sqlite');
    db = new sqliteMod.DatabaseSync(dbPath);
  }

  // Attach resolved dbPath metadata on the connection object for storage metrics
  db.__physimDbPath = dbPath;

  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
  `);

  // Enable INCREMENTAL auto_vacuum so deleted rows release pages back to disk.
  // SQLite requires a one-time VACUUM when transitioning an existing database from NONE (0) to INCREMENTAL (2).
  const currentAutoVacuum = readPragmaSingleValue(db, 'auto_vacuum');
  if (currentAutoVacuum !== 2) {
    db.exec(`PRAGMA auto_vacuum = INCREMENTAL;`);
    if (dbPath !== ':memory:') {
      try {
        db.exec(`VACUUM;`);
      } catch (err) {
        console.warn('[physim-api] One-time VACUUM for auto_vacuum activation failed:', err);
      }
    }
  }

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA foreign_keys = ON;
  `);

  initializeSchema(db);
  runMigrations(db);
  purgeExpiredRecords(db);
  return db;
}

let txCounter = 0;

/**
 * Runs a synchronous callback inside an atomic SQLite transaction (supports nesting via SAVEPOINT).
 */
export function runInTransaction(db, fn) {
  const sp = `sp_${++txCounter}`;
  db.exec(`SAVEPOINT ${sp}`);
  try {
    const result = fn();
    db.exec(`RELEASE SAVEPOINT ${sp}`);
    return result;
  } catch (err) {
    try {
      db.exec(`ROLLBACK TO SAVEPOINT ${sp}`);
      db.exec(`RELEASE SAVEPOINT ${sp}`);
    } catch {
      // Ignore rollback cleanup failure if connection already aborted
    }
    throw err;
  }
}

function hasColumn(db, tableName, columnName) {
  const rows = db.prepare(`PRAGMA table_info(${tableName})`).all();
  return rows.some(r => r.name === columnName);
}

function initializeSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      name_lower TEXT NOT NULL UNIQUE,
      course TEXT NOT NULL DEFAULT 'em' CHECK (course IN ('mechanics', 'em')),
      instructor_id TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      username_lower TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL,
      email_lower TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('student', 'instructor', 'admin', 'super_admin')),
      avatar TEXT NOT NULL DEFAULT '🔬',
      class_id TEXT REFERENCES classes(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- Enforce strictly ONE active session per user at the database schema level (user_id UNIQUE)
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      user_agent TEXT,
      ip_address TEXT
    );

    CREATE TABLE IF NOT EXISTS pending_admin_requests (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      username_lower TEXT NOT NULL,
      email TEXT NOT NULL,
      email_lower TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      avatar TEXT NOT NULL DEFAULT '🛡️',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      created_at TEXT NOT NULL,
      reviewed_at TEXT,
      reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_pending_admin_username
      ON pending_admin_requests(username_lower) WHERE status = 'pending';
    CREATE UNIQUE INDEX IF NOT EXISTS idx_pending_admin_email
      ON pending_admin_requests(email_lower) WHERE status = 'pending';

    CREATE TABLE IF NOT EXISTS saved_scenes (
      id TEXT PRIMARY KEY,
      share_code TEXT UNIQUE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      mode TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_saved_scenes_user ON saved_scenes(user_id, updated_at DESC);

    CREATE TABLE IF NOT EXISTS auto_saves (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mode TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, mode)
    );

    CREATE TABLE IF NOT EXISTS assignments (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      topic TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      course TEXT NOT NULL DEFAULT 'em' CHECK (course IN ('mechanics', 'em')),
      class_id TEXT REFERENCES classes(id) ON DELETE CASCADE,
      target_scope TEXT NOT NULL DEFAULT 'class' CHECK (target_scope IN ('class', 'users')),
      due_date TEXT NOT NULL DEFAULT '',
      assigned_by_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      assigned_by_name TEXT NOT NULL,
      objectives_json TEXT NOT NULL DEFAULT '[]',
      fixed_params_json TEXT NOT NULL DEFAULT '{}',
      rubric_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assignment_targets (
      assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      PRIMARY KEY (assignment_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_assignment_targets_user ON assignment_targets(user_id);

    CREATE TABLE IF NOT EXISTS class_invite_codes (
      id TEXT PRIMARY KEY,
      class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      code_normalized TEXT NOT NULL UNIQUE,
      code_formatted TEXT NOT NULL UNIQUE,
      created_by_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_by_name TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_invite_codes_class ON class_invite_codes(class_id, expires_at);
    CREATE INDEX IF NOT EXISTS idx_invite_codes_expires ON class_invite_codes(expires_at);

    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      class_id TEXT REFERENCES classes(id) ON DELETE SET NULL,
      status TEXT NOT NULL CHECK (status IN ('draft', 'submitted', 'graded')),
      hypothesis TEXT NOT NULL DEFAULT '',
      data_table_json TEXT NOT NULL DEFAULT '[]',
      analysis_explanation TEXT NOT NULL DEFAULT '',
      conclusion TEXT NOT NULL DEFAULT '',
      scene_snapshot_json TEXT NOT NULL,
      grade REAL,
      feedback TEXT,
      graded_at TEXT,
      graded_by_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      graded_by_name TEXT,
      submitted_at TEXT,
      updated_at TEXT NOT NULL,
      UNIQUE(assignment_id, student_id)
    );

    CREATE INDEX IF NOT EXISTS idx_submissions_student ON submissions(student_id);

    CREATE TABLE IF NOT EXISTS submission_comments (
      id TEXT PRIMARY KEY,
      submission_id TEXT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
      author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      text TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_comments_submission ON submission_comments(submission_id, created_at ASC);
  `);

  seedDefaultClasses(db);
}

function seedDefaultClasses(db) {
  const alreadySeeded = db.prepare(`SELECT value FROM meta WHERE key = 'classes_seeded_v1'`).get();
  const legacySeeded = db.prepare(`SELECT value FROM meta WHERE key = 'curriculum_seeded_v1'`).get();
  if (alreadySeeded || legacySeeded) return;

  const now = new Date().toISOString();
  runInTransaction(db, () => {
    const insertClass = db.prepare(`
      INSERT OR IGNORE INTO classes (id, name, name_lower, course, instructor_id, created_at)
      VALUES (?, ?, ?, ?, NULL, ?)
    `);
    for (const c of DEFAULT_CLASSES) {
      insertClass.run(c.id, c.name, c.name.toLowerCase(), c.course, now);
    }
    db.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('classes_seeded_v1', ?)`).run(now);
  });
}

function generateUniqueShareCodeForDb(db) {
  const check = db.prepare(`SELECT 1 FROM saved_scenes WHERE share_code = ? LIMIT 1`);
  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = generateShareCode();
    if (!check.get(candidate)) return candidate;
  }
  throw new Error('Failed to generate unique share code.');
}

function runMigrations(db) {
  let reclaimedNeeded = false;

  // 1. Add share_code to saved_scenes and backfill any existing rows
  if (!hasColumn(db, 'saved_scenes', 'share_code')) {
    db.exec(`ALTER TABLE saved_scenes ADD COLUMN share_code TEXT;`);
  }
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_saved_scenes_share_code ON saved_scenes(share_code);`);

  const missingShareRows = db
    .prepare(`SELECT id FROM saved_scenes WHERE share_code IS NULL OR share_code = ''`)
    .all();
  if (missingShareRows.length > 0) {
    runInTransaction(db, () => {
      const upd = db.prepare(`UPDATE saved_scenes SET share_code = ? WHERE id = ?`);
      for (const r of missingShareRows) {
        upd.run(generateUniqueShareCodeForDb(db), r.id);
      }
    });
  }

  // 2. Add target_scope to assignments
  if (!hasColumn(db, 'assignments', 'target_scope')) {
    db.exec(`ALTER TABLE assignments ADD COLUMN target_scope TEXT NOT NULL DEFAULT 'class';`);
  }

  // 3. One-time cleanup: purge legacy unassigned default/fallback assignments (e.g. lab_coulomb_01, lab_mechanics_01)
  const cleanedDefaults = db
    .prepare(`SELECT value FROM meta WHERE key = 'unassigned_defaults_purged_v2'`)
    .get();
  if (!cleanedDefaults) {
    const now = new Date().toISOString();
    runInTransaction(db, () => {
      db.prepare(
        `DELETE FROM assignments
         WHERE (id IN ('lab_coulomb_01', 'lab_mechanics_01') AND assigned_by_id IS NULL)
            OR (class_id IS NULL AND id NOT IN (SELECT DISTINCT assignment_id FROM assignment_targets))`
      ).run();
      db.prepare(
        `INSERT OR REPLACE INTO meta (key, value) VALUES ('unassigned_defaults_purged_v2', ?)`
      ).run(now);
    });
    reclaimedNeeded = true;
  }

  // 4. Hard-delete any legacy approved/rejected pending_admin_requests so zero stale password hashes linger
  const cleanedReqs = db
    .prepare(`SELECT COUNT(*) AS cnt FROM pending_admin_requests WHERE status != 'pending'`)
    .get();
  if (Number(cleanedReqs?.cnt || 0) > 0) {
    db.prepare(`DELETE FROM pending_admin_requests WHERE status != 'pending'`).run();
    reclaimedNeeded = true;
  }

  // 5. Clear any dangling classes.instructor_id pointers to deleted users
  db.prepare(
    `UPDATE classes SET instructor_id = NULL
     WHERE instructor_id IS NOT NULL
       AND instructor_id NOT IN (SELECT id FROM users)`
  ).run();

  if (reclaimedNeeded) {
    reclaimDiskSpace(db);
  }
}

/**
 * Reclaims freed SQLite pages back to the OS and truncates the WAL journal immediately.
 */
export function reclaimDiskSpace(db) {
  try {
    db.exec(`PRAGMA incremental_vacuum;`);
  } catch {
    // Ignore if unavailable
  }
  try {
    db.exec(`PRAGMA wal_checkpoint(TRUNCATE);`);
  } catch {
    // Ignore on :memory: or transient busy state
  }
}

/**
 * Hard-deletes expired sessions and expired class join codes, reclaiming space if any were purged.
 */
export function purgeExpiredRecords(db) {
  const nowIso = new Date().toISOString();
  const expiredSessions = db
    .prepare(`DELETE FROM sessions WHERE expires_at <= ?`)
    .run(nowIso);
  const expiredCodes = db
    .prepare(`DELETE FROM class_invite_codes WHERE expires_at <= ?`)
    .run(nowIso);

  const sessionsRemoved = Number(expiredSessions?.changes || 0);
  const codesRemoved = Number(expiredCodes?.changes || 0);
  if (sessionsRemoved > 0 || codesRemoved > 0) {
    reclaimDiskSpace(db);
  }
  return { sessionsRemoved, codesRemoved };
}

/**
 * Completely wipes a user and every dependent row from SQLite, then reclaims freed pages on disk.
 */
export function hardDeleteUser(db, userId) {
  runInTransaction(db, () => {
    db.prepare(`UPDATE classes SET instructor_id = NULL WHERE instructor_id = ?`).run(userId);
    db.prepare(`DELETE FROM users WHERE id = ?`).run(userId);
  });
  reclaimDiskSpace(db);
}

/**
 * Completely wipes a class, its invite codes, and its class-scoped assignments (cascading to
 * assignment_targets, submissions, and submission_comments), while unassigning enrolled users'
 * class_id, then reclaims freed pages on disk.
 */
export function hardDeleteClass(db, classId) {
  runInTransaction(db, () => {
    db.prepare(`UPDATE users SET class_id = NULL WHERE class_id = ?`).run(classId);
    db.prepare(`DELETE FROM class_invite_codes WHERE class_id = ?`).run(classId);
    db.prepare(`DELETE FROM assignments WHERE class_id = ?`).run(classId);
    db.prepare(`DELETE FROM classes WHERE id = ?`).run(classId);
  });
  reclaimDiskSpace(db);
}

/**
 * Returns real-time SQLite file sizes, page/freelist telemetry, and live table row counts.
 * Respects Admin Isolation when `isSuperAdmin === false` so non-super-admins never observe
 * hidden admin/super_admin row counts.
 */
export function getStorageMetrics(db, dbPathOverride = null, isSuperAdmin = true) {
  const resolvedPath = dbPathOverride || db.__physimDbPath || ':memory:';
  let dbBytes = 0;
  let walBytes = 0;
  let shmBytes = 0;

  if (resolvedPath && resolvedPath !== ':memory:') {
    const safeStat = p => {
      try {
        return fs.statSync(p).size;
      } catch {
        return 0;
      }
    };
    dbBytes = safeStat(resolvedPath);
    walBytes = safeStat(`${resolvedPath}-wal`);
    shmBytes = safeStat(`${resolvedPath}-shm`);
  }

  const pageSize = readPragmaSingleValue(db, 'page_size');
  const pageCount = readPragmaSingleValue(db, 'page_count');
  const freelistPages = readPragmaSingleValue(db, 'freelist_count');
  const autoVacuumCode = readPragmaSingleValue(db, 'auto_vacuum');
  const autoVacuumMode =
    autoVacuumCode === 2 ? 'INCREMENTAL' : autoVacuumCode === 1 ? 'FULL' : 'NONE';

  const count = (sql, ...args) => Number(db.prepare(sql).get(...args)?.cnt || 0);
  const roleFilter = isSuperAdmin
    ? `('student', 'instructor', 'admin', 'super_admin')`
    : `('student', 'instructor')`;

  return {
    dbBytes,
    walBytes,
    shmBytes,
    totalBytes: dbBytes + walBytes + shmBytes,
    pageSize,
    pageCount,
    freelistPages,
    autoVacuumMode,
    counts: {
      users: count(`SELECT COUNT(*) AS cnt FROM users WHERE role IN ${roleFilter}`),
      sessions: count(
        `SELECT COUNT(*) AS cnt FROM sessions s JOIN users u ON u.id = s.user_id WHERE u.role IN ${roleFilter}`
      ),
      pendingAdminRequests: isSuperAdmin
        ? count(`SELECT COUNT(*) AS cnt FROM pending_admin_requests WHERE status = 'pending'`)
        : 0,
      classes: count(`SELECT COUNT(*) AS cnt FROM classes`),
      classInviteCodes: count(`SELECT COUNT(*) AS cnt FROM class_invite_codes`),
      savedScenes: count(
        `SELECT COUNT(*) AS cnt FROM saved_scenes sc JOIN users u ON u.id = sc.user_id WHERE u.role IN ${roleFilter}`
      ),
      autoSaves: count(
        `SELECT COUNT(*) AS cnt FROM auto_saves a JOIN users u ON u.id = a.user_id WHERE u.role IN ${roleFilter}`
      ),
      assignments: count(`SELECT COUNT(*) AS cnt FROM assignments`),
      submissions: count(
        `SELECT COUNT(*) AS cnt FROM submissions sub JOIN users u ON u.id = sub.student_id WHERE u.role IN ${roleFilter}`
      ),
      comments: count(
        `SELECT COUNT(*) AS cnt FROM submission_comments sc
         JOIN submissions sub ON sub.id = sc.submission_id
         JOIN users u ON u.id = sub.student_id
         WHERE u.role IN ${roleFilter}`
      ),
    },
  };
}

/**
 * Idempotently seeds the protected super_admin account when credentials are provided
 * via server environment variables or seed CLI. Never overwrites an existing super_admin password.
 */
export async function ensureSuperAdmin(db, { username, email, initialPassword }) {
  if (!username || !email || !initialPassword) {
    return null;
  }

  const trimmedUsername = username.trim();
  const trimmedEmail = email.trim();
  const usernameLower = trimmedUsername.toLowerCase();
  const emailLower = trimmedEmail.toLowerCase();

  const existingSuper = db
    .prepare(`SELECT id, username, email, role FROM users WHERE role = 'super_admin' LIMIT 1`)
    .get();
  if (existingSuper) {
    return existingSuper;
  }

  const passwordHash = await hashPassword(initialPassword);
  const now = new Date().toISOString();
  const id = generateId('usr_sa');

  runInTransaction(db, () => {
    db.prepare(
      `DELETE FROM pending_admin_requests WHERE username_lower = ? OR email_lower = ?`
    ).run(usernameLower, emailLower);

    const existingByIdentity = db
      .prepare(`SELECT id FROM users WHERE email_lower = ? OR username_lower = ? LIMIT 1`)
      .get(emailLower, usernameLower);

    if (existingByIdentity) {
      db.prepare(
        `UPDATE users
         SET username = ?, username_lower = ?, email = ?, email_lower = ?, role = 'super_admin', updated_at = ?
         WHERE id = ?`
      ).run(trimmedUsername, usernameLower, trimmedEmail, emailLower, now, existingByIdentity.id);
    } else {
      db.prepare(
        `INSERT INTO users (
           id, username, username_lower, email, email_lower, password_hash,
           role, avatar, class_id, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, 'super_admin', '🛡️', NULL, ?, ?)`
      ).run(id, trimmedUsername, usernameLower, trimmedEmail, emailLower, passwordHash, now, now);
    }
  });

  return db.prepare(`SELECT id, username, email, role FROM users WHERE role = 'super_admin' LIMIT 1`).get();
}
