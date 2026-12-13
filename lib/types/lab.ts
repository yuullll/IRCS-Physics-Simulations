import type { SourceCharge } from '@/lib/physics/coulomb';
import type { CircuitComponentData, CircuitWireData } from '@/lib/physics/mna-solver';
import type { FieldSandboxControls } from '@/components/simulation/FieldSandbox';
import type { CircuitWorkbenchControls } from '@/components/simulation/CircuitWorkbench';
import type { PhysicsSimulationMode } from '@/lib/catalog/physics-catalog';

export type AccountRole = 'student' | 'instructor' | 'admin' | 'super_admin';
export type UserRole = 'guest' | AccountRole;

export interface UserProfile {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: UserRole;
  avatar: string;
  classId: string;
  className: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ClassSection {
  id: string;
  name: string;
  course: 'mechanics' | 'em';
  instructorId: string | null;
  instructorName: string | null;
  studentCount: number;
  createdAt: string;
}

export interface ClassInviteCode {
  id: string;
  classId: string;
  className: string;
  course: 'mechanics' | 'em';
  code: string;
  createdById: string | null;
  createdByName: string;
  expiresAt: string;
  createdAt: string;
}

export interface ActiveSessionRecord {
  userId: string;
  userName: string;
  userEmail: string;
  userRole: UserRole;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
  expiresAt: string;
}

export interface StorageMetrics {
  dbBytes: number;
  walBytes: number;
  shmBytes: number;
  totalBytes: number;
  pageSize: number;
  pageCount: number;
  freelistPages: number;
  autoVacuumMode: string;
  counts: {
    users: number;
    sessions: number;
    pendingAdminRequests: number;
    classes: number;
    classInviteCodes: number;
    savedScenes: number;
    autoSaves: number;
    assignments: number;
    submissions: number;
    comments: number;
  };
}

export interface PendingAdminRequest {
  id: string;
  username: string;
  email: string;
  avatar: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt: string | null;
  reviewedByName: string | null;
}

export interface CameraState {
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

export interface FieldSceneData {
  charges: SourceCharge[];
  controlsState: FieldSandboxControls;
  tracerSettings: {
    qMicro: number;
    massMicro: number;
    vx: number;
    vz: number;
    damping?: number;
    simSpeed?: number;
    lockToPlane?: boolean;
  };
}

export interface CircuitSceneData {
  components: CircuitComponentData[];
  wires: CircuitWireData[];
  controlsState: CircuitWorkbenchControls;
}

export interface SceneSnapshot {
  id: string;
  version: string;
  timestamp: string;
  title: string;
  description?: string;
  mode: PhysicsSimulationMode;
  viewMode?: '3d' | '2d';
  workbenchState?: Record<string, unknown>;
  fieldData?: FieldSceneData;
  circuitData?: CircuitSceneData;
  camera?: CameraState;
}

export interface SavedExperiment {
  id: string;
  shareCode: string;
  userId: string;
  userName: string;
  userEmail?: string;
  userRole?: UserRole;
  title: string;
  description: string;
  mode?: string;
  createdAt: string;
  updatedAt: string;
  snapshot: SceneSnapshot;
}

export interface PublicSharedScene {
  shareCode: string;
  title: string;
  description: string;
  mode: PhysicsSimulationMode;
  createdAt: string;
  updatedAt: string;
  snapshot: SceneSnapshot;
}

export interface AutoSaveRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: UserRole;
  mode: PhysicsSimulationMode;
  updatedAt: string;
  snapshot: SceneSnapshot;
}

export interface LabDataRow {
  trial: number;
  distanceR: number; // in meters
  rSquared: number;
  measuredForce: number; // in N
  calculatedForce: number; // theoretical k*q1*q2 / r^2
  percentError: number; // in %
}

export interface CommentItem {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  text: string;
  timestamp: string;
}

export interface AssignmentTargetUser {
  id: string;
  name: string;
  email: string;
}

export interface LabAssignment {
  id: string;
  title: string;
  subtitle: string;
  topic: string;
  description?: string;
  course?: 'mechanics' | 'em';
  classId?: string | null;
  className?: string | null;
  targetScope?: 'class' | 'users';
  targetUserIds?: string[];
  targetUsers?: AssignmentTargetUser[];
  dueDate?: string;
  assignedBy?: string;
  assignedById?: string | null;
  createdAt?: string;
  updatedAt?: string;
  objectives: string[];
  fixedParameters?: {
    q1Micro?: number;
    q2Micro?: number;
    kConstant?: number;
    [key: string]: unknown;
  };
  rubric?: {
    hypothesisMax: number;
    dataAccuracyMax: number;
    analysisMax: number;
    explanationMax: number;
    totalMax: number;
  };
}

export interface LabSubmission {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentRole?: UserRole;
  classId: string;
  className: string;
  status: 'draft' | 'submitted' | 'graded';
  submittedAt?: string;
  updatedAt: string;
  hypothesis: string;
  dataTable: LabDataRow[];
  analysisExplanation: string;
  conclusion: string;
  sceneSnapshot: SceneSnapshot;
  grade?: number;
  feedback?: string;
  studentComments?: string;
  comments?: CommentItem[];
  gradedAt?: string;
  gradedBy?: string;
}

export interface AdminOverviewData {
  users: UserProfile[];
  sessions: ActiveSessionRecord[];
  pendingAdminRequests: PendingAdminRequest[];
  classes: ClassSection[];
  classInviteCodes: ClassInviteCode[];
  savedScenes: SavedExperiment[];
  autoSaves: AutoSaveRecord[];
  assignments: LabAssignment[];
  submissions: LabSubmission[];
  storageMetrics: StorageMetrics;
}

export function formatRoleLabel(role: UserRole): string {
  switch (role) {
    case 'super_admin':
      return 'Super Admin';
    case 'admin':
      return 'Admin';
    case 'instructor':
      return 'Teacher';
    case 'student':
      return 'Student';
    default:
      return 'Guest';
  }
}
