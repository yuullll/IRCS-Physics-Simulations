import type { SourceCharge } from '@/lib/physics/coulomb';
import type { CircuitComponentData, CircuitWireData } from '@/lib/physics/mna-solver';
import type { FieldSandboxControls } from '@/components/simulation/FieldSandbox';
import type { CircuitWorkbenchControls } from '@/components/simulation/CircuitWorkbench';

export type UserRole = 'student' | 'instructor';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  classId: string;
  className: string;
  password?: string;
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
  mode: 'field' | 'circuit' | 'projectile' | 'coulomb' | 'vectors' | 'kinematics12' | 'relative14' | 'motion15' | 'systems21' | 'forces22' | 'newton23' | 'newton24' | 'newton25' | 'gravity26' | 'friction27' | 'springs28' | 'resistive29' | 'circular210' | 'kinetic31' | 'work32' | 'potential33' | 'conservation34' | 'power35' | 'momentum41' | 'impulse42' | 'conservation43' | 'collisions44' | 'rotkin51' | 'linrot52' | 'torque53' | 'inertia54' | 'roteq55' | 'rotdyn56' | 'rotke61' | 'torquework62' | 'angmom63' | 'angcons64' | 'rolling65' | 'orbits66' | 'shm71' | 'shm72' | 'shm73' | 'shm74' | 'shm75' | 'charging82' | 'distributions84' | 'flux85' | 'gauss86' | 'potential91' | 'potential92' | 'energy93' | 'conductors101' | 'redistribution102' | 'capacitors103' | 'dielectrics104' | 'current111' | 'circuits112' | 'resistance113' | 'power114' | 'compound115' | 'loop116' | 'junction117' | 'rc118' | 'mag121' | 'mag122' | 'mag123' | 'mag124' | 'flux131' | 'induct132' | 'force133' | 'induct134' | 'lr135' | 'lc136';
  fieldData?: FieldSceneData;
  circuitData?: CircuitSceneData;
  camera?: CameraState;
}

export interface SavedExperiment {
  id: string;
  userId: string;
  userName: string;
  title: string;
  description: string;
  createdAt: string;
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

export interface LabAssignment {
  id: string;
  title: string;
  subtitle: string;
  topic: string;
  description?: string;
  course?: 'mechanics' | 'em';
  dueDate?: string;
  assignedBy?: string;
  createdAt?: string;
  objectives: string[];
  fixedParameters?: {
    q1Micro?: number;
    q2Micro?: number;
    kConstant?: number;
    [key: string]: any;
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
