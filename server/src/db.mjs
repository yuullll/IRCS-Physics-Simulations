import fs from 'node:fs';
import path from 'node:path';
import { generateId, hashPassword } from './crypto.mjs';

const DEFAULT_ASSIGNMENTS = [
  {
    id: 'lab_coulomb_01',
    title: "Lab 01: Coulomb's Inverse Square Law",
    subtitle: 'Fixed Charge Magnitude, Varying Distance Verification',
    topic: 'Electrostatics & Field Calculus',
    course: 'em',
    description:
      'Investigate the electrostatic interaction force between point charges. Measure how the pairwise force decays with separation distance r in 3D, calculate percent error against theoretical Coulomb formulations, and inspect field streamlines and Gaussian surfaces.',
    objectives: [
      'Measure the electrostatic Coulomb force between two charges at varying separation distances.',
      'Verify that electrostatic force obeys an inverse-square relationship: F ∝ 1/r².',
      'Compare numerical simulated forces with the analytical Coulomb equation F = k·|q₁·q₂|/r².',
      'Calculate percent error and explain sources of divergence in finite numerical integration.',
    ],
    dueDate: '2026-12-31',
    assignedByName: 'AP Physics C Curriculum',
    fixedParameters: {
      q1Micro: 5.0,
      q2Micro: -5.0,
      kConstant: 8.98755e9,
    },
    rubric: {
      hypothesisMax: 20,
      dataAccuracyMax: 40,
      analysisMax: 25,
      explanationMax: 15,
      totalMax: 100,
    },
  },
  {
    id: 'lab_mechanics_01',
    title: 'Lab 02: 2D Kinematics & Conservation of Mechanical Energy',
    subtitle: 'Initial Velocity Angle, Ballistic Range & Conservation Laws',
    topic: 'Kinematics & Work-Energy Theorem',
    course: 'mechanics',
    description:
      'Design a projectile launch experiment with varied launch angles and initial speeds. Record the horizontal range, maximum vertex altitude, and time of flight. Confirm mechanical energy conservation E = K + U and evaluate drag dissipative losses.',
    objectives: [
      'Derive theoretical ballistic trajectory range R = (v₀² sin 2θ)/g using calculus kinematics.',
      'Collect flight trials across differing launch angles θ and initial launch velocities v₀.',
      'Verify mechanical energy conservation between launch point and vertex peak.',
      'Discuss the effect of quadratic aerodynamic drag on optimal launch angle.',
    ],
    dueDate: '2026-12-31',
    assignedByName: 'AP Physics C Curriculum',
    fixedParameters: {
      g: 9.8,
      mass: 1.0,
    },
    rubric: {
      hypothesisMax: 20,
      dataAccuracyMax: 40,
      analysisMax: 25,
      explanationMax: 15,
      totalMax: 100,
    },
  },
];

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

/**
 * Opens a persistent SQLite WAL database using `better-sqlite3` (Node 20 LTS on Ubuntu)
 * or Node's built-in `node:sqlite` (`DatabaseSync` on Node 22.5+ / Node 26).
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

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
  `);

  initializeSchema(db);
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
      class_id TEXT REFERENCES classes(id) ON DELETE SET NULL,
      due_date TEXT NOT NULL DEFAULT '',
      assigned_by_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      assigned_by_name TEXT NOT NULL,
      objectives_json TEXT NOT NULL DEFAULT '[]',
      fixed_params_json TEXT NOT NULL DEFAULT '{}',
      rubric_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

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

  seedCurriculumDefaults(db);
}

function seedCurriculumDefaults(db) {
  const alreadySeeded = db.prepare(`SELECT value FROM meta WHERE key = 'curriculum_seeded_v1'`).get();
  if (alreadySeeded) return;

  const now = new Date().toISOString();
  runInTransaction(db, () => {
    const insertClass = db.prepare(`
      INSERT OR IGNORE INTO classes (id, name, name_lower, course, instructor_id, created_at)
      VALUES (?, ?, ?, ?, NULL, ?)
    `);
    for (const c of DEFAULT_CLASSES) {
      insertClass.run(c.id, c.name, c.name.toLowerCase(), c.course, now);
    }

    const insertAssn = db.prepare(`
      INSERT OR IGNORE INTO assignments (
        id, title, subtitle, topic, description, course, class_id, due_date,
        assigned_by_id, assigned_by_name, objectives_json, fixed_params_json, rubric_json,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, NULL, ?, ?, ?, ?, ?, ?)
    `);
    for (const a of DEFAULT_ASSIGNMENTS) {
      insertAssn.run(
        a.id,
        a.title,
        a.subtitle,
        a.topic,
        a.description,
        a.course,
        a.dueDate,
        a.assignedByName,
        JSON.stringify(a.objectives),
        JSON.stringify(a.fixedParameters),
        JSON.stringify(a.rubric),
        now,
        now
      );
    }

    db.prepare(`INSERT OR REPLACE INTO meta (key, value) VALUES ('curriculum_seeded_v1', ?)`).run(now);
  });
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
    // Clean any conflicting pending request with the super_admin's reserved username/email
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
