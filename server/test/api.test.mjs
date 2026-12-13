import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApiServer } from '../src/app.mjs';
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

  return { db, superAdmin, request, cleanup };
}

test('1. Guest restrictions: unauthenticated visitors default to guest and are blocked from writes & admin endpoints', async () => {
  const h = await startTestHarness();
  try {
    const boot = await h.request('GET', '/api/bootstrap');
    assert.equal(boot.status, 200);
    assert.equal(boot.json.authenticated, false);
    assert.equal(boot.json.role, 'guest');
    assert.equal(boot.json.user, null);
    assert.equal(boot.json.savedScenes.length, 0);
    // Zero demo users or demo submissions seeded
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
      body: { assignmentId: 'lab_coulomb_01', hypothesis: 'test' },
    });
    assert.equal(submitDraft.status, 401);

    const submitFinal = await h.request('POST', '/api/submissions/submit', {
      body: { assignmentId: 'lab_coulomb_01', hypothesis: 'test' },
    });
    assert.equal(submitFinal.status, 401);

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
    // Cannot register with Yul Jiang's username or email in any casing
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

    // Register Student 1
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

    // Duplicate username (case-insensitive)
    const dupUser = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'elena rostova',
        email: 'different@school.edu',
        password: 'StudentPassword123!',
        role: 'student',
      },
    });
    assert.equal(dupUser.status, 409);

    // Duplicate email (case-insensitive)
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

    // Device A can save a scene
    const saveA = await h.request('POST', '/api/scenes', {
      cookie: sessionDeviceA,
      body: {
        title: 'Dipole Scene',
        description: 'Cloud synced',
        snapshot: { id: 's1', version: '1.0', timestamp: '2026-12-13', title: 'Dipole Scene', mode: 'field' },
      },
    });
    assert.equal(saveA.status, 201);

    // Marcus logs in on Device B
    const loginB = await h.request('POST', '/api/auth/login', {
      body: { identifier: 'marcus@school.edu', password: 'InitialPassword123!' },
    });
    assert.equal(loginB.status, 200);
    const sessionDeviceB = loginB.cookiePair;
    assert.notEqual(sessionDeviceA, sessionDeviceB);

    // Device A's session is now IMMEDIATELY invalidated!
    const bootA = await h.request('GET', '/api/bootstrap', { cookie: sessionDeviceA });
    assert.equal(bootA.json.authenticated, false);
    assert.equal(bootA.json.role, 'guest');

    const writeA = await h.request('POST', '/api/scenes', {
      cookie: sessionDeviceA,
      body: { title: 'Blocked Old Session', snapshot: { mode: 'field' } },
    });
    assert.equal(writeA.status, 401);

    // Device B sees the cloud-saved scene seamlessly and can change password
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

    // Old password rejected; old pre-rotation cookie invalidated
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

test('4. Controlled Admin registration, Strict Admin Isolation, and Super-Admin (Yul Jiang) exclusive authority', async () => {
  const h = await startTestHarness();
  try {
    // Seed 1 student and 1 instructor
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

    // Student saves a scene and submits a lab report
    await h.request('POST', '/api/scenes', {
      cookie: studentCookie,
      body: { title: 'Nora Scene', snapshot: { mode: 'field' } },
    });
    const stuSub = await h.request('POST', '/api/submissions/submit', {
      cookie: studentCookie,
      body: {
        assignmentId: 'lab_coulomb_01',
        hypothesis: 'F proportional to 1/r^2',
        dataTable: [],
        analysisExplanation: 'Linear slope',
        conclusion: 'Verified',
        sceneSnapshot: { mode: 'field' },
      },
    });
    assert.equal(stuSub.status, 200);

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

    // Admin Candidate 1 & Candidate 2 request Administrator accounts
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
    assert.equal(adminReq1.cookiePair, null); // NO session issued!

    // Duplicate username/email blocked while request is pending
    const clashPending = await h.request('POST', '/api/auth/register', {
      body: {
        username: 'ADMIN ONE',
        email: 'other@school.edu',
        password: 'OtherPassword123!',
        role: 'student',
      },
    });
    assert.equal(clashPending.status, 409);

    // Attempting login before Yul Jiang approves returns 403 ADMIN_APPROVAL_PENDING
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

    // Super-admin saves his own private scene
    const superSceneRes = await h.request('POST', '/api/scenes', {
      cookie: superCookie,
      body: { title: 'Yul Private Scene', snapshot: { mode: 'circuit' } },
    });
    assert.equal(superSceneRes.status, 201);
    const superSceneId = superSceneRes.json.scene.id;

    // Super-admin approves Admin One and Admin Two, leaves Admin Three pending
    const approve1 = await h.request(
      'POST',
      `/api/admin/requests/${adminReq1.json.requestId}/approve`,
      { cookie: superCookie }
    );
    assert.equal(approve1.status, 200);
    const admin1Id = approve1.json.user.id;

    const approve2 = await h.request(
      'POST',
      `/api/admin/requests/${adminReq2.json.requestId}/approve`,
      { cookie: superCookie }
    );
    assert.equal(approve2.status, 200);
    const admin2Id = approve2.json.user.id;

    // Admin Two signs in and saves a private scene
    const admin2Login = await h.request('POST', '/api/auth/login', {
      body: { identifier: 'admin2@school.edu', password: 'AdminTwoPassword123!' },
    });
    assert.equal(admin2Login.status, 200);
    const admin2Scene = await h.request('POST', '/api/scenes', {
      cookie: admin2Login.cookiePair,
      body: { title: 'Admin Two Private Scene', snapshot: { mode: 'field' } },
    });
    const admin2SceneId = admin2Scene.json.scene.id;

    // Now Admin One signs in and we test STRICT ADMIN ISOLATION!
    const admin1Login = await h.request('POST', '/api/auth/login', {
      body: { identifier: 'admin1@school.edu', password: 'AdminOnePassword123!' },
    });
    assert.equal(admin1Login.status, 200);
    assert.equal(admin1Login.json.user.role, 'admin');
    const admin1Cookie = admin1Login.cookiePair;

    const admin1Overview = await h.request('GET', '/api/admin/overview', {
      cookie: admin1Cookie,
    });
    assert.equal(admin1Overview.status, 200);

    // Admin One MUST ONLY see non-administrators (Nora Student & Prof. Clara Wu) — NEVER Admin One, Admin Two, or Yul Jiang!
    const visibleUserIds = admin1Overview.json.users.map(u => u.id);
    const visibleRoles = admin1Overview.json.users.map(u => u.role);
    assert.ok(visibleUserIds.includes(studentId));
    assert.ok(visibleUserIds.includes(instructorId));
    assert.equal(visibleUserIds.includes(admin1Id), false);
    assert.equal(visibleUserIds.includes(admin2Id), false);
    assert.equal(visibleUserIds.includes(h.superAdmin.id), false);
    assert.equal(visibleRoles.some(r => r === 'admin' || r === 'super_admin'), false);

    // Admin One MUST NOT see pending admin requests
    assert.equal(admin1Overview.json.pendingAdminRequests.length, 0);
    const admin1ReqList = await h.request('GET', '/api/admin/requests', { cookie: admin1Cookie });
    assert.equal(admin1ReqList.status, 403);
    const admin1ApproveTry = await h.request(
      'POST',
      `/api/admin/requests/${adminReq3.json.requestId}/approve`,
      { cookie: admin1Cookie }
    );
    assert.equal(admin1ApproveTry.status, 403);

    // Admin One MUST NOT see Admin Two's scenes or Yul Jiang's scenes
    const visibleSceneIds = admin1Overview.json.savedScenes.map(s => s.id);
    assert.equal(visibleSceneIds.includes(superSceneId), false);
    assert.equal(visibleSceneIds.includes(admin2SceneId), false);

    // Admin One CANNOT inspect, edit, change password/role, or delete Admin Two OR Yul Jiang!
    for (const protectedId of [admin2Id, h.superAdmin.id]) {
      const getProtected = await h.request('GET', `/api/admin/users/${protectedId}`, {
        cookie: admin1Cookie,
      });
      assert.equal(getProtected.status, 403);

      const patchProtected = await h.request('PATCH', `/api/admin/users/${protectedId}`, {
        cookie: admin1Cookie,
        body: { role: 'student', newPassword: 'HackedPassword123!' },
      });
      assert.equal(patchProtected.status, 403);

      const delProtected = await h.request('DELETE', `/api/admin/users/${protectedId}`, {
        cookie: admin1Cookie,
      });
      assert.equal(delProtected.status, 403);
    }

    // Admin One CANNOT delete Admin Two's or Yul Jiang's saved scenes even by direct ID!
    assert.equal(
      (await h.request('DELETE', `/api/admin/scenes/${superSceneId}`, { cookie: admin1Cookie })).status,
      403
    );
    assert.equal(
      (await h.request('DELETE', `/api/scenes/${admin2SceneId}`, { cookie: admin1Cookie })).status,
      403
    );

    // Admin One CANNOT promote a student/instructor to admin or super_admin!
    const illegalPromote = await h.request('PATCH', `/api/admin/users/${instructorId}`, {
      cookie: admin1Cookie,
      body: { role: 'admin' },
    });
    assert.equal(illegalPromote.status, 403);

    // Admin One CAN legitimately manage non-admins (e.g. change student <-> instructor)
    const validRoleToggle = await h.request('PATCH', `/api/admin/users/${studentId}`, {
      cookie: admin1Cookie,
      body: { role: 'instructor' },
    });
    assert.equal(validRoleToggle.status, 200);
    assert.equal(validRoleToggle.json.user.role, 'instructor');

    // Revert Nora back to student
    await h.request('PATCH', `/api/admin/users/${studentId}`, {
      cookie: admin1Cookie,
      body: { role: 'student' },
    });

    // Meanwhile, Yul Jiang (super_admin) HAS FULL ACCESS to Admin One, Admin Two, instructors, students, and pending requests!
    const superOverview = await h.request('GET', '/api/admin/overview', { cookie: superCookie });
    assert.equal(superOverview.status, 200);
    const superManagedIds = superOverview.json.users.map(u => u.id);
    assert.ok(superManagedIds.includes(admin1Id));
    assert.ok(superManagedIds.includes(admin2Id));
    assert.ok(superManagedIds.includes(instructorId));
    assert.ok(superManagedIds.includes(studentId));
    // And Yul's own super_admin record is never exposed in the mutable users table
    assert.equal(superManagedIds.includes(h.superAdmin.id), false);

    // Yul Jiang rejects Admin Three -> Admin Three login gets ADMIN_REQUEST_REJECTED
    const reject3 = await h.request(
      'POST',
      `/api/admin/requests/${adminReq3.json.requestId}/reject`,
      { cookie: superCookie }
    );
    assert.equal(reject3.status, 200);

    const rejectedLogin = await h.request('POST', '/api/auth/login', {
      body: { identifier: 'admin3@school.edu', password: 'AdminThreePassword123!' },
    });
    assert.equal(rejectedLogin.status, 403);
    assert.equal(rejectedLogin.json.code, 'ADMIN_REQUEST_REJECTED');

    // Yul Jiang can demote Admin Two to student and delete Admin One!
    const demoteAdmin2 = await h.request('PATCH', `/api/admin/users/${admin2Id}`, {
      cookie: superCookie,
      body: { role: 'student' },
    });
    assert.equal(demoteAdmin2.status, 200);
    assert.equal(demoteAdmin2.json.user.role, 'student');

    const deleteAdmin1 = await h.request('DELETE', `/api/admin/users/${admin1Id}`, {
      cookie: superCookie,
    });
    assert.equal(deleteAdmin1.status, 200);

    // Deleted Admin One's session is immediately dead!
    const deadAdmin1 = await h.request('GET', '/api/admin/overview', { cookie: admin1Cookie });
    assert.equal(deadAdmin1.status, 401);

    // Protected Super-Admin account cannot be self-deleted or demoted via admin user routes
    const selfDeleteSuper = await h.request('DELETE', '/api/account', { cookie: superCookie });
    assert.equal(selfDeleteSuper.status, 403);
    const adminDeleteSuper = await h.request('DELETE', `/api/admin/users/${h.superAdmin.id}`, {
      cookie: superCookie,
    });
    assert.equal(adminDeleteSuper.status, 403);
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
