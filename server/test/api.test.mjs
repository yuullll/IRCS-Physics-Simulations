import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApiServer } from '../src/app.mjs';
import { SHARE_CODE_REGEX } from '../src/crypto.mjs';
import { ensureSuperAdmin, openDatabase } from '../src/db.mjs';

async function startTestHarness(opts = {}) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'physim-api-test-'));
  const dbPath = path.join(tmpDir, 'test.db');
  const db = await openDatabase(dbPath);

  // Test-only dummy credentials (never production credentials)
  const superAdmin = await ensureSuperAdmin(db, {
    username: 'Yul Jiang',
    email: 'yuljiangzy@gmail.com',
    initialPassword: 'TestOnly_SuperPassword_99!',
  });

  const server = createApiServer(db, {
    forceInsecureCookies: false,
    authRateLimitMax: opts.authRateLimitMax ?? 200,
    sweepIntervalMs: 0,
    dbPath,
    ...opts,
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  async function request(method, route, { body, cookie, headers = {} } = {}) {
    const reqHeaders = {
      'X-Forwarded-Proto': 'https',
      ...headers,
    };
    if (cookie) reqHeaders.Cookie = cookie;
    if (body !== undefined) reqHeaders['Content-Type'] = 'application/json';

    const res = await fetch(`${baseUrl}${route}`, {
      method,
      headers: reqHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const setCookie = res.headers.get('set-cookie') || '';
    const cookiePair = setCookie ? setCookie.split(';')[0] : null;
    const json = await res.json();
    return { status: res.status, json, setCookie, cookiePair };
  }

  async function cleanup() {
    await new Promise(resolve => server.close(resolve));
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  return { db, dbPath, superAdmin, request, cleanup };
}

test('1. Guest restrictions: unauthenticated visitors default to guest, get blank assignments, and are blocked from writes & admin endpoints', async () => {
  const h = await startTestHarness();
  try {
    const boot = await h.request('GET', '/api/bootstrap');
    assert.equal(boot.status, 200);
    assert.equal(boot.json.authenticated, false);
    assert.equal(boot.json.role, 'guest');
    assert.equal(boot.json.user, null);
    assert.equal(boot.json.savedScenes.length, 0);
    // Zero fallback/unassigned lab assignments for Guests
    assert.equal(boot.json.assignments.length, 0);
    assert.equal(boot.json.managedAssignments.length, 0);
    assert.equal(boot.json.teacherRoster.length, 0);
    assert.equal(boot.json.teacherSubmissions.length, 0);

    // Every write / protected endpoint must reject Guest with 401
    const saveScene = await h.request('POST', '/api/scenes', {
      body: { title: 'Guest Scene', snapshot: { mode: 'field' } },
    });
    assert.equal(saveScene.status, 401);

    const autoSave = await h.request('PUT', '/api/autosaves/field', {
      body: { snapshot: { mode: 'field' } },
    });
    assert.equal(autoSave.status, 401);

    const submitDraft = await h.request('PUT', '/api/submissions/draft', {
      body: { assignmentId: 'lab_nonexistent', hypothesis: 'test' },
    });
    assert.equal(submitDraft.status, 401);

    const submitFinal = await h.request('POST', '/api/submissions/submit', {
      body: { assignmentId: 'lab_nonexistent', hypothesis: 'test' },
    });
    assert.equal(submitFinal.status, 401);

    const joinCode = await h.request('POST', '/api/classes/join-by-code', {
      body: { code: 'ABCD-EFGH-JKLM' },
    });
    assert.equal(joinCode.status, 401);

    const profilePatch = await h.request('PATCH', '/api/account/profile', {
      body: { username: 'Hacker' },
    });
    assert.equal(profilePatch.status, 401);

    const adminOverview = await h.request('GET', '/api/admin/overview');
    assert.equal(adminOverview.status, 401);
  } finally {
    await h.cleanup();
  }
});

test('2. Case-insensitive username & email uniqueness across active accounts, super_admin, and pending requests', async () => {
  const h = await startTestHarness();
  try {
    const clashSuperName = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'yul jiang',
        email: 'impersonator@example.com',
        password: 'ValidPassword123!',
        role: 'student',
      },
    });
    assert.equal(clashSuperName.status, 409);

    const clashSuperEmail = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'SomeoneElse',
        email: 'YULJIANGZY@GMAIL.COM',
        password: 'ValidPassword123!',
        role: 'student',
      },
    });
    assert.equal(clashSuperEmail.status, 409);

    const reg1 = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'Elena Rostova',
        email: 'Elena.Rostova@School.edu',
        password: 'StudentPassword123!',
        role: 'student',
        classId: 'cls_ap_em',
      },
    });
    assert.equal(reg1.status, 201);
    assert.match(reg1.setCookie, /HttpOnly/i);
    assert.match(reg1.setCookie, /SameSite=Lax/i);
    assert.match(reg1.setCookie, /Secure/i);
    assert.equal('password_hash' in reg1.json.user, false);

    const dupUser = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'elena rostova',
        email: 'different@school.edu',
        password: 'StudentPassword123!',
        role: 'student',
      },
    });
    assert.equal(dupUser.status, 409);

    const dupEmail = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'Different Student',
        email: 'elena.rostova@school.edu',
        password: 'StudentPassword123!',
        role: 'student',
      },
    });
    assert.equal(dupEmail.status, 409);
  } finally {
    await h.cleanup();
  }
});

test('3. Single active session per account: logging in on a second device immediately invalidates the first session', async () => {
  const h = await startTestHarness();
  try {
    const reg = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'Marcus Lin',
        email: 'marcus@school.edu',
        password: 'InitialPassword123!',
        role: 'student',
      },
    });
    assert.equal(reg.status, 201);
    const sessionDeviceA = reg.cookiePair;

    const saveA = await h.request('POST', '/api/scenes', {
      cookie: sessionDeviceA,
      body: {
        title: 'Dipole Scene',
        description: 'Cloud synced',
        snapshot: { id: 's1', version: '2.0', timestamp: '2026-12-13', title: 'Dipole Scene', mode: 'field' },
      },
    });
    assert.equal(saveA.status, 201);

    const loginB = await h.request('POST', '/api/auth/login', {
      body: { identifier: 'marcus@school.edu', password: 'InitialPassword123!' },
    });
    assert.equal(loginB.status, 200);
    const sessionDeviceB = loginB.cookiePair;
    assert.notEqual(sessionDeviceA, sessionDeviceB);

    const bootA = await h.request('GET', '/api/bootstrap', { cookie: sessionDeviceA });
    assert.equal(bootA.json.authenticated, false);
    assert.equal(bootA.json.role, 'guest');

    const writeA = await h.request('POST', '/api/scenes', {
      cookie: sessionDeviceA,
      body: { title: 'Blocked Old Session', snapshot: { mode: 'field' } },
    });
    assert.equal(writeA.status, 401);

    const bootB = await h.request('GET', '/api/bootstrap', { cookie: sessionDeviceB });
    assert.equal(bootB.json.authenticated, true);
    assert.equal(bootB.json.savedScenes.length, 1);
    assert.equal(bootB.json.savedScenes[0].title, 'Dipole Scene');

    const pwChange = await h.request('POST', '/api/account/password', {
      cookie: sessionDeviceB,
      body: { currentPassword: 'InitialPassword123!', newPassword: 'RotatedPassword456!' },
    });
    assert.equal(pwChange.status, 200);
    const rotatedCookie = pwChange.cookiePair;

    const oldLogin = await h.request('POST', '/api/auth/login', {
      body: { identifier: 'Marcus Lin', password: 'InitialPassword123!' },
    });
    assert.equal(oldLogin.status, 401);

    const oldCookieCheck = await h.request('GET', '/api/scenes', { cookie: sessionDeviceB });
    assert.equal(oldCookieCheck.status, 401);

    const newCookieCheck = await h.request('GET', '/api/scenes', { cookie: rotatedCookie });
    assert.equal(newCookieCheck.status, 200);
  } finally {
    await h.cleanup();
  }
});

test('4. Controlled Admin registration, Strict Admin Isolation, hard-delete of processed requests, and Super-Admin authority', async () => {
  const h = await startTestHarness();
  try {
    const stuReg = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'Nora Student',
        email: 'nora@school.edu',
        password: 'NoraPassword123!',
        role: 'student',
        classId: 'cls_ap_em',
      },
    });
    const studentId = stuReg.json.user.id;
    const studentCookie = stuReg.cookiePair;

    const instReg = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'Prof. Clara Wu',
        email: 'cwu@school.edu',
        password: 'TeacherPassword123!',
        role: 'instructor',
        classId: 'cls_ap_em',
      },
    });
    const instructorId = instReg.json.user.id;
    const instructorCookie = instReg.cookiePair;

    // Teacher assigns a class-wide lab to cls_ap_em
    const assnRes = await h.request('POST', '/api/assignments', {
      cookie: instructorCookie,
      body: {
        title: 'EM Lab 1',
        course: 'em',
        classId: 'cls_ap_em',
        targetScope: 'class',
        dueDate: '2026-12-31',
      },
    });
    assert.equal(assnRes.status, 201);
    const assnId = assnRes.json.assignment.id;

    // Student saves a scene and submits the assigned lab report
    await h.request('POST', '/api/scenes', {
      cookie: studentCookie,
      body: { title: 'Nora Scene', snapshot: { mode: 'field' } },
    });
    const stuSub = await h.request('POST', '/api/submissions/submit', {
      cookie: studentCookie,
      body: {
        assignmentId: assnId,
        hypothesis: 'F proportional to 1/r^2',
        dataTable: [],
        analysisExplanation: 'Linear slope',
        conclusion: 'Verified',
        sceneSnapshot: { mode: 'field' },
      },
    });
    assert.equal(stuSub.status, 200);

    // Instructor can grade Nora's submission, but CANNOT access /api/admin/*
    const gradeRes = await h.request('POST', `/api/submissions/${stuSub.json.submission.id}/grade`, {
      cookie: instructorCookie,
      body: { grade: 96, feedback: 'Great calculus reasoning!' },
    });
    assert.equal(gradeRes.status, 200);

    const instAdminTry = await h.request('GET', '/api/admin/overview', {
      cookie: instructorCookie,
    });
    assert.equal(instAdminTry.status, 403);

    // Admin Candidates 1, 2, 3 request Administrator accounts
    const adminReq1 = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'Admin One',
        email: 'admin1@school.edu',
        password: 'AdminOnePassword123!',
        role: 'admin',
      },
    });
    assert.equal(adminReq1.status, 202);
    assert.equal(adminReq1.json.status, 'pending_admin_approval');
    assert.equal(adminReq1.cookiePair, null);

    const clashPending = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'ADMIN ONE',
        email: 'other@school.edu',
        password: 'OtherPassword123!',
        role: 'student',
      },
    });
    assert.equal(clashPending.status, 409);

    const prematureLogin = await h.request('POST', '/api/auth/login', {
      body: { identifier: 'admin1@school.edu', password: 'AdminOnePassword123!' },
    });
    assert.equal(prematureLogin.status, 403);
    assert.equal(prematureLogin.json.code, 'ADMIN_APPROVAL_PENDING');

    const adminReq2 = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'Admin Two',
        email: 'admin2@school.edu',
        password: 'AdminTwoPassword123!',
        role: 'admin',
      },
    });
    assert.equal(adminReq2.status, 202);

    const adminReq3 = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'Admin Three',
        email: 'admin3@school.edu',
        password: 'AdminThreePassword123!',
        role: 'admin',
      },
    });
    assert.equal(adminReq3.status, 202);

    // Yul Jiang (super_admin) signs in
    const superLogin = await h.request('POST', '/api/auth/login', {
      body: { identifier: 'yuljiangzy@gmail.com', password: 'TestOnly_SuperPassword_99!' },
    });
    assert.equal(superLogin.status, 200);
    assert.equal(superLogin.json.user.role, 'super_admin');
    const superCookie = superLogin.cookiePair;

    const superSceneRes = await h.request('POST', '/api/scenes', {
      cookie: superCookie,
      body: { title: 'Yul Private Scene', snapshot: { mode: 'circuit' } },
    });
    assert.equal(superSceneRes.status, 201);
    const superSceneId = superSceneRes.json.scene.id;

    // Approve Admin One and Admin Two -> processed request rows are HARD-DELETED immediately!
    const approve1 = await h.request(
      'POST',
      `/api/admin/requests/${adminReq1.json.requestId}/approve`,
      { cookie: superCookie }
    );
    assert.equal(approve1.status, 200);
    const admin1Id = approve1.json.user.id;
    assert.equal(
      h.db.prepare(`SELECT COUNT(*) AS cnt FROM pending_admin_requests WHERE id = ?`).get(adminReq1.json.requestId).cnt,
      0
    );

    const approve2 = await h.request(
      'POST',
      `/api/admin/requests/${adminReq2.json.requestId}/approve`,
      { cookie: superCookie }
    );
    assert.equal(approve2.status, 200);
    const admin2Id = approve2.json.user.id;

    const admin2Login = await h.request('POST', '/api/auth/login', {
      body: { identifier: 'admin2@school.edu', password: 'AdminTwoPassword123!' },
    });
    assert.equal(admin2Login.status, 200);
    const admin2Scene = await h.request('POST', '/api/scenes', {
      cookie: admin2Login.cookiePair,
      body: { title: 'Admin Two Private Scene', snapshot: { mode: 'field' } },
    });
    const admin2SceneId = admin2Scene.json.scene.id;

    // Strict Admin Isolation checks for Admin One
    const admin1Login = await h.request('POST', '/api/auth/login', {
      body: { identifier: 'admin1@school.edu', password: 'AdminOnePassword123!' },
    });
    assert.equal(admin1Login.status, 200);
    const admin1Cookie = admin1Login.cookiePair;

    const admin1Overview = await h.request('GET', '/api/admin/overview', {
      cookie: admin1Cookie,
    });
    assert.equal(admin1Overview.status, 200);

    const visibleUserIds = admin1Overview.json.users.map(u => u.id);
    const visibleSessionUserIds = admin1Overview.json.sessions.map(s => s.userId);
    assert.ok(visibleUserIds.includes(studentId));
    assert.ok(visibleUserIds.includes(instructorId));
    assert.equal(visibleUserIds.includes(admin1Id), false);
    assert.equal(visibleUserIds.includes(admin2Id), false);
    assert.equal(visibleUserIds.includes(h.superAdmin.id), false);
    // Admin One MUST NOT see sessions of Admin Two or Yul Jiang!
    assert.equal(visibleSessionUserIds.includes(admin2Id), false);
    assert.equal(visibleSessionUserIds.includes(h.superAdmin.id), false);

    // Admin One MUST NOT revoke sessions of Admin Two or Yul Jiang!
    assert.equal(
      (await h.request('DELETE', `/api/admin/sessions/${admin2Id}`, { cookie: admin1Cookie })).status,
      403
    );
    assert.equal(
      (await h.request('DELETE', `/api/admin/sessions/${h.superAdmin.id}`, { cookie: admin1Cookie })).status,
      403
    );

    assert.equal(admin1Overview.json.pendingAdminRequests.length, 0);
    assert.equal((await h.request('GET', '/api/admin/requests', { cookie: admin1Cookie })).status, 403);
    assert.equal(
      (await h.request('POST', `/api/admin/requests/${adminReq3.json.requestId}/approve`, { cookie: admin1Cookie })).status,
      403
    );

    const visibleSceneIds = admin1Overview.json.savedScenes.map(s => s.id);
    assert.equal(visibleSceneIds.includes(superSceneId), false);
    assert.equal(visibleSceneIds.includes(admin2SceneId), false);

    for (const protectedId of [admin2Id, h.superAdmin.id]) {
      assert.equal((await h.request('GET', `/api/admin/users/${protectedId}`, { cookie: admin1Cookie })).status, 403);
      assert.equal(
        (await h.request('PATCH', `/api/admin/users/${protectedId}`, {
          cookie: admin1Cookie,
          body: { role: 'student', newPassword: 'HackedPassword123!' },
        })).status,
        403
      );
      assert.equal((await h.request('DELETE', `/api/admin/users/${protectedId}`, { cookie: admin1Cookie })).status, 403);
    }

    assert.equal((await h.request('DELETE', `/api/admin/scenes/${superSceneId}`, { cookie: admin1Cookie })).status, 403);
    assert.equal((await h.request('DELETE', `/api/scenes/${admin2SceneId}`, { cookie: admin1Cookie })).status, 403);
    assert.equal(
      (await h.request('PATCH', `/api/admin/users/${instructorId}`, {
        cookie: admin1Cookie,
        body: { role: 'admin' },
      })).status,
      403
    );

    // Reject Admin Three -> row is HARD-DELETED immediately (zero lingering password hashes!)
    const reject3 = await h.request(
      'POST',
      `/api/admin/requests/${adminReq3.json.requestId}/reject`,
      { cookie: superCookie }
    );
    assert.equal(reject3.status, 200);
    assert.equal(
      h.db.prepare(`SELECT COUNT(*) AS cnt FROM pending_admin_requests`).get().cnt,
      0
    );
    const rejectedLogin = await h.request('POST', '/api/auth/login', {
      body: { identifier: 'admin3@school.edu', password: 'AdminThreePassword123!' },
    });
    assert.equal(rejectedLogin.status, 401);

    // Yul Jiang can delete Admin One and Admin One's session dies immediately
    assert.equal((await h.request('DELETE', `/api/admin/users/${admin1Id}`, { cookie: superCookie })).status, 200);
    assert.equal((await h.request('GET', '/api/admin/overview', { cookie: admin1Cookie })).status, 401);
    assert.equal((await h.request('DELETE', '/api/account', { cookie: superCookie })).status, 403);
    assert.equal((await h.request('DELETE', `/api/admin/users/${h.superAdmin.id}`, { cookie: superCookie })).status, 403);
  } finally {
    await h.cleanup();
  }
});

test('5. Auth endpoint rate limiting blocks brute-force floods with 429', async () => {
  const h = await startTestHarness({ authRateLimitMax: 4 });
  try {
    for (let i = 0; i < 4; i++) {
      const r = await h.request('POST', '/api/auth/login', {
        body: { identifier: 'nobody@school.edu', password: 'WrongPassword!' },
      });
      assert.equal(r.status, 401);
    }
    const fifth = await h.request('POST', '/api/auth/login', {
      body: { identifier: 'nobody@school.edu', password: 'WrongPassword!' },
    });
    assert.equal(fifth.status, 429);
  } finally {
    await h.cleanup();
  }
});

test('6. All-mode scene persistence, high-entropy share links, zero owner leakage, receiver copy, and immediate 404 retirement on delete', async () => {
  const h = await startTestHarness();
  try {
    const alice = await h.request('POST', '/api/auth/register', {
      body: { username: 'Alice Creator', email: 'alice@school.edu', password: 'Password123!', role: 'student' },
    });
    const bob = await h.request('POST', '/api/auth/register', {
      body: { username: 'Bob Receiver', email: 'bob@school.edu', password: 'Password123!', role: 'student' },
    });

    // Alice saves a Topic 1.2 Kinematics scene with real workbenchState + viewMode + camera
    const snapshot = {
      id: 'snap_kin12',
      version: '2.0',
      timestamp: '2026-12-13T12:00:00Z',
      title: 'Cubic Turnaround 2D View',
      mode: 'kinematics12',
      viewMode: '2d',
      workbenchState: {
        scenario: 'oscillating_wave',
        t1: 1.5,
        dt: 1.25,
        simTime: 2.1,
        objectModel: 'particle',
      },
      camera: { x: 4, y: 6, z: 12, targetX: 0, targetY: 1, targetZ: 0 },
    };

    const saveRes = await h.request('POST', '/api/scenes', {
      cookie: alice.cookiePair,
      body: {
        title: 'Cubic Turnaround 2D View',
        description: 'Topic 1.2 custom wave config',
        mode: 'kinematics12',
        snapshot,
      },
    });
    assert.equal(saveRes.status, 201);
    const aliceScene = saveRes.json.scene;
    assert.equal(aliceScene.mode, 'kinematics12');
    assert.match(aliceScene.shareCode, SHARE_CODE_REGEX);

    // Public (Guest!) fetch via /api/shared-scenes/:shareCode exposes snapshot but ZERO owner details!
    const publicGet = await h.request('GET', `/api/shared-scenes/${aliceScene.shareCode}`);
    assert.equal(publicGet.status, 200);
    assert.equal(publicGet.json.scene.shareCode, aliceScene.shareCode);
    assert.equal(publicGet.json.scene.mode, 'kinematics12');
    assert.equal(publicGet.json.scene.snapshot.viewMode, '2d');
    assert.equal(publicGet.json.scene.snapshot.workbenchState.scenario, 'oscillating_wave');
    assert.equal('userId' in publicGet.json.scene, false);
    assert.equal('userName' in publicGet.json.scene, false);
    assert.equal('userEmail' in publicGet.json.scene, false);
    assert.equal('userRole' in publicGet.json.scene, false);

    // Bob ("Save This Scene") saves a copy to his own cloud account -> gets brand-new shareCode
    const bobCopy = await h.request('POST', '/api/scenes', {
      cookie: bob.cookiePair,
      body: {
        title: publicGet.json.scene.title,
        description: publicGet.json.scene.description,
        mode: publicGet.json.scene.mode,
        snapshot: publicGet.json.scene.snapshot,
      },
    });
    assert.equal(bobCopy.status, 201);
    assert.match(bobCopy.json.scene.shareCode, SHARE_CODE_REGEX);
    assert.notEqual(bobCopy.json.scene.shareCode, aliceScene.shareCode);

    // When Alice deletes her scene, her share link IMMEDIATELY retires with 404 (while Bob's copy remains live!)
    const delAliceScene = await h.request('DELETE', `/api/scenes/${aliceScene.id}`, {
      cookie: alice.cookiePair,
    });
    assert.equal(delAliceScene.status, 200);

    const deadLink = await h.request('GET', `/api/shared-scenes/${aliceScene.shareCode}`);
    assert.equal(deadLink.status, 404);
    assert.equal(deadLink.json.code, 'SCENE_NOT_FOUND');

    const bobLinkStillLive = await h.request('GET', `/api/shared-scenes/${bobCopy.json.scene.shareCode}`);
    assert.equal(bobLinkStillLive.status, 200);

    // When Bob deletes his account, Bob's shared link ALSO immediately retires with 404!
    assert.equal((await h.request('DELETE', '/api/account', { cookie: bob.cookiePair })).status, 200);
    assert.equal(
      (await h.request('GET', `/api/shared-scenes/${bobCopy.json.scene.shareCode}`)).status,
      404
    );
  } finally {
    await h.cleanup();
  }
});

test('7. Targeted lab assignments (class-wide vs specific users), blank unassigned panel, teacher edit/delete & cascade', async () => {
  const h = await startTestHarness();
  try {
    const teacher = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'Prof. Euler',
        email: 'euler@school.edu',
        password: 'Password123!',
        role: 'instructor',
        classId: 'cls_ap_mech',
      },
    });
    const stuMech1 = await h.request('POST', '/api/auth/register', {
      body: { username: 'Mech Student 1', email: 'm1@school.edu', password: 'Password123!', role: 'student', classId: 'cls_ap_mech' },
    });
    const stuMech2 = await h.request('POST', '/api/auth/register', {
      body: { username: 'Mech Student 2', email: 'm2@school.edu', password: 'Password123!', role: 'student', classId: 'cls_ap_mech' },
    });
    const stuEm = await h.request('POST', '/api/auth/register', {
      body: { username: 'EM Student', email: 'em1@school.edu', password: 'Password123!', role: 'student', classId: 'cls_ap_em' },
    });

    // Initially ALL students have 0 assigned lab reports (blank panel!)
    for (const s of [stuMech1, stuMech2, stuEm]) {
      const b = await h.request('GET', '/api/bootstrap', { cookie: s.cookiePair });
      assert.equal(b.json.assignments.length, 0);
    }

    // 1. Class-wide assignment to cls_ap_mech
    const classLab = await h.request('POST', '/api/assignments', {
      cookie: teacher.cookiePair,
      body: {
        title: 'Projectile Lab',
        course: 'mechanics',
        classId: 'cls_ap_mech',
        targetScope: 'class',
        dueDate: '2026-12-20',
      },
    });
    assert.equal(classLab.status, 201);
    const classLabId = classLab.json.assignment.id;

    // Both Mech students see it; EM student gets 0 AND is blocked 403 from submitting!
    assert.equal((await h.request('GET', '/api/bootstrap', { cookie: stuMech1.cookiePair })).json.assignments.length, 1);
    assert.equal((await h.request('GET', '/api/bootstrap', { cookie: stuMech2.cookiePair })).json.assignments.length, 1);
    assert.equal((await h.request('GET', '/api/bootstrap', { cookie: stuEm.cookiePair })).json.assignments.length, 0);
    assert.equal(
      (await h.request('PUT', '/api/submissions/draft', {
        cookie: stuEm.cookiePair,
        body: { assignmentId: classLabId, hypothesis: 'Unauthorized attempt' },
      })).status,
      403
    );

    // 2. Teacher updates assignment to target ONLY Mech Student 1 (specific user targeting!)
    const patchRes = await h.request('PATCH', `/api/assignments/${classLabId}`, {
      cookie: teacher.cookiePair,
      body: {
        title: 'Projectile Lab (Honors)',
        targetScope: 'users',
        classId: 'cls_ap_mech',
        targetUserIds: [stuMech1.json.user.id],
      },
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.json.assignment.title, 'Projectile Lab (Honors)');
    assert.equal(patchRes.json.assignment.targetScope, 'users');
    assert.deepEqual(patchRes.json.assignment.targetUserIds, [stuMech1.json.user.id]);

    // Now ONLY Mech Student 1 sees it; Mech Student 2 has 0!
    assert.equal((await h.request('GET', '/api/bootstrap', { cookie: stuMech1.cookiePair })).json.assignments.length, 1);
    assert.equal((await h.request('GET', '/api/bootstrap', { cookie: stuMech2.cookiePair })).json.assignments.length, 0);

    // Mech Student 1 submits + comments
    const sub = await h.request('POST', '/api/submissions/submit', {
      cookie: stuMech1.cookiePair,
      body: { assignmentId: classLabId, hypothesis: 'Range maximized at 45 deg', sceneSnapshot: { mode: 'projectile' } },
    });
    assert.equal(sub.status, 200);
    await h.request('POST', `/api/submissions/${sub.json.submission.id}/comments`, {
      cookie: stuMech1.cookiePair,
      body: { text: 'Attached trial data.' },
    });

    // 3. Teacher deletes the assignment -> hard-deletes assignment, assignment_targets, submissions, and comments!
    const delAssn = await h.request('DELETE', `/api/assignments/${classLabId}`, {
      cookie: teacher.cookiePair,
    });
    assert.equal(delAssn.status, 200);
    assert.equal(h.db.prepare(`SELECT COUNT(*) AS cnt FROM assignments WHERE id = ?`).get(classLabId).cnt, 0);
    assert.equal(h.db.prepare(`SELECT COUNT(*) AS cnt FROM assignment_targets WHERE assignment_id = ?`).get(classLabId).cnt, 0);
    assert.equal(h.db.prepare(`SELECT COUNT(*) AS cnt FROM submissions WHERE assignment_id = ?`).get(classLabId).cnt, 0);
    assert.equal(h.db.prepare(`SELECT COUNT(*) AS cnt FROM submission_comments`).get().cnt, 0);
  } finally {
    await h.cleanup();
  }
});

test('8. Expiring high-entropy class join codes: generation, unambiguous alphabet, student redemption, and hard-delete retirement on expiry', async () => {
  const h = await startTestHarness();
  try {
    const teacher = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'Prof. Maxwell',
        email: 'maxwell@school.edu',
        password: 'Password123!',
        role: 'instructor',
        classId: 'cls_ap_em',
      },
    });
    const student = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'Faraday Student',
        email: 'faraday@school.edu',
        password: 'Password123!',
        role: 'student',
      },
    });
    assert.equal(student.json.user.classId, '');

    // Assign a class lab to cls_ap_em
    await h.request('POST', '/api/assignments', {
      cookie: teacher.cookiePair,
      body: { title: 'Gauss Surface Lab', course: 'em', classId: 'cls_ap_em', targetScope: 'class' },
    });
    // Unenrolled student sees 0 assignments
    assert.equal((await h.request('GET', '/api/bootstrap', { cookie: student.cookiePair })).json.assignments.length, 0);

    // Teacher generates a valid expiring join code for cls_ap_em
    const futureExpiry = new Date(Date.now() + 3600_000).toISOString();
    const codeRes = await h.request('POST', '/api/classes/cls_ap_em/invite-codes', {
      cookie: teacher.cookiePair,
      body: { expiresAt: futureExpiry },
    });
    assert.equal(codeRes.status, 201);
    const codeStr = codeRes.json.inviteCode.code;
    assert.match(codeStr, /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/);
    assert.equal(/[01IOL]/.test(codeStr), false);

    // Student redeems case-insensitively with spaces instead of hyphens!
    const messyInput = codeStr.toLowerCase().replace(/-/g, ' ');
    const joinRes = await h.request('POST', '/api/classes/join-by-code', {
      cookie: student.cookiePair,
      body: { code: messyInput },
    });
    assert.equal(joinRes.status, 200);
    assert.equal(joinRes.json.user.classId, 'cls_ap_em');

    // Student immediately receives the class's lab assignments!
    const bootAfterJoin = await h.request('GET', '/api/bootstrap', { cookie: student.cookiePair });
    assert.equal(bootAfterJoin.json.assignments.length, 1);
    assert.equal(bootAfterJoin.json.assignments[0].title, 'Gauss Surface Lab');

    // Generate another code and expire it in DB -> redemption immediately returns 410 AND hard-deletes the row!
    const code2Res = await h.request('POST', '/api/classes/cls_ap_em/invite-codes', {
      cookie: teacher.cookiePair,
      body: { expiresAt: futureExpiry },
    });
    const code2 = code2Res.json.inviteCode;
    const pastIso = new Date(Date.now() - 5000).toISOString();
    h.db.prepare(`UPDATE class_invite_codes SET expires_at = ? WHERE id = ?`).run(pastIso, code2.id);

    const expiredTry = await h.request('POST', '/api/classes/join-by-code', {
      cookie: student.cookiePair,
      body: { code: code2.code },
    });
    assert.equal(expiredTry.status, 410);
    assert.equal(expiredTry.json.code, 'INVITE_CODE_EXPIRED');
    assert.equal(
      h.db.prepare(`SELECT COUNT(*) AS cnt FROM class_invite_codes WHERE id = ?`).get(code2.id).cnt,
      0
    );

    // Teacher manually revokes the first code -> hard-deleted
    const revokeRes = await h.request('DELETE', `/api/classes/invite-codes/${codeRes.json.inviteCode.id}`, {
      cookie: teacher.cookiePair,
    });
    assert.equal(revokeRes.status, 200);
    assert.equal(h.db.prepare(`SELECT COUNT(*) AS cnt FROM class_invite_codes`).get().cnt, 0);
  } finally {
    await h.cleanup();
  }
});

test('9. True hard-deletion, class & user cascades, incremental auto_vacuum disk reclamation, and real-time Admin storage telemetry', async () => {
  const h = await startTestHarness();
  try {
    const superLogin = await h.request('POST', '/api/auth/login', {
      body: { identifier: 'yuljiangzy@gmail.com', password: 'TestOnly_SuperPassword_99!' },
    });
    const superCookie = superLogin.cookiePair;

    // Create a custom class, teacher, student, invite code, assignment, big scene, submission, and comment
    const clsRes = await h.request('POST', '/api/classes', {
      cookie: superCookie,
      body: { name: 'Period 9 Experimental Physics', course: 'mechanics' },
    });
    assert.equal(clsRes.status, 201);
    const customClassId = clsRes.json.createdClassId;

    const inst = await h.request('POST', '/api/auth/register', {
      body: { username: 'Temp Teacher', email: 'tt@school.edu', password: 'Password123!', role: 'instructor', classId: customClassId },
    });
    const stu = await h.request('POST', '/api/auth/register', {
      body: { username: 'Temp Student', email: 'ts@school.edu', password: 'Password123!', role: 'student', classId: customClassId },
    });

    await h.request('POST', `/api/classes/${customClassId}/invite-codes`, {
      cookie: inst.cookiePair,
      body: { expiresAt: new Date(Date.now() + 86400_000).toISOString() },
    });
    const lab = await h.request('POST', '/api/assignments', {
      cookie: inst.cookiePair,
      body: { title: 'Cascading Lab', course: 'mechanics', classId: customClassId, targetScope: 'class' },
    });
    await h.request('POST', '/api/submissions/submit', {
      cookie: stu.cookiePair,
      body: {
        assignmentId: lab.json.assignment.id,
        hypothesis: 'X'.repeat(50_000),
        sceneSnapshot: { mode: 'rolling65', workbenchState: { payload: 'Y'.repeat(120_000) } },
      },
    });
    const bigScene = await h.request('POST', '/api/scenes', {
      cookie: stu.cookiePair,
      body: {
        title: 'Large Scene Snapshot',
        snapshot: { mode: 'orbits66', workbenchState: { bigBlob: 'Z'.repeat(250_000) } },
      },
    });
    assert.equal(bigScene.status, 201);

    const overviewBefore = await h.request('GET', '/api/admin/overview', { cookie: superCookie });
    assert.equal(overviewBefore.status, 200);
    const metricsBefore = overviewBefore.json.storageMetrics;
    assert.equal(metricsBefore.autoVacuumMode, 'INCREMENTAL');
    assert.ok(metricsBefore.totalBytes > 250_000);
    assert.ok(overviewBefore.json.sessions.some(s => s.userId === stu.json.user.id));

    // Delete the custom class -> cascades invite codes, class-scoped assignments, submissions, comments, and nulls user class_id!
    const delClass = await h.request('DELETE', `/api/admin/classes/${customClassId}`, {
      cookie: superCookie,
    });
    assert.equal(delClass.status, 200);
    assert.equal(h.db.prepare(`SELECT COUNT(*) AS cnt FROM class_invite_codes WHERE class_id = ?`).get(customClassId).cnt, 0);
    assert.equal(h.db.prepare(`SELECT COUNT(*) AS cnt FROM assignments WHERE class_id = ?`).get(customClassId).cnt, 0);
    assert.equal(h.db.prepare(`SELECT COUNT(*) AS cnt FROM submissions`).get().cnt, 0);
    assert.equal(h.db.prepare(`SELECT class_id FROM users WHERE id = ?`).get(stu.json.user.id).class_id, null);

    // Delete student & teacher -> wipes big scene, sessions, auto-saves, and clears instructor_id!
    assert.equal((await h.request('DELETE', `/api/admin/users/${stu.json.user.id}`, { cookie: superCookie })).status, 200);
    assert.equal((await h.request('DELETE', `/api/admin/users/${inst.json.user.id}`, { cookie: superCookie })).status, 200);

    // Verify reclaimed disk space shrunk dramatically and zero orphaned rows remain!
    const overviewAfter = await h.request('GET', '/api/admin/overview', { cookie: superCookie });
    const metricsAfter = overviewAfter.json.storageMetrics;
    assert.equal(metricsAfter.counts.savedScenes, 0);
    assert.equal(metricsAfter.counts.submissions, 0);
    assert.equal(metricsAfter.counts.classInviteCodes, 0);
    assert.equal(metricsAfter.freelistPages, 0);
    assert.ok(
      metricsAfter.totalBytes < metricsBefore.totalBytes * 0.5,
      `Expected disk storage to shrink after hard deletes (${metricsAfter.totalBytes} vs ${metricsBefore.totalBytes})`
    );

    // Maintenance endpoint succeeds and confirms 0 freelist pages
    const reclaimRes = await h.request('POST', '/api/admin/maintenance/reclaim', { cookie: superCookie });
    assert.equal(reclaimRes.status, 200);
    assert.equal(reclaimRes.json.storageMetrics.freelistPages, 0);
  } finally {
    await h.cleanup();
  }
});
