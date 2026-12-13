'use client';

import {
  AdminOverviewData,
  ClassSection,
  LabAssignment,
  LabSubmission,
  SavedExperiment,
  SceneSnapshot,
  UserProfile,
} from '@/lib/types/lab';

export const GUEST_USER_PROFILE: UserProfile = {
  id: 'guest',
  name: 'Guest',
  username: 'Guest',
  email: '',
  role: 'guest',
  avatar: '👤',
  classId: '',
  className: 'Guest Session (Read-Only)',
};

export const DEFAULT_LAB_ASSIGNMENT_EM: LabAssignment = {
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
  assignedBy: 'AP Physics C Curriculum',
  createdAt: '2026-10-01T08:00:00Z',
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
};

export const DEFAULT_LAB_ASSIGNMENT_MECH: LabAssignment = {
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
  assignedBy: 'AP Physics C Curriculum',
  createdAt: '2026-10-05T08:00:00Z',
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
};

export const DEFAULT_LAB_ASSIGNMENT = DEFAULT_LAB_ASSIGNMENT_EM;

// Legacy browser localStorage keys purged on startup so zero user/demo data persists in the browser
const LEGACY_LOCAL_STORAGE_KEYS = [
  'app_ap_physics_current_user_id',
  'app_ap_physics_registered_users',
  'app_ap_physics_saved_scenes',
  'app_ap_physics_auto_saves',
  'app_ap_physics_lab_submissions',
  'app_ap_physics_lab_assignments',
  'app_ap_physics_hidden_device_accounts',
];

const EMPTY_CLASSES: ClassSection[] = [];
const EMPTY_EXPERIMENTS: SavedExperiment[] = [];
const EMPTY_SUBMISSIONS: LabSubmission[] = [];
const EMPTY_USERS: UserProfile[] = [];
const FALLBACK_ASSIGNMENTS: LabAssignment[] = [
  DEFAULT_LAB_ASSIGNMENT_EM,
  DEFAULT_LAB_ASSIGNMENT_MECH,
];

export class ApiClientError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

class CloudLabService {
  private currentUser: UserProfile = GUEST_USER_PROFILE;
  private isLoggedIn = false;
  private initialized = false;
  private bootstrapPromise: Promise<void> | null = null;

  private classes: ClassSection[] = EMPTY_CLASSES;
  private assignments: LabAssignment[] = FALLBACK_ASSIGNMENTS;
  private savedScenes: SavedExperiment[] = EMPTY_EXPERIMENTS;
  private studentScenes: SavedExperiment[] = EMPTY_EXPERIMENTS;
  private autoSaves: Record<string, SceneSnapshot> = {};
  private mySubmissions: LabSubmission[] = EMPTY_SUBMISSIONS;
  private teacherRoster: UserProfile[] = EMPTY_USERS;
  private teacherSubmissions: LabSubmission[] = EMPTY_SUBMISSIONS;
  private pendingAdminRequestCount = 0;

  private listeners: Set<() => void> = new Set();

  constructor() {
    this.purgeLegacyLocalStorage();
  }

  private purgeLegacyLocalStorage(): void {
    if (typeof window === 'undefined') return;
    try {
      for (const key of LEGACY_LOCAL_STORAGE_KEYS) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage security exceptions in restricted webviews
    }
  }

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    if (typeof window !== 'undefined' && !this.initialized && !this.bootstrapPromise) {
      void this.refreshBootstrap();
    }
    return () => {
      this.listeners.delete(listener);
    };
  };

  private notify(): void {
    this.listeners.forEach(fn => fn());
  }

  private resetSessionToGuest(): void {
    this.currentUser = GUEST_USER_PROFILE;
    this.isLoggedIn = false;
    this.savedScenes = EMPTY_EXPERIMENTS;
    this.studentScenes = EMPTY_EXPERIMENTS;
    this.autoSaves = {};
    this.mySubmissions = EMPTY_SUBMISSIONS;
    this.teacherRoster = EMPTY_USERS;
    this.teacherSubmissions = EMPTY_SUBMISSIONS;
    this.pendingAdminRequestCount = 0;
  }

  private async apiRequest<T>(
    method: string,
    path: string,
    body?: Record<string, unknown>
  ): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // If an authenticated session was invalidated on another device, transition cleanly to Guest
      if (res.status === 401 && this.isLoggedIn && !path.startsWith('/api/auth/') && path !== '/api/account/password') {
        this.resetSessionToGuest();
        this.notify();
      }
      throw new ApiClientError(
        data?.error || `Request failed (${res.status})`,
        res.status,
        data?.code
      );
    }

    return data as T;
  }

  public async refreshBootstrap(): Promise<void> {
    if (typeof window === 'undefined') return;
    if (this.bootstrapPromise) return this.bootstrapPromise;

    this.purgeLegacyLocalStorage();
    this.bootstrapPromise = (async () => {
      try {
        const payload = await this.apiRequest<{
          authenticated: boolean;
          role: string;
          user: UserProfile | null;
          classes: ClassSection[];
          assignments: LabAssignment[];
          savedScenes: SavedExperiment[];
          studentScenes: SavedExperiment[];
          autoSaves: Record<string, SceneSnapshot>;
          mySubmissions: LabSubmission[];
          teacherRoster: UserProfile[];
          teacherSubmissions: LabSubmission[];
          pendingAdminRequestCount: number;
        }>('GET', '/api/bootstrap');

        this.classes = Array.isArray(payload.classes) ? payload.classes : EMPTY_CLASSES;
        this.assignments =
          Array.isArray(payload.assignments) && payload.assignments.length > 0
            ? payload.assignments
            : FALLBACK_ASSIGNMENTS;

        if (payload.authenticated && payload.user) {
          this.currentUser = payload.user;
          this.isLoggedIn = true;
          this.savedScenes = Array.isArray(payload.savedScenes)
            ? payload.savedScenes
            : EMPTY_EXPERIMENTS;
          this.studentScenes = Array.isArray(payload.studentScenes)
            ? payload.studentScenes
            : EMPTY_EXPERIMENTS;
          this.autoSaves = payload.autoSaves || {};
          this.mySubmissions = Array.isArray(payload.mySubmissions)
            ? payload.mySubmissions
            : EMPTY_SUBMISSIONS;
          this.teacherRoster = Array.isArray(payload.teacherRoster)
            ? payload.teacherRoster
            : EMPTY_USERS;
          this.teacherSubmissions = Array.isArray(payload.teacherSubmissions)
            ? payload.teacherSubmissions
            : EMPTY_SUBMISSIONS;
          this.pendingAdminRequestCount = Number(payload.pendingAdminRequestCount || 0);
        } else {
          this.resetSessionToGuest();
        }
      } catch {
        // Keep read-only Guest simulation mode working even if offline during local preview
        this.resetSessionToGuest();
      } finally {
        this.initialized = true;
        this.bootstrapPromise = null;
        this.notify();
      }
    })();

    return this.bootstrapPromise;
  }

  // =========================================================================
  // SYNCHRONOUS SNAPSHOT GETTERS FOR useSyncExternalStore
  // =========================================================================

  public getIsInitialized(): boolean {
    return this.initialized;
  }

  public getIsLoggedIn(): boolean {
    return this.isLoggedIn;
  }

  public getCurrentUser(): UserProfile {
    return this.currentUser;
  }

  public getClasses(): ClassSection[] {
    return this.classes;
  }

  public getPendingAdminRequestCount(): number {
    return this.pendingAdminRequestCount;
  }

  public getAllAssignments(): LabAssignment[] {
    return this.assignments;
  }

  public getAssignmentsForCourse(course?: 'mechanics' | 'em'): LabAssignment[] {
    if (!course) return this.assignments;
    return this.assignments.filter(a => !a.course || a.course === course);
  }

  public getAssignment(id?: string, course?: 'mechanics' | 'em'): LabAssignment {
    if (id) {
      const found = this.assignments.find(a => a.id === id);
      if (found) return found;
    }
    if (course) {
      const foundCourse = this.assignments.find(a => a.course === course);
      if (foundCourse) return foundCourse;
    }
    return this.assignments[0] || DEFAULT_LAB_ASSIGNMENT;
  }

  public getSubmissionForStudent(assignmentId: string): LabSubmission | null {
    return this.mySubmissions.find(s => s.assignmentId === assignmentId) || null;
  }

  public getAllSubmissionsForTeacher(): LabSubmission[] {
    return this.teacherSubmissions;
  }

  public getClassStudents(): UserProfile[] {
    return this.teacherRoster;
  }

  public getSavedExperiments(): SavedExperiment[] {
    return this.savedScenes;
  }

  public getInstructorVisibleScenes(): SavedExperiment[] {
    return [...this.savedScenes, ...this.studentScenes];
  }

  public getAutoSave(mode: SceneSnapshot['mode']): SceneSnapshot | null {
    return this.autoSaves[mode] || null;
  }

  // =========================================================================
  // AUTHENTICATION & SELF-ACCOUNT API ACTIONS
  // =========================================================================

  public async loginUser(
    identifier: string,
    password: string
  ): Promise<{ ok: true; user: UserProfile } | { ok: false; error: string; code?: string }> {
    try {
      const res = await this.apiRequest<{ status: string; user: UserProfile }>(
        'POST',
        '/api/auth/login',
        { identifier: identifier.trim(), password }
      );
      await this.refreshBootstrap();
      return { ok: true, user: res.user };
    } catch (err) {
      if (err instanceof ApiClientError) {
        return { ok: false, error: err.message, code: err.code };
      }
      return { ok: false, error: 'Unable to reach authentication server.' };
    }
  }

  public async registerUser(data: {
    username: string;
    email: string;
    password: string;
    role: 'student' | 'instructor' | 'admin';
    classId?: string;
    className?: string;
    course?: 'mechanics' | 'em';
    avatar?: string;
  }): Promise<
    | { status: 'authenticated'; user: UserProfile }
    | { status: 'pending_admin_approval'; message: string }
    | { status: 'error'; error: string }
  > {
    try {
      const res = await this.apiRequest<
        | { status: 'authenticated'; user: UserProfile }
        | { status: 'pending_admin_approval'; message: string }
      >('POST', '/api/auth/register', data);

      if (res.status === 'pending_admin_approval') {
        return res;
      }
      await this.refreshBootstrap();
      return res;
    } catch (err) {
      if (err instanceof ApiClientError) {
        return { status: 'error', error: err.message };
      }
      return { status: 'error', error: 'Unable to reach registration server.' };
    }
  }

  public async logoutUser(): Promise<void> {
    try {
      await this.apiRequest('POST', '/api/auth/logout', {});
    } finally {
      this.resetSessionToGuest();
      this.notify();
    }
  }

  public async updateMyProfile(data: {
    username?: string;
    avatar?: string;
    classId?: string;
    className?: string;
  }): Promise<UserProfile> {
    const res = await this.apiRequest<{ user: UserProfile }>('PATCH', '/api/account/profile', data);
    await this.refreshBootstrap();
    return res.user;
  }

  public async changeMyPassword(currentPassword: string, newPassword: string): Promise<void> {
    await this.apiRequest('POST', '/api/account/password', {
      currentPassword,
      newPassword,
    });
  }

  public async resetMyProgress(): Promise<void> {
    await this.apiRequest('POST', '/api/account/reset-progress', {});
    await this.refreshBootstrap();
  }

  public async deleteMyAccount(): Promise<void> {
    await this.apiRequest('DELETE', '/api/account');
    this.resetSessionToGuest();
    this.notify();
  }

  // =========================================================================
  // SAVED SCENES & AUTO-SAVES
  // =========================================================================

  public async saveExperiment(
    title: string,
    description: string,
    snapshot: SceneSnapshot
  ): Promise<SavedExperiment> {
    const res = await this.apiRequest<{ scene: SavedExperiment }>('POST', '/api/scenes', {
      title,
      description,
      mode: snapshot.mode,
      snapshot,
    });
    this.savedScenes = [res.scene, ...this.savedScenes];
    this.notify();
    return res.scene;
  }

  public async deleteSavedExperiment(id: string): Promise<void> {
    await this.apiRequest('DELETE', `/api/scenes/${encodeURIComponent(id)}`);
    this.savedScenes = this.savedScenes.filter(s => s.id !== id);
    this.notify();
  }

  public async saveAutoSave(
    mode: SceneSnapshot['mode'],
    snapshot: SceneSnapshot
  ): Promise<void> {
    if (!this.isLoggedIn || this.currentUser.role === 'guest') return;
    await this.apiRequest('PUT', `/api/autosaves/${encodeURIComponent(mode)}`, {
      snapshot,
    });
    this.autoSaves = { ...this.autoSaves, [mode]: snapshot };
    this.notify();
  }

  // =========================================================================
  // CLASSES, INSTRUCTOR ROSTER, ASSIGNMENTS & LAB SUBMISSIONS
  // =========================================================================

  public async createClass(name: string, course: 'mechanics' | 'em'): Promise<void> {
    await this.apiRequest('POST', '/api/classes', { name, course });
    await this.refreshBootstrap();
  }

  public async enrollStudentInClass(data: {
    name?: string;
    email: string;
    password?: string;
    classId?: string;
    className?: string;
  }): Promise<UserProfile> {
    const res = await this.apiRequest<{ student: UserProfile }>('POST', '/api/classes/enroll', {
      username: data.name,
      email: data.email,
      password: data.password,
      classId: data.classId,
      className: data.className,
    });
    await this.refreshBootstrap();
    return res.student;
  }

  public async updateStudentInfo(
    studentId: string,
    updates: { name?: string; email?: string; className?: string; classId?: string }
  ): Promise<UserProfile> {
    const res = await this.apiRequest<{ student: UserProfile }>(
      'PATCH',
      `/api/instructor/students/${encodeURIComponent(studentId)}`,
      updates
    );
    await this.refreshBootstrap();
    return res.student;
  }

  public async removeStudentFromClass(studentId: string): Promise<void> {
    await this.apiRequest('DELETE', `/api/instructor/students/${encodeURIComponent(studentId)}`);
    await this.refreshBootstrap();
  }

  public async createAssignment(data: Partial<LabAssignment>): Promise<LabAssignment> {
    const res = await this.apiRequest<{ assignment: LabAssignment }>('POST', '/api/assignments', {
      title: data.title,
      subtitle: data.subtitle,
      topic: data.topic,
      description: data.description,
      course: data.course,
      classId: data.classId,
      dueDate: data.dueDate,
      objectives: data.objectives,
      fixedParameters: data.fixedParameters,
      rubric: data.rubric,
    });
    await this.refreshBootstrap();
    return res.assignment;
  }

  public async updateAssignment(
    id: string,
    updates: Partial<LabAssignment>
  ): Promise<LabAssignment> {
    const res = await this.apiRequest<{ assignment: LabAssignment }>(
      'PATCH',
      `/api/assignments/${encodeURIComponent(id)}`,
      updates as Record<string, unknown>
    );
    await this.refreshBootstrap();
    return res.assignment;
  }

  public async deleteAssignment(id: string): Promise<void> {
    await this.apiRequest('DELETE', `/api/assignments/${encodeURIComponent(id)}`);
    await this.refreshBootstrap();
  }

  public async saveSubmissionDraft(
    submission: Partial<LabSubmission> & { assignmentId: string }
  ): Promise<LabSubmission> {
    const res = await this.apiRequest<{ submission: LabSubmission }>(
      'PUT',
      '/api/submissions/draft',
      {
        assignmentId: submission.assignmentId,
        hypothesis: submission.hypothesis,
        dataTable: submission.dataTable,
        analysisExplanation: submission.analysisExplanation,
        conclusion: submission.conclusion,
        sceneSnapshot: submission.sceneSnapshot,
      }
    );
    await this.refreshBootstrap();
    return res.submission;
  }

  public async submitLabReport(
    submission: Partial<LabSubmission> & { assignmentId: string }
  ): Promise<LabSubmission> {
    const res = await this.apiRequest<{ submission: LabSubmission }>(
      'POST',
      '/api/submissions/submit',
      {
        assignmentId: submission.assignmentId,
        hypothesis: submission.hypothesis,
        dataTable: submission.dataTable,
        analysisExplanation: submission.analysisExplanation,
        conclusion: submission.conclusion,
        sceneSnapshot: submission.sceneSnapshot,
      }
    );
    await this.refreshBootstrap();
    return res.submission;
  }

  public async gradeSubmission(
    submissionId: string,
    grade: number,
    feedback: string
  ): Promise<void> {
    await this.apiRequest(
      'POST',
      `/api/submissions/${encodeURIComponent(submissionId)}/grade`,
      { grade, feedback }
    );
    await this.refreshBootstrap();
  }

  public async resetStudentSubmission(submissionId: string): Promise<void> {
    await this.apiRequest(
      'POST',
      `/api/submissions/${encodeURIComponent(submissionId)}/reset`,
      {}
    );
    await this.refreshBootstrap();
  }

  public async addSubmissionComment(submissionId: string, text: string): Promise<void> {
    await this.apiRequest(
      'POST',
      `/api/submissions/${encodeURIComponent(submissionId)}/comments`,
      { text }
    );
    await this.refreshBootstrap();
  }

  // =========================================================================
  // ADMINISTRATOR & SUPER-ADMIN CONTROL PANEL API ACTIONS
  // =========================================================================

  public async fetchAdminOverview(): Promise<AdminOverviewData> {
    return this.apiRequest<AdminOverviewData>('GET', '/api/admin/overview');
  }

  public async approveAdminRequest(requestId: string): Promise<void> {
    await this.apiRequest(
      'POST',
      `/api/admin/requests/${encodeURIComponent(requestId)}/approve`,
      {}
    );
    await this.refreshBootstrap();
  }

  public async rejectAdminRequest(requestId: string): Promise<void> {
    await this.apiRequest(
      'POST',
      `/api/admin/requests/${encodeURIComponent(requestId)}/reject`,
      {}
    );
    await this.refreshBootstrap();
  }

  public async deleteAdminRequest(requestId: string): Promise<void> {
    await this.apiRequest('DELETE', `/api/admin/requests/${encodeURIComponent(requestId)}`);
    await this.refreshBootstrap();
  }

  public async adminUpdateUser(
    userId: string,
    updates: {
      username?: string;
      email?: string;
      role?: 'student' | 'instructor' | 'admin';
      classId?: string | null;
      className?: string;
      avatar?: string;
      newPassword?: string;
    }
  ): Promise<UserProfile> {
    const res = await this.apiRequest<{ user: UserProfile }>(
      'PATCH',
      `/api/admin/users/${encodeURIComponent(userId)}`,
      updates
    );
    await this.refreshBootstrap();
    return res.user;
  }

  public async adminDeleteUser(userId: string): Promise<void> {
    await this.apiRequest('DELETE', `/api/admin/users/${encodeURIComponent(userId)}`);
    await this.refreshBootstrap();
  }

  public async adminUpdateClass(
    classId: string,
    updates: { name?: string; course?: 'mechanics' | 'em'; instructorId?: string | null }
  ): Promise<void> {
    await this.apiRequest('PATCH', `/api/admin/classes/${encodeURIComponent(classId)}`, updates);
    await this.refreshBootstrap();
  }

  public async adminDeleteClass(classId: string): Promise<void> {
    await this.apiRequest('DELETE', `/api/admin/classes/${encodeURIComponent(classId)}`);
    await this.refreshBootstrap();
  }

  public async adminDeleteScene(sceneId: string): Promise<void> {
    await this.apiRequest('DELETE', `/api/admin/scenes/${encodeURIComponent(sceneId)}`);
    await this.refreshBootstrap();
  }

  public async adminDeleteAutoSave(autoSaveId: string): Promise<void> {
    await this.apiRequest('DELETE', `/api/admin/autosaves/${encodeURIComponent(autoSaveId)}`);
    await this.refreshBootstrap();
  }

  public async adminUpdateSubmission(
    subId: string,
    updates: {
      status?: 'draft' | 'submitted' | 'graded';
      grade?: number | null;
      feedback?: string;
      hypothesis?: string;
      analysisExplanation?: string;
      conclusion?: string;
    }
  ): Promise<void> {
    await this.apiRequest(
      'PATCH',
      `/api/admin/submissions/${encodeURIComponent(subId)}`,
      updates
    );
    await this.refreshBootstrap();
  }

  public async adminDeleteSubmission(subId: string): Promise<void> {
    await this.apiRequest('DELETE', `/api/admin/submissions/${encodeURIComponent(subId)}`);
    await this.refreshBootstrap();
  }

  public async adminDeleteComment(commentId: string): Promise<void> {
    await this.apiRequest('DELETE', `/api/admin/comments/${encodeURIComponent(commentId)}`);
    await this.refreshBootstrap();
  }

  // =========================================================================
  // PORTABLE CLIENT FILE EXPORT HELPERS (NO BROWSER STORAGE)
  // =========================================================================

  public exportSceneJSON(snapshot: SceneSnapshot): void {
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(snapshot, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `${snapshot.title.replace(/\s+/g, '_')}_${Date.now()}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }

  public exportSubmissionsCSV(submissions: LabSubmission[] = this.teacherSubmissions): void {
    const headers = [
      'Submission ID',
      'Student Name',
      'Student Email',
      'Class Period',
      'Status',
      'Submitted At',
      'Grade (Score)',
      'Graded By',
      'Hypothesis Summary',
      'Trials Count',
      'Teacher Feedback',
    ];

    const rows = submissions.map(s => [
      `"${s.id}"`,
      `"${s.studentName}"`,
      `"${s.studentEmail}"`,
      `"${s.className}"`,
      `"${s.status}"`,
      `"${s.submittedAt || '-'}"`,
      s.grade !== undefined ? s.grade : 'Ungraded',
      `"${s.gradedBy || '-'}"`,
      `"${(s.hypothesis || '').replace(/"/g, '""').substring(0, 100)}"`,
      s.dataTable?.length || 0,
      `"${(s.feedback || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `AP_Physics_C_Lab_Grades_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
}

export const labStorage = new CloudLabService();
