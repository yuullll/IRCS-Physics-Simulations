'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Zap,
  Cpu,
  BookOpen,
  Play,
  CheckCircle2,
  Eye,
  FolderOpen,
  ClipboardList,
  GraduationCap,
  ArrowLeft,
  ArrowRight,
  Target,
  Scissors,
  Cable,
  MousePointer,
  Grid,
  Trash2,
  RotateCw,
  Layers,
  Users,
  Compass,
  Sliders,
  User,
  Activity,
  Gauge,
  Shield,
  BookmarkPlus,
  Share2,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import type { FieldSandboxControls } from '@/components/simulation/FieldSandbox';
import type {
  CircuitWorkbenchControls,
  CircuitWorkbenchTelemetry,
  CircuitMeterReading,
} from '@/components/simulation/CircuitWorkbench';
import type { DataPoint } from '@/components/ui/Oscilloscope';
const Oscilloscope = dynamic(
  () => import('@/components/ui/Oscilloscope').then(m => m.Oscilloscope),
  { ssr: false }
);

const WorkbenchLoadingFallback = () => (
  <div className="w-full h-screen flex items-center justify-center bg-[#040d0a] text-emerald-300 font-mono text-xs tracking-wide">
    Initializing 3D Physics Workbench…
  </div>
);

const FieldSandbox = dynamic(
  () => import('@/components/simulation/FieldSandbox').then(m => m.FieldSandbox),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const CircuitWorkbench = dynamic(
  () => import('@/components/simulation/CircuitWorkbench').then(m => m.CircuitWorkbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const ProjectileSandbox = dynamic(
  () => import('@/components/simulation/ProjectileSandbox').then(m => m.ProjectileSandbox),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const CoulombForceWorkbench = dynamic(
  () => import('@/components/simulation/CoulombForceWorkbench').then(m => m.CoulombForceWorkbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const ScalarsVectorsWorkbench = dynamic(
  () => import('@/components/simulation/ScalarsVectorsWorkbench').then(m => m.ScalarsVectorsWorkbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Kinematics12Workbench = dynamic(
  () => import('@/components/simulation/Kinematics12Workbench').then(m => m.Kinematics12Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const RelativeMotion14Workbench = dynamic(
  () => import('@/components/simulation/RelativeMotion14Workbench').then(m => m.RelativeMotion14Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Motion15Workbench = dynamic(
  () => import('@/components/simulation/Motion15Workbench').then(m => m.Motion15Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const SystemsCom21Workbench = dynamic(
  () => import('@/components/simulation/SystemsCom21Workbench').then(m => m.SystemsCom21Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const ForcesFbd22Workbench = dynamic(
  () => import('@/components/simulation/ForcesFbd22Workbench').then(m => m.ForcesFbd22Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const NewtonThirdLaw23Workbench = dynamic(
  () => import('@/components/simulation/NewtonThirdLaw23Workbench').then(m => m.NewtonThirdLaw23Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const NewtonFirstLaw24Workbench = dynamic(
  () => import('@/components/simulation/NewtonFirstLaw24Workbench').then(m => m.NewtonFirstLaw24Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const NewtonSecondLaw25Workbench = dynamic(
  () => import('@/components/simulation/NewtonSecondLaw25Workbench').then(m => m.NewtonSecondLaw25Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Gravity26Workbench = dynamic(
  () => import('@/components/simulation/Gravity26Workbench').then(m => m.Gravity26Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Friction27Workbench = dynamic(
  () => import('@/components/simulation/Friction27Workbench').then(m => m.Friction27Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Springs28Workbench = dynamic(
  () => import('@/components/simulation/Springs28Workbench').then(m => m.Springs28Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Resistive29Workbench = dynamic(
  () => import('@/components/simulation/Resistive29Workbench').then(m => m.Resistive29Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Circular210Workbench = dynamic(
  () => import('@/components/simulation/Circular210Workbench').then(m => m.Circular210Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const KineticEnergy31Workbench = dynamic(
  () => import('@/components/simulation/KineticEnergy31Workbench').then(m => m.KineticEnergy31Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Work32Workbench = dynamic(
  () => import('@/components/simulation/Work32Workbench').then(m => m.Work32Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Potential33Workbench = dynamic(
  () => import('@/components/simulation/Potential33Workbench').then(m => m.Potential33Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Conservation34Workbench = dynamic(
  () => import('@/components/simulation/Conservation34Workbench').then(m => m.Conservation34Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Power35Workbench = dynamic(
  () => import('@/components/simulation/Power35Workbench').then(m => m.Power35Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Momentum41Workbench = dynamic(
  () => import('@/components/simulation/Momentum41Workbench').then(m => m.Momentum41Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Impulse42Workbench = dynamic(
  () => import('@/components/simulation/Impulse42Workbench').then(m => m.Impulse42Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Conservation43Workbench = dynamic(
  () => import('@/components/simulation/Conservation43Workbench').then(m => m.Conservation43Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Collisions44Workbench = dynamic(
  () => import('@/components/simulation/Collisions44Workbench').then(m => m.Collisions44Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const RotKin51Workbench = dynamic(
  () => import('@/components/simulation/RotKin51Workbench').then(m => m.RotKin51Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const LinRot52Workbench = dynamic(
  () => import('@/components/simulation/LinRot52Workbench').then(m => m.LinRot52Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Torque53Workbench = dynamic(
  () => import('@/components/simulation/Torque53Workbench').then(m => m.Torque53Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Inertia54Workbench = dynamic(
  () => import('@/components/simulation/Inertia54Workbench').then(m => m.Inertia54Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const RotEq55Workbench = dynamic(
  () => import('@/components/simulation/RotEq55Workbench').then(m => m.RotEq55Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const RotDyn56Workbench = dynamic(
  () => import('@/components/simulation/RotDyn56Workbench').then(m => m.RotDyn56Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const RotKe61Workbench = dynamic(
  () => import('@/components/simulation/RotKe61Workbench').then(m => m.RotKe61Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const TorqueWork62Workbench = dynamic(
  () => import('@/components/simulation/TorqueWork62Workbench').then(m => m.TorqueWork62Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const AngMom63Workbench = dynamic(
  () => import('@/components/simulation/AngMom63Workbench').then(m => m.AngMom63Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const AngCons64Workbench = dynamic(
  () => import('@/components/simulation/AngCons64Workbench').then(m => m.AngCons64Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Rolling65Workbench = dynamic(
  () => import('@/components/simulation/Rolling65Workbench').then(m => m.Rolling65Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Orbits66Workbench = dynamic(
  () => import('@/components/simulation/Orbits66Workbench').then(m => m.Orbits66Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Shm71Workbench = dynamic(
  () => import('@/components/simulation/Shm71Workbench').then(m => m.Shm71Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Shm72Workbench = dynamic(
  () => import('@/components/simulation/Shm72Workbench'),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Shm73Workbench = dynamic(
  () => import('@/components/simulation/Shm73Workbench'),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Shm74Workbench = dynamic(
  () => import('@/components/simulation/Shm74Workbench').then(m => m.Shm74Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Shm75Workbench = dynamic(
  () => import('@/components/simulation/Shm75Workbench').then(m => m.Shm75Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const ChargeConservation82Workbench = dynamic(
  () => import('@/components/simulation/ChargeConservation82Workbench').then(m => m.ChargeConservation82Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const ChargeDistributions84Workbench = dynamic(
  () => import('@/components/simulation/ChargeDistributions84Workbench').then(m => m.ChargeDistributions84Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const ElectricFlux85Workbench = dynamic(
  () => import('@/components/simulation/ElectricFlux85Workbench').then(m => m.ElectricFlux85Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const ElectricGauss86Workbench = dynamic(
  () => import('@/components/simulation/ElectricGauss86Workbench').then(m => m.ElectricGauss86Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Potential91Workbench = dynamic(
  () => import('@/components/simulation/Potential91Workbench').then(m => m.Potential91Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Potential92Workbench = dynamic(
  () => import('@/components/simulation/Potential92Workbench').then(m => m.Potential92Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Energy93Workbench = dynamic(
  () => import('@/components/simulation/Energy93Workbench').then(m => m.Energy93Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Conductors101Workbench = dynamic(
  () => import('@/components/simulation/Conductors101Workbench').then(m => m.Conductors101Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Redistribution102Workbench = dynamic(
  () => import('@/components/simulation/Redistribution102Workbench').then(m => m.Redistribution102Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Capacitors103Workbench = dynamic(
  () => import('@/components/simulation/Capacitors103Workbench').then(m => m.Capacitors103Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Dielectrics104Workbench = dynamic(
  () => import('@/components/simulation/Dielectrics104Workbench').then(m => m.Dielectrics104Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Current111Workbench = dynamic(
  () => import('@/components/simulation/Current111Workbench').then(m => m.Current111Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Circuits112Workbench = dynamic(
  () => import('@/components/simulation/Circuits112Workbench').then(m => m.Circuits112Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Resistance113Workbench = dynamic(
  () => import('@/components/simulation/Resistance113Workbench').then(m => m.Resistance113Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Power114Workbench = dynamic(
  () => import('@/components/simulation/Power114Workbench').then(m => m.Power114Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Compound115Workbench = dynamic(
  () => import('@/components/simulation/Compound115Workbench').then(m => m.Compound115Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Loop116Workbench = dynamic(
  () => import('@/components/simulation/Loop116Workbench'),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Junction117Workbench = dynamic(
  () => import('@/components/simulation/Junction117Workbench'),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Rc118Workbench = dynamic(
  () => import('@/components/simulation/Rc118Workbench'),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Mag121Workbench = dynamic(
  () => import('@/components/simulation/Mag121Workbench'),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Mag122Workbench = dynamic(
  () => import('@/components/simulation/Mag122Workbench').then(m => m.Mag122Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Mag123Workbench = dynamic(
  () => import('@/components/simulation/Mag123Workbench').then(m => m.Mag123Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Mag124Workbench = dynamic(
  () => import('@/components/simulation/Mag124Workbench').then(m => m.Mag124Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Flux131Workbench = dynamic(
  () => import('@/components/simulation/Flux131Workbench').then(m => m.Flux131Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Induct132Workbench = dynamic(
  () => import('@/components/simulation/Induct132Workbench').then(m => m.Induct132Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Force133Workbench = dynamic(
  () => import('@/components/simulation/Force133Workbench').then(m => m.Force133Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Induct134Workbench = dynamic(
  () => import('@/components/simulation/Induct134Workbench').then(m => m.Induct134Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Lr135Workbench = dynamic(
  () => import('@/components/simulation/Lr135Workbench').then(m => m.Lr135Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const Lc136Workbench = dynamic(
  () => import('@/components/simulation/Lc136Workbench').then(m => m.Lc136Workbench),
  { ssr: false, loading: WorkbenchLoadingFallback }
);
const CalculusTheoryModal = dynamic(
  () => import('@/components/ui/CalculusTheoryModal').then(m => m.CalculusTheoryModal),
  { ssr: false }
);
import { UserRoleBar } from '@/components/auth/UserRoleBar';
const AuthModal = dynamic(
  () => import('@/components/auth/AuthModal').then(m => m.AuthModal),
  { ssr: false }
);
const StudentAccountModal = dynamic(
  () => import('@/components/auth/StudentAccountModal').then(m => m.StudentAccountModal),
  { ssr: false }
);
const SavedScenesDrawer = dynamic(
  () => import('@/components/lab/SavedScenesDrawer').then(m => m.SavedScenesDrawer),
  { ssr: false }
);
const GuidedLabModal = dynamic(
  () => import('@/components/lab/GuidedLabModal').then(m => m.GuidedLabModal),
  { ssr: false }
);
const InstructorDashboardModal = dynamic(
  () => import('@/components/lab/InstructorDashboardModal').then(m => m.InstructorDashboardModal),
  { ssr: false }
);
const AdminControlPanelModal = dynamic(
  () => import('@/components/admin/AdminControlPanelModal').then(m => m.AdminControlPanelModal),
  { ssr: false }
);
import {
  ModelCatalogPortal,
  PhysicsModelSlot,
  PhysicsCourseId,
  PhysicsSimulationMode,
  PhysicsUnitModule,
} from '@/components/catalog/ModelCatalogPortal';
import {
  type PhysicsRouteDescriptor,
  getCourseForSimulationMode,
  getCoursePath,
  getFaviconSetForCourse,
  getMetadataForRoute,
  getPathForRoute,
  getSimulationPathByMode,
  getSimulationRouteByMode,
  getUnitPath,
  getUnitRouteById,
  normalizePathname,
  resolveRouteFromPathname,
} from '@/lib/routes';
import { UnitModelSelectionView } from '@/components/catalog/UnitModelSelectionView';
import { getUnitThemePalette } from '@/lib/ui/unit-selection-data';
import { SourceCharge, COULOMB_K } from '@/lib/physics/coulomb';
import { CircuitComponentData } from '@/lib/physics/mna-solver';
import { labStorage, GUEST_USER_PROFILE } from '@/lib/services/labStorage';
import {
  captureRegisteredSceneState,
  consumeFullNavigationRestore,
  queueFullNavigationRestore,
  queueOrApplySceneRestore,
} from '@/lib/services/sceneBridge';
import { getSimulationBadgeInfo } from '@/lib/catalog/simulation-meta';
import {
  ClassInviteCode,
  ClassSection,
  PublicSharedScene,
  UserProfile,
  SceneSnapshot,
  LabSubmission,
  LabAssignment,
  formatRoleLabel,
} from '@/lib/types/lab';

type LayerRoute =
  | { layer: 'catalog'; course?: PhysicsCourseId }
  | { layer: 'unit'; unit: PhysicsUnitModule }
  | {
      layer: 'workspace';
      mode: PhysicsSimulationMode;
      modelTitle: string;
      unit?: PhysicsUnitModule;
    }
  | { layer: 'slot-detail'; slot: PhysicsModelSlot };

const STATIC_EMPTY_CLASSES: ClassSection[] = [];
const STATIC_EMPTY_INVITE_CODES: ClassInviteCode[] = [];

interface NavHistorySnapshot {
  canGoBack: boolean;
  canGoForward: boolean;
}

const STATIC_NAV_SNAPSHOT: NavHistorySnapshot = {
  canGoBack: false,
  canGoForward: false,
};

const appNavStore = {
  stack: [] as string[],
  index: -1,
  pendingNav: null as 'back' | 'forward' | null,
  lastWasPop: false,
  popListenerAttached: false,
  snapshot: STATIC_NAV_SNAPSHOT,
  listeners: new Set<() => void>(),
};

function emitNavSnapshot() {
  const nextBack = appNavStore.index > 0;
  const nextForward = appNavStore.index >= 0 && appNavStore.index < appNavStore.stack.length - 1;
  if (
    appNavStore.snapshot.canGoBack !== nextBack ||
    appNavStore.snapshot.canGoForward !== nextForward
  ) {
    appNavStore.snapshot = { canGoBack: nextBack, canGoForward: nextForward };
    appNavStore.listeners.forEach(listener => listener());
  }
}

function subscribeNavHistory(listener: () => void): () => void {
  if (typeof window !== 'undefined' && !appNavStore.popListenerAttached) {
    window.addEventListener('popstate', () => {
      appNavStore.lastWasPop = true;
    });
    appNavStore.popListenerAttached = true;
  }
  appNavStore.listeners.add(listener);
  return () => {
    appNavStore.listeners.delete(listener);
  };
}

function getNavHistorySnapshot(): NavHistorySnapshot {
  return appNavStore.snapshot;
}

function syncNavHistoryPath(path: string) {
  const normalized = normalizePathname(path);

  if (appNavStore.stack.length === 0) {
    appNavStore.stack = [normalized];
    appNavStore.index = 0;
    appNavStore.pendingNav = null;
    appNavStore.lastWasPop = false;
    emitNavSnapshot();
    return;
  }

  if (appNavStore.stack[appNavStore.index] === normalized) {
    appNavStore.pendingNav = null;
    appNavStore.lastWasPop = false;
    emitNavSnapshot();
    return;
  }

  const pending = appNavStore.pendingNav;
  const wasPop = appNavStore.lastWasPop;
  appNavStore.pendingNav = null;
  appNavStore.lastWasPop = false;

  if (pending === 'back' && appNavStore.index > 0 && appNavStore.stack[appNavStore.index - 1] === normalized) {
    appNavStore.index -= 1;
  } else if (
    pending === 'forward' &&
    appNavStore.index < appNavStore.stack.length - 1 &&
    appNavStore.stack[appNavStore.index + 1] === normalized
  ) {
    appNavStore.index += 1;
  } else if (wasPop) {
    if (appNavStore.index > 0 && appNavStore.stack[appNavStore.index - 1] === normalized) {
      appNavStore.index -= 1;
    } else if (
      appNavStore.index < appNavStore.stack.length - 1 &&
      appNavStore.stack[appNavStore.index + 1] === normalized
    ) {
      appNavStore.index += 1;
    } else {
      const existingIdx = appNavStore.stack.lastIndexOf(normalized);
      if (existingIdx !== -1) {
        appNavStore.index = existingIdx;
      } else {
        appNavStore.stack = [...appNavStore.stack.slice(0, appNavStore.index + 1), normalized];
        appNavStore.index = appNavStore.stack.length - 1;
      }
    }
  } else {
    appNavStore.stack = [...appNavStore.stack.slice(0, appNavStore.index + 1), normalized];
    appNavStore.index = appNavStore.stack.length - 1;
  }

  emitNavSnapshot();
}

function syncDocumentFavicons(course: PhysicsCourseId) {
  if (typeof document === 'undefined' || !document.head) return;
  const icons = getFaviconSetForCourse(course);

  // Update any SSR/Next.js-managed icon link hrefs in-place (never removing React-owned nodes).
  const existingLinks = document.head.querySelectorAll<HTMLLinkElement>(
    'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]'
  );
  existingLinks.forEach(link => {
    if (link.hasAttribute('data-dynamic-course-favicon')) return;
    const rel = link.rel.toLowerCase();
    const type = (link.type || '').toLowerCase();
    const targetHref =
      rel === 'apple-touch-icon'
        ? icons.appleTouch
        : type === 'image/svg+xml' || link.getAttribute('href')?.endsWith('.svg')
        ? icons.svg
        : icons.png32;

    if (link.getAttribute('href') !== targetHref) {
      link.setAttribute('href', targetHref);
    }
  });

  // Replace our own self-managed dynamic icon link so browsers repaint the tab favicon immediately
  // during client-side course switches without waiting for a full page reload.
  const prevDynamic = document.head.querySelectorAll<HTMLLinkElement>(
    'link[data-dynamic-course-favicon="true"]'
  );
  prevDynamic.forEach(node => node.remove());

  const svgLink = document.createElement('link');
  svgLink.rel = 'icon';
  svgLink.type = 'image/svg+xml';
  svgLink.href = icons.svg;
  svgLink.setAttribute('data-dynamic-course-favicon', 'true');
  document.head.appendChild(svgLink);
}

export interface SimulationCockpitProps {
  initialRoute?: PhysicsRouteDescriptor;
  sharedScene?: PublicSharedScene | null;
}

export default function SimulationCockpit({
  initialRoute = { kind: 'home' },
  sharedScene = null,
}: SimulationCockpitProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [slotDetailState, setSlotDetailState] = useState<{
    path: string;
    slot: PhysicsModelSlot;
  } | null>(null);

  const currentDescriptor: PhysicsRouteDescriptor = useMemo(() => {
    if (sharedScene) return initialRoute;
    return resolveRouteFromPathname(pathname) ?? initialRoute;
  }, [pathname, initialRoute, sharedScene]);

  const canonicalPath = getPathForRoute(currentDescriptor);
  const slotDetailOverride =
    slotDetailState && slotDetailState.path === canonicalPath ? slotDetailState.slot : null;

  const currentRoute: LayerRoute = useMemo(() => {
    if (slotDetailOverride) {
      return { layer: 'slot-detail', slot: slotDetailOverride };
    }
    switch (currentDescriptor.kind) {
      case 'home':
        return { layer: 'catalog', course: 'mechanics' };
      case 'course':
        return { layer: 'catalog', course: currentDescriptor.course };
      case 'unit': {
        const unitEntry = getUnitRouteById(currentDescriptor.unitId);
        return unitEntry
          ? { layer: 'unit', unit: unitEntry.unit }
          : { layer: 'catalog', course: 'mechanics' };
      }
      case 'simulation': {
        const simEntry = getSimulationRouteByMode(currentDescriptor.mode);
        return simEntry
          ? {
              layer: 'workspace',
              mode: simEntry.mode,
              modelTitle: simEntry.slot.title,
              unit: simEntry.unit,
            }
          : { layer: 'catalog', course: 'mechanics' };
      }
    }
  }, [currentDescriptor, slotDetailOverride]);

  const activeMode: PhysicsSimulationMode =
    currentRoute.layer === 'workspace' ? currentRoute.mode : 'projectile';
  const [projectileViewMode, setProjectileViewMode] = useState<'3d' | '2d'>('3d');
  const [vectorsViewMode, setVectorsViewMode] = useState<'3d' | '2d'>('3d');
  const [kinematics12ViewMode, setKinematics12ViewMode] = useState<'3d' | '2d'>('3d');
  const [relative14ViewMode, setRelative14ViewMode] = useState<'3d' | '2d'>('3d');
  const [motion15ViewMode, setMotion15ViewMode] = useState<'3d' | '2d'>('3d');
  const [systems21ViewMode, setSystems21ViewMode] = useState<'3d' | '2d'>('3d');
  const [forces22ViewMode, setForces22ViewMode] = useState<'3d' | '2d'>('3d');
  const [newton23ViewMode, setNewton23ViewMode] = useState<'3d' | '2d'>('3d');
  const [newton24ViewMode, setNewton24ViewMode] = useState<'3d' | '2d'>('3d');
  const [newton25ViewMode, setNewton25ViewMode] = useState<'3d' | '2d'>('3d');
  const [gravity26ViewMode, setGravity26ViewMode] = useState<'3d' | '2d'>('3d');
  const [friction27ViewMode, setFriction27ViewMode] = useState<'3d' | '2d'>('3d');
  const [springs28ViewMode, setSprings28ViewMode] = useState<'3d' | '2d'>('3d');
  const [resistive29ViewMode, setResistive29ViewMode] = useState<'3d' | '2d'>('3d');
  const [circular210ViewMode, setCircular210ViewMode] = useState<'3d' | '2d'>('3d');
  const [kinetic31ViewMode, setKinetic31ViewMode] = useState<'3d' | '2d'>('3d');
  const [work32ViewMode, setWork32ViewMode] = useState<'3d' | '2d'>('3d');
  const [potential33ViewMode, setPotential33ViewMode] = useState<'3d' | '2d'>('3d');
  const [conservation34ViewMode, setConservation34ViewMode] = useState<'3d' | '2d'>('3d');
  const [power35ViewMode, setPower35ViewMode] = useState<'3d' | '2d'>('3d');
  const [momentum41ViewMode, setMomentum41ViewMode] = useState<'3d' | '2d'>('3d');
  const [impulse42ViewMode, setImpulse42ViewMode] = useState<'3d' | '2d'>('3d');
  const [conservation43ViewMode, setConservation43ViewMode] = useState<'3d' | '2d'>('3d');
  const [collisions44ViewMode, setCollisions44ViewMode] = useState<'3d' | '2d'>('3d');
  const [rotkin51ViewMode, setRotkin51ViewMode] = useState<'3d' | '2d'>('3d');
  const [linrot52ViewMode, setLinrot52ViewMode] = useState<'3d' | '2d'>('3d');
  const [torque53ViewMode, setTorque53ViewMode] = useState<'3d' | '2d'>('3d');
  const [inertia54ViewMode, setInertia54ViewMode] = useState<'3d' | '2d'>('3d');
  const [roteq55ViewMode, setRoteq55ViewMode] = useState<'3d' | '2d'>('3d');
  const [rotdyn56ViewMode, setRotdyn56ViewMode] = useState<'3d' | '2d'>('3d');
  const [rotke61ViewMode, setRotke61ViewMode] = useState<'3d' | '2d'>('3d');
  const [torquework62ViewMode, setTorquework62ViewMode] = useState<'3d' | '2d'>('3d');
  const [angmom63ViewMode, setAngmom63ViewMode] = useState<'3d' | '2d'>('3d');
  const [angcons64ViewMode, setAngcons64ViewMode] = useState<'3d' | '2d'>('3d');
  const [rolling65ViewMode, setRolling65ViewMode] = useState<'3d' | '2d'>('3d');
  const [orbits66ViewMode, setOrbits66ViewMode] = useState<'3d' | '2d'>('3d');
  const [shm71ViewMode, setShm71ViewMode] = useState<'3d' | '2d'>('3d');
  const [shm72ViewMode, setShm72ViewMode] = useState<'3d' | '2d'>('3d');
  const [shm73ViewMode, setShm73ViewMode] = useState<'3d' | '2d'>('3d');
  const [shm74ViewMode, setShm74ViewMode] = useState<'3d' | '2d'>('3d');
  const [shm75ViewMode, setShm75ViewMode] = useState<'3d' | '2d'>('3d');
  const [charging82ViewMode, setCharging82ViewMode] = useState<'3d' | '2d'>('3d');
  const [distributions84ViewMode, setDistributions84ViewMode] = useState<'3d' | '2d'>('3d');
  const [flux85ViewMode, setFlux85ViewMode] = useState<'3d' | '2d'>('3d');
  const [gauss86ViewMode, setGauss86ViewMode] = useState<'3d' | '2d'>('3d');
  const [potential91ViewMode, setPotential91ViewMode] = useState<'3d' | '2d'>('3d');
  const [potential92ViewMode, setPotential92ViewMode] = useState<'3d' | '2d'>('3d');
  const [energy93ViewMode, setEnergy93ViewMode] = useState<'3d' | '2d'>('3d');
  const [conductors101ViewMode, setConductors101ViewMode] = useState<'3d' | '2d'>('3d');
  const [redistribution102ViewMode, setRedistribution102ViewMode] = useState<'3d' | '2d'>('3d');
  const [capacitors103ViewMode, setCapacitors103ViewMode] = useState<'3d' | '2d'>('3d');
  const [dielectrics104ViewMode, setDielectrics104ViewMode] = useState<'3d' | '2d'>('3d');
  const [current111ViewMode, setCurrent111ViewMode] = useState<'3d' | '2d'>('3d');
  const [circuits112ViewMode, setCircuits112ViewMode] = useState<'3d' | '2d'>('3d');
  const [resistance113ViewMode, setResistance113ViewMode] = useState<'3d' | '2d'>('3d');
  const [power114ViewMode, setPower114ViewMode] = useState<'3d' | '2d'>('3d');
  const [compound115ViewMode, setCompound115ViewMode] = useState<'3d' | '2d'>('3d');
  const [loop116ViewMode, setLoop116ViewMode] = useState<'3d' | '2d'>('3d');
  const [junction117ViewMode, setJunction117ViewMode] = useState<'3d' | '2d'>('3d');
  const [rc118ViewMode, setRc118ViewMode] = useState<'3d' | '2d'>('3d');
  const [mag121ViewMode, setMag121ViewMode] = useState<'3d' | '2d'>('3d');
  const [mag122ViewMode, setMag122ViewMode] = useState<'3d' | '2d'>('3d');
  const [mag123ViewMode, setMag123ViewMode] = useState<'3d' | '2d'>('3d');
  const [mag124ViewMode, setMag124ViewMode] = useState<'3d' | '2d'>('3d');
  const [flux131ViewMode, setFlux131ViewMode] = useState<'3d' | '2d'>('3d');
  const [induct132ViewMode, setInduct132ViewMode] = useState<'3d' | '2d'>('3d');
  const [force133ViewMode, setForce133ViewMode] = useState<'3d' | '2d'>('3d');
  const [induct134ViewMode, setInduct134ViewMode] = useState<'3d' | '2d'>('3d');
  const [lr135ViewMode, setLr135ViewMode] = useState<'3d' | '2d'>('3d');
  const [lc136ViewMode, setLc136ViewMode] = useState<'3d' | '2d'>('3d');
  const [vectorsSubMode, setVectorsSubMode] = useState<string>('vector_sum');

  const activeCourse: PhysicsCourseId =
    currentRoute.layer === 'catalog'
      ? currentRoute.course || 'mechanics'
      : currentRoute.layer === 'unit'
      ? currentRoute.unit.course
      : currentRoute.layer === 'workspace'
      ? currentRoute.unit?.course ?? getCourseForSimulationMode(currentRoute.mode)
      : currentRoute.slot.course || 'mechanics';

  const isCurrentMechanics = activeCourse === 'mechanics';

  // Header visibility on catalog/unit scroll (automatically resets to visible on route change)
  const [hiddenHeaderPath, setHiddenHeaderPath] = useState<string | null>(null);
  const isHeaderVisible = hiddenHeaderPath !== canonicalPath;
  const setIsHeaderVisible = useCallback(
    (visible: boolean) => {
      setHiddenHeaderPath(visible ? null : canonicalPath);
    },
    [canonicalPath]
  );

  const [isLeftPanelCollapsed, setIsLeftPanelCollapsed] = useState(false);
  const [isRightPanelCollapsed, setIsRightPanelCollapsed] = useState(false);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync browser document title, per-course favicon, and in-app Back/Forward cursor
  useEffect(() => {
    if (sharedScene) {
      document.title = `${sharedScene.title} · Shared Scene | AP Physics C 3D Simulation Platform`;
      return;
    }
    syncNavHistoryPath(canonicalPath);
    const meta = getMetadataForRoute(currentDescriptor);
    document.title = meta.title;
  }, [canonicalPath, currentDescriptor, sharedScene]);

  useEffect(() => {
    syncDocumentFavicons(activeCourse);
  }, [activeCourse]);

  const navSnapshot = useSyncExternalStore(
    subscribeNavHistory,
    getNavHistorySnapshot,
    () => STATIC_NAV_SNAPSHOT
  );

  // Navigate to a new hierarchy layer via Next.js App Router
  const navigateTo = useCallback(
    (route: LayerRoute) => {
      setHiddenHeaderPath(null);
      if (route.layer === 'slot-detail') {
        setSlotDetailState({ path: canonicalPath, slot: route.slot });
        return;
      }
      setSlotDetailState(null);

      let targetPath = '/';
      if (route.layer === 'catalog') {
        targetPath = getCoursePath(route.course ?? 'mechanics');
      } else if (route.layer === 'unit') {
        targetPath = getUnitPath(route.unit.id);
      } else if (route.layer === 'workspace') {
        targetPath = getSimulationPathByMode(route.mode);
      }

      if (normalizePathname(targetPath) !== normalizePathname(canonicalPath)) {
        router.push(targetPath);
      }
    },
    [canonicalPath, router]
  );

  const canGoBack = Boolean(slotDetailOverride) || navSnapshot.canGoBack;
  const canGoForward = !slotDetailOverride && navSnapshot.canGoForward;

  const goBack = useCallback(() => {
    setHiddenHeaderPath(null);
    if (slotDetailOverride) {
      setSlotDetailState(null);
      return;
    }
    if (navSnapshot.canGoBack) {
      appNavStore.pendingNav = 'back';
      router.back();
    }
  }, [slotDetailOverride, navSnapshot.canGoBack, router]);

  const goForward = useCallback(() => {
    setHiddenHeaderPath(null);
    if (!slotDetailOverride && navSnapshot.canGoForward) {
      appNavStore.pendingNav = 'forward';
      router.forward();
    }
  }, [slotDetailOverride, navSnapshot.canGoForward, router]);

  // Auth & Roles State (deterministic SSR snapshot and reactive cloud subscription)
  const currentUser = useSyncExternalStore(
    labStorage.subscribe,
    () => labStorage.getCurrentUser(),
    () => GUEST_USER_PROFILE
  );
  const isLoggedIn = useSyncExternalStore(
    labStorage.subscribe,
    () => labStorage.getIsLoggedIn(),
    () => false
  );
  const classes = useSyncExternalStore(
    labStorage.subscribe,
    () => labStorage.getClasses(),
    () => STATIC_EMPTY_CLASSES
  );
  const classInviteCodes = useSyncExternalStore(
    labStorage.subscribe,
    () => labStorage.getClassInviteCodes(),
    () => STATIC_EMPTY_INVITE_CODES
  );
  const pendingAdminRequestCount = useSyncExternalStore(
    labStorage.subscribe,
    () => labStorage.getPendingAdminRequestCount(),
    () => 0
  );
  const isGuest = !isLoggedIn || currentUser.role === 'guest';
  const isAdminOrSuper =
    isLoggedIn && (currentUser.role === 'admin' || currentUser.role === 'super_admin');

  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isStudentAccountModalOpen, setIsStudentAccountModalOpen] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [isSavingSharedCopy, setIsSavingSharedCopy] = useState(false);
  const [pendingSaveSharedAfterAuth, setPendingSaveSharedAfterAuth] = useState(false);
  const appliedSharedCodeRef = useRef<string | null>(null);

  // Workflow Dialogs State
  const [isSavedScenesOpen, setIsSavedScenesOpen] = useState(false);
  const [isGuidedLabOpen, setIsGuidedLabOpen] = useState(false);
  const [isTeacherDashboardOpen, setIsTeacherDashboardOpen] = useState(false);
  const [reviewingStudentSnapshot, setReviewingStudentSnapshot] = useState<{
    studentName: string;
    snapshot: SceneSnapshot;
  } | null>(null);

  // Lab Assignment, Roster & Submissions State directly derived from reactive cloud labStorage
  const assignedLabReports = labStorage.getAssignedLabReports();
  const managedAssignments = labStorage.getManagedAssignments();
  const mySubmissions = labStorage.getMySubmissions();
  const currentSubmission = mySubmissions[0] || null;
  const teacherSubmissions = labStorage.getAllSubmissionsForTeacher();
  const classStudents = labStorage.getClassStudents();
  const allSavedExperiments = labStorage.getInstructorVisibleScenes();
  const savedExperiments = labStorage.getSavedExperiments();
  const lastAutoSaveSnapshot = labStorage.getAutoSave(activeMode);

  // Field Sandbox State
  const [fieldControls, setFieldControls] = useState<FieldSandboxControls>({
    showVectors: true,
    showForces: true,
    showStreamlines: true,
    showSlicePlane: false,
    sliceOrientation: 'xz',
    sliceOffset: 0.65,
    gridDensity: 16,
    bField: { x: 0, y: 1.5, z: 0, enabled: false },
    viewMode: '3d',
  });

  const [fieldPlacementMode, setFieldPlacementMode] = useState<
    'none' | 'charge_pos' | 'charge_neg' | 'tracer'
  >('none');
  const [selectedCharge, setSelectedCharge] = useState<SourceCharge | null>(null);
  const [sourceDefaultQ, setSourceDefaultQ] = useState<number>(5.0);
  const [tracerSettings, setTracerSettings] = useState({
    qMicro: 1.0,
    massMicro: 10,
    vx: 0,
    vz: 0,
    damping: 0.28,
    simSpeed: 1.0,
    lockToPlane: true,
  });

  const [fieldTelemetry, setFieldTelemetry] = useState({
    chargeCount: 2,
    eFieldAtCursor: 0,
    fPredicted: 0,
    activeParticles: 0,
  });

  // Circuit Workbench State
  const [circuitControls, setCircuitControls] = useState<CircuitWorkbenchControls>({
    flowConvention: 'conventional',
    showArrows: true,
    driftSpeed: 1.0,
    activeTool: 'select',
    viewMode: '3d',
    wireRouting: 'orthogonal',
    showMeterOverlays: true,
  });

  const [selectedComponent, setSelectedComponent] = useState<CircuitComponentData | null>(null);
  const [circuitTelemetry, setCircuitTelemetry] = useState<CircuitWorkbenchTelemetry>({
    supplyEmf: 9.0,
    totalCurrent: 0.0,
    activeComponents: 4,
    wireCount: 5,
    kclMaxResidual: 0.0,
    kvlVerified: true,
    meterReadings: [],
  });

  // Oscilloscope History Buffers
  const [fieldScopeHistory, setFieldScopeHistory] = useState<DataPoint[]>([]);
  const [circuitScopeHistory, setCircuitScopeHistory] = useState<DataPoint[]>([]);
  const [isScopeExpanded, setIsScopeExpanded] = useState(false);

  // Toast Helper
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(prev => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const getViewModeForMode = useCallback(
    (mode: PhysicsSimulationMode): '3d' | '2d' => {
      switch (mode) {
        case 'field': return fieldControls.viewMode === '3d' ? '3d' : '2d';
        case 'circuit': return circuitControls.viewMode === '3d' ? '3d' : '2d';
        case 'coulomb': return '2d';
        case 'projectile': return projectileViewMode;
        case 'vectors': return vectorsViewMode;
        case 'kinematics12': return kinematics12ViewMode;
        case 'relative14': return relative14ViewMode;
        case 'motion15': return motion15ViewMode;
        case 'systems21': return systems21ViewMode;
        case 'forces22': return forces22ViewMode;
        case 'newton23': return newton23ViewMode;
        case 'newton24': return newton24ViewMode;
        case 'newton25': return newton25ViewMode;
        case 'gravity26': return gravity26ViewMode;
        case 'friction27': return friction27ViewMode;
        case 'springs28': return springs28ViewMode;
        case 'resistive29': return resistive29ViewMode;
        case 'circular210': return circular210ViewMode;
        case 'kinetic31': return kinetic31ViewMode;
        case 'work32': return work32ViewMode;
        case 'potential33': return potential33ViewMode;
        case 'conservation34': return conservation34ViewMode;
        case 'power35': return power35ViewMode;
        case 'momentum41': return momentum41ViewMode;
        case 'impulse42': return impulse42ViewMode;
        case 'conservation43': return conservation43ViewMode;
        case 'collisions44': return collisions44ViewMode;
        case 'rotkin51': return rotkin51ViewMode;
        case 'linrot52': return linrot52ViewMode;
        case 'torque53': return torque53ViewMode;
        case 'inertia54': return inertia54ViewMode;
        case 'roteq55': return roteq55ViewMode;
        case 'rotdyn56': return rotdyn56ViewMode;
        case 'rotke61': return rotke61ViewMode;
        case 'torquework62': return torquework62ViewMode;
        case 'angmom63': return angmom63ViewMode;
        case 'angcons64': return angcons64ViewMode;
        case 'rolling65': return rolling65ViewMode;
        case 'orbits66': return orbits66ViewMode;
        case 'shm71': return shm71ViewMode;
        case 'shm72': return shm72ViewMode;
        case 'shm73': return shm73ViewMode;
        case 'shm74': return shm74ViewMode;
        case 'shm75': return shm75ViewMode;
        case 'charging82': return charging82ViewMode;
        case 'distributions84': return distributions84ViewMode;
        case 'flux85': return flux85ViewMode;
        case 'gauss86': return gauss86ViewMode;
        case 'potential91': return potential91ViewMode;
        case 'potential92': return potential92ViewMode;
        case 'energy93': return energy93ViewMode;
        case 'conductors101': return conductors101ViewMode;
        case 'redistribution102': return redistribution102ViewMode;
        case 'capacitors103': return capacitors103ViewMode;
        case 'dielectrics104': return dielectrics104ViewMode;
        case 'current111': return current111ViewMode;
        case 'circuits112': return circuits112ViewMode;
        case 'resistance113': return resistance113ViewMode;
        case 'power114': return power114ViewMode;
        case 'compound115': return compound115ViewMode;
        case 'loop116': return loop116ViewMode;
        case 'junction117': return junction117ViewMode;
        case 'rc118': return rc118ViewMode;
        case 'mag121': return mag121ViewMode;
        case 'mag122': return mag122ViewMode;
        case 'mag123': return mag123ViewMode;
        case 'mag124': return mag124ViewMode;
        case 'flux131': return flux131ViewMode;
        case 'induct132': return induct132ViewMode;
        case 'force133': return force133ViewMode;
        case 'induct134': return induct134ViewMode;
        case 'lr135': return lr135ViewMode;
        case 'lc136': return lc136ViewMode;
        default: return '3d';
      }
    },
    [fieldControls.viewMode, circuitControls.viewMode, projectileViewMode, vectorsViewMode, kinematics12ViewMode, relative14ViewMode, motion15ViewMode, systems21ViewMode, forces22ViewMode, newton23ViewMode, newton24ViewMode, newton25ViewMode, gravity26ViewMode, friction27ViewMode, springs28ViewMode, resistive29ViewMode, circular210ViewMode, kinetic31ViewMode, work32ViewMode, potential33ViewMode, conservation34ViewMode, power35ViewMode, momentum41ViewMode, impulse42ViewMode, conservation43ViewMode, collisions44ViewMode, rotkin51ViewMode, linrot52ViewMode, torque53ViewMode, inertia54ViewMode, roteq55ViewMode, rotdyn56ViewMode, rotke61ViewMode, torquework62ViewMode, angmom63ViewMode, angcons64ViewMode, rolling65ViewMode, orbits66ViewMode, shm71ViewMode, shm72ViewMode, shm73ViewMode, shm74ViewMode, shm75ViewMode, charging82ViewMode, distributions84ViewMode, flux85ViewMode, gauss86ViewMode, potential91ViewMode, potential92ViewMode, energy93ViewMode, conductors101ViewMode, redistribution102ViewMode, capacitors103ViewMode, dielectrics104ViewMode, current111ViewMode, circuits112ViewMode, resistance113ViewMode, power114ViewMode, compound115ViewMode, loop116ViewMode, junction117ViewMode, rc118ViewMode, mag121ViewMode, mag122ViewMode, mag123ViewMode, mag124ViewMode, flux131ViewMode, induct132ViewMode, force133ViewMode, induct134ViewMode, lr135ViewMode, lc136ViewMode]
  );

  const setViewModeForMode = useCallback((mode: PhysicsSimulationMode, vm: '3d' | '2d') => {
    switch (mode) {
      case 'field':
        setFieldControls(prev => ({ ...prev, viewMode: vm === '2d' ? 'top' : '3d' }));
        break;
      case 'circuit':
        setCircuitControls(prev => ({ ...prev, viewMode: vm === '2d' ? 'top' : '3d' }));
        break;
      case 'coulomb':
        break;
        case 'projectile': setProjectileViewMode(vm); break;
        case 'vectors': setVectorsViewMode(vm); break;
        case 'kinematics12': setKinematics12ViewMode(vm); break;
        case 'relative14': setRelative14ViewMode(vm); break;
        case 'motion15': setMotion15ViewMode(vm); break;
        case 'systems21': setSystems21ViewMode(vm); break;
        case 'forces22': setForces22ViewMode(vm); break;
        case 'newton23': setNewton23ViewMode(vm); break;
        case 'newton24': setNewton24ViewMode(vm); break;
        case 'newton25': setNewton25ViewMode(vm); break;
        case 'gravity26': setGravity26ViewMode(vm); break;
        case 'friction27': setFriction27ViewMode(vm); break;
        case 'springs28': setSprings28ViewMode(vm); break;
        case 'resistive29': setResistive29ViewMode(vm); break;
        case 'circular210': setCircular210ViewMode(vm); break;
        case 'kinetic31': setKinetic31ViewMode(vm); break;
        case 'work32': setWork32ViewMode(vm); break;
        case 'potential33': setPotential33ViewMode(vm); break;
        case 'conservation34': setConservation34ViewMode(vm); break;
        case 'power35': setPower35ViewMode(vm); break;
        case 'momentum41': setMomentum41ViewMode(vm); break;
        case 'impulse42': setImpulse42ViewMode(vm); break;
        case 'conservation43': setConservation43ViewMode(vm); break;
        case 'collisions44': setCollisions44ViewMode(vm); break;
        case 'rotkin51': setRotkin51ViewMode(vm); break;
        case 'linrot52': setLinrot52ViewMode(vm); break;
        case 'torque53': setTorque53ViewMode(vm); break;
        case 'inertia54': setInertia54ViewMode(vm); break;
        case 'roteq55': setRoteq55ViewMode(vm); break;
        case 'rotdyn56': setRotdyn56ViewMode(vm); break;
        case 'rotke61': setRotke61ViewMode(vm); break;
        case 'torquework62': setTorquework62ViewMode(vm); break;
        case 'angmom63': setAngmom63ViewMode(vm); break;
        case 'angcons64': setAngcons64ViewMode(vm); break;
        case 'rolling65': setRolling65ViewMode(vm); break;
        case 'orbits66': setOrbits66ViewMode(vm); break;
        case 'shm71': setShm71ViewMode(vm); break;
        case 'shm72': setShm72ViewMode(vm); break;
        case 'shm73': setShm73ViewMode(vm); break;
        case 'shm74': setShm74ViewMode(vm); break;
        case 'shm75': setShm75ViewMode(vm); break;
        case 'charging82': setCharging82ViewMode(vm); break;
        case 'distributions84': setDistributions84ViewMode(vm); break;
        case 'flux85': setFlux85ViewMode(vm); break;
        case 'gauss86': setGauss86ViewMode(vm); break;
        case 'potential91': setPotential91ViewMode(vm); break;
        case 'potential92': setPotential92ViewMode(vm); break;
        case 'energy93': setEnergy93ViewMode(vm); break;
        case 'conductors101': setConductors101ViewMode(vm); break;
        case 'redistribution102': setRedistribution102ViewMode(vm); break;
        case 'capacitors103': setCapacitors103ViewMode(vm); break;
        case 'dielectrics104': setDielectrics104ViewMode(vm); break;
        case 'current111': setCurrent111ViewMode(vm); break;
        case 'circuits112': setCircuits112ViewMode(vm); break;
        case 'resistance113': setResistance113ViewMode(vm); break;
        case 'power114': setPower114ViewMode(vm); break;
        case 'compound115': setCompound115ViewMode(vm); break;
        case 'loop116': setLoop116ViewMode(vm); break;
        case 'junction117': setJunction117ViewMode(vm); break;
        case 'rc118': setRc118ViewMode(vm); break;
        case 'mag121': setMag121ViewMode(vm); break;
        case 'mag122': setMag122ViewMode(vm); break;
        case 'mag123': setMag123ViewMode(vm); break;
        case 'mag124': setMag124ViewMode(vm); break;
        case 'flux131': setFlux131ViewMode(vm); break;
        case 'induct132': setInduct132ViewMode(vm); break;
        case 'force133': setForce133ViewMode(vm); break;
        case 'induct134': setInduct134ViewMode(vm); break;
        case 'lr135': setLr135ViewMode(vm); break;
        case 'lc136': setLc136ViewMode(vm); break;
      default:
        break;
    }
  }, []);

  const applyLegacyFieldOrCircuitSnapshot = useCallback((snapshot: SceneSnapshot) => {
    if (typeof window === 'undefined') return;
    if (snapshot.mode === 'field') {
      if (snapshot.fieldData?.controlsState) {
        setFieldControls(snapshot.fieldData.controlsState);
      }
      if (snapshot.fieldData?.tracerSettings) {
        const ts = snapshot.fieldData.tracerSettings;
        setTracerSettings(prev => ({
          ...prev,
          ...ts,
          vx: 0,
          vz: 0,
          damping: ts.damping ?? prev.damping,
          simSpeed: ts.simSpeed ?? prev.simSpeed,
          lockToPlane: ts.lockToPlane ?? prev.lockToPlane,
        }));
      }
      let attempts = 0;
      const tryRestoreField = () => {
        const api = (window as unknown as { __fieldSandbox?: { restoreSnapshot?: (d: unknown, c: unknown) => void } }).__fieldSandbox;
        if (api?.restoreSnapshot) {
          api.restoreSnapshot(snapshot.fieldData, snapshot.camera);
        } else if (attempts < 60) {
          attempts++;
          window.setTimeout(tryRestoreField, 50);
        }
      };
      window.setTimeout(tryRestoreField, 40);
    } else if (snapshot.mode === 'circuit') {
      if (snapshot.circuitData?.controlsState) {
        setCircuitControls(snapshot.circuitData.controlsState);
      }
      let attempts = 0;
      const tryRestoreCircuit = () => {
        const api = (window as unknown as { __circuitWorkbench?: { restoreSnapshot?: (d: unknown, c: unknown) => void } }).__circuitWorkbench;
        if (api?.restoreSnapshot) {
          api.restoreSnapshot(snapshot.circuitData, snapshot.camera);
        } else if (attempts < 60) {
          attempts++;
          window.setTimeout(tryRestoreCircuit, 50);
        }
      };
      window.setTimeout(tryRestoreCircuit, 40);
    }
  }, []);

  // Capture current Simulation Snapshot across ALL 73 simulations (params, controls, viewMode & camera)
  const captureCurrentSnapshot = useCallback(
    (title = 'Active Simulation Snapshot'): SceneSnapshot => {
      const now = new Date().toISOString();
      const id = 'snap_' + Math.random().toString(36).substring(2, 9);
      const currentViewMode = getViewModeForMode(activeMode);

      if (typeof window === 'undefined') {
        return {
          id,
          version: '2.0',
          timestamp: now,
          title,
          mode: activeMode,
          viewMode: currentViewMode,
        };
      }

      if (activeMode === 'field') {
        const fieldSnap = (window as any).__fieldSandbox?.getSnapshot?.();
        const cam = (window as any).__fieldSandbox?.getCameraState?.();
        return {
          id,
          version: '2.0',
          timestamp: now,
          title,
          mode: 'field',
          viewMode: currentViewMode,
          fieldData: {
            charges: fieldSnap?.charges || [],
            controlsState: fieldControls,
            tracerSettings,
          },
          camera: cam,
        };
      }

      if (activeMode === 'circuit') {
        const circuitSnap = (window as any).__circuitWorkbench?.getSnapshot?.();
        const cam = (window as any).__circuitWorkbench?.getCameraState?.();
        return {
          id,
          version: '2.0',
          timestamp: now,
          title,
          mode: 'circuit',
          viewMode: currentViewMode,
          circuitData: {
            components: circuitSnap?.components || [],
            wires: circuitSnap?.wires || [],
            controlsState: circuitControls,
          },
          camera: cam,
        };
      }

      const { workbenchState, camera } = captureRegisteredSceneState(activeMode);
      return {
        id,
        version: '2.0',
        timestamp: now,
        title,
        mode: activeMode,
        viewMode: currentViewMode,
        ...(workbenchState ? { workbenchState } : {}),
        ...(camera ? { camera } : {}),
      };
    },
    [activeMode, fieldControls, circuitControls, tracerSettings, getViewModeForMode]
  );

  // Apply snapshot state in-place without forcing a route navigation
  const applySnapshotInPlace = useCallback(
    (snapshot: SceneSnapshot) => {
      if (snapshot.viewMode === '2d' || snapshot.viewMode === '3d') {
        setViewModeForMode(snapshot.mode, snapshot.viewMode);
      }
      if (snapshot.mode === 'field' || snapshot.mode === 'circuit') {
        applyLegacyFieldOrCircuitSnapshot(snapshot);
      } else {
        queueOrApplySceneRestore(snapshot);
      }
    },
    [setViewModeForMode, applyLegacyFieldOrCircuitSnapshot]
  );

  // Restore ANY of the 73 Simulation Snapshots to its exact topic URL and configuration
  const restoreSnapshotIntoViewport = useCallback(
    (snapshot: SceneSnapshot) => {
      if (typeof window === 'undefined') return;
      const simRoute = getSimulationRouteByMode(snapshot.mode);
      if (!simRoute) {
        showToast(`Unrecognized simulation mode: ${String(snapshot.mode)}`);
        return;
      }

      const normalizedSnap: SceneSnapshot = {
        ...snapshot,
        mode: simRoute.mode,
      };

      const isAlreadyOnTargetWorkspace =
        !sharedScene &&
        currentRoute.layer === 'workspace' &&
        activeMode === simRoute.mode;

      if (isAlreadyOnTargetWorkspace) {
        applySnapshotInPlace(normalizedSnap);
        return;
      }

      // Queue full state across route transition so viewMode, workbenchState, field/circuit data, and camera survive remount
      queueFullNavigationRestore(normalizedSnap);
      if (normalizedSnap.viewMode === '2d' || normalizedSnap.viewMode === '3d') {
        setViewModeForMode(simRoute.mode, normalizedSnap.viewMode);
      }
      navigateTo({
        layer: 'workspace',
        mode: simRoute.mode,
        modelTitle: simRoute.slot.title,
        unit: simRoute.unit,
      });
    },
    [
      sharedScene,
      currentRoute.layer,
      activeMode,
      applySnapshotInPlace,
      setViewModeForMode,
      navigateTo,
      showToast,
    ]
  );

  // Restore Shared Scene state once when landing on /SavedScenes/<shareCode>
  useEffect(() => {
    if (!sharedScene) return;
    if (appliedSharedCodeRef.current === sharedScene.shareCode) return;
    appliedSharedCodeRef.current = sharedScene.shareCode;
    const snapToApply: SceneSnapshot = {
      ...sharedScene.snapshot,
      mode: sharedScene.mode,
      title: sharedScene.title,
    };
    const id = window.requestAnimationFrame(() => applySnapshotInPlace(snapToApply));
    return () => window.cancelAnimationFrame(id);
  }, [sharedScene, applySnapshotInPlace]);

  // Consume any queued full snapshot after navigating into a simulation workspace URL
  useEffect(() => {
    if (sharedScene || currentRoute.layer !== 'workspace') return;
    const queued = consumeFullNavigationRestore(activeMode);
    if (!queued) return;
    const id = window.requestAnimationFrame(() => applySnapshotInPlace(queued));
    return () => window.cancelAnimationFrame(id);
  }, [sharedScene, currentRoute.layer, activeMode, applySnapshotInPlace]);

  // Receiver "Save This Scene" flow: save a personal cloud copy (brand-new share_code) and redirect to normal topic URL
  const executeSaveSharedScene = useCallback(async () => {
    if (!sharedScene || isSavingSharedCopy) return;
    setIsSavingSharedCopy(true);
    try {
      const liveSnapshot = captureCurrentSnapshot(sharedScene.title);
      const snapshotToSave: SceneSnapshot = {
        ...sharedScene.snapshot,
        ...liveSnapshot,
        mode: sharedScene.mode,
        title: sharedScene.title,
      };
      await labStorage.saveExperiment(
        sharedScene.title,
        sharedScene.description || '',
        snapshotToSave
      );
      queueFullNavigationRestore(snapshotToSave);
      setPendingSaveSharedAfterAuth(false);
      showToast(`Saved "${sharedScene.title}" to your Saved Scenes! Opening normal simulation URL…`);
      router.push(getSimulationPathByMode(sharedScene.mode));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save a copy of this shared scene.');
    } finally {
      setIsSavingSharedCopy(false);
    }
  }, [sharedScene, isSavingSharedCopy, captureCurrentSnapshot, router, showToast]);

  const handleSaveSharedScene = useCallback(() => {
    if (!sharedScene) return;
    if (isGuest) {
      setPendingSaveSharedAfterAuth(true);
      setIsAuthModalOpen(true);
      showToast('Sign in or sign up to save a copy of this scene to your cloud account.');
      return;
    }
    void executeSaveSharedScene();
  }, [sharedScene, isGuest, executeSaveSharedScene, showToast]);

  // Periodic Cloud Auto-Save when signed in inside workspace (disabled for Guests & Shared Scene previews)
  useEffect(() => {
    if (typeof window === 'undefined' || currentRoute.layer !== 'workspace' || isGuest || sharedScene) return;
    const timer = setInterval(() => {
      if (reviewingStudentSnapshot) return;
      setIsAutoSaving(true);
      const snap = captureCurrentSnapshot('Auto-Saved Session');
      void labStorage.saveAutoSave(activeMode, snap).catch(() => {});
      setTimeout(() => setIsAutoSaving(false), 500);
    }, 12000);

    return () => clearInterval(timer);
  }, [captureCurrentSnapshot, isGuest, sharedScene, activeMode, reviewingStudentSnapshot, currentRoute.layer]);

  // Auth Modal handlers
  const handleLogin = async (identifier: string, password: string) => {
    const res = await labStorage.loginUser(identifier, password);
    if (res.ok) {
      setReviewingStudentSnapshot(null);
      showToast(
        `Welcome back, ${res.user.name}! Signed in as ${formatRoleLabel(res.user.role)}.`
      );
      if (pendingSaveSharedAfterAuth && sharedScene) {
        void executeSaveSharedScene();
      }
    }
    return res;
  };

  const handleRegister = async (data: {
    username: string;
    email: string;
    password: string;
    role: 'student' | 'instructor' | 'admin';
    classId?: string;
    className?: string;
    course?: 'mechanics' | 'em';
    avatar?: string;
  }) => {
    const res = await labStorage.registerUser(data);
    setReviewingStudentSnapshot(null);
    if (res.status === 'authenticated') {
      showToast(
        `Account created! Welcome, ${res.user.name} (${formatRoleLabel(res.user.role)}).`
      );
      if (pendingSaveSharedAfterAuth && sharedScene) {
        void executeSaveSharedScene();
      }
    } else if (res.status === 'pending_admin_approval') {
      showToast('Administrator registration submitted and awaiting Yul Jiang approval.');
    }
    return res;
  };

  const handleLogout = () => {
    void (async () => {
      await labStorage.logoutUser();
      setReviewingStudentSnapshot(null);
      setIsAdminPanelOpen(false);
      setIsTeacherDashboardOpen(false);
      setIsStudentAccountModalOpen(false);
      showToast('Signed out. Browsing as Guest.');
    })();
  };

  // Experiment Snapshot Management
  const handleSaveScene = (title: string, description: string) => {
    if (isGuest) {
      setIsAuthModalOpen(true);
      showToast('Sign in to save experiment snapshots to your cloud account.');
      return;
    }
    const snap = captureCurrentSnapshot(title);
    void (async () => {
      try {
        await labStorage.saveExperiment(title, description, snap);
        showToast(`Snapshot "${title}" saved to your cloud catalog`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to save snapshot.');
      }
    })();
  };

  const handleLoadScene = (snapshot: SceneSnapshot) => {
    setReviewingStudentSnapshot(null);
    restoreSnapshotIntoViewport(snapshot);
    showToast(`Loaded experiment: "${snapshot.title}"`);
  };

  const handleDeleteScene = (id: string) => {
    void (async () => {
      try {
        await labStorage.deleteSavedExperiment(id);
        showToast('Experiment snapshot deleted');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to delete snapshot.');
      }
    })();
  };

  const handleExportCurrentScene = () => {
    const snap = captureCurrentSnapshot('AP_Physics_C_Experiment');
    labStorage.exportSceneJSON(snap);
    showToast('Exported experiment scene JSON file');
  };

  const handleImportSceneJSON = (snapshot: SceneSnapshot) => {
    restoreSnapshotIntoViewport(snapshot);
    if (!isGuest) {
      void labStorage
        .saveExperiment(
          snapshot.title || 'Imported Experiment',
          'Imported from external JSON file',
          snapshot
        )
        .catch(() => {});
      showToast(`Imported and saved "${snapshot.title}" to your cloud catalog`);
    } else {
      showToast(`Previewing "${snapshot.title}" (Guest mode — sign in to save to cloud)`);
    }
  };

  const handleRestoreAutoSave = () => {
    const auto = labStorage.getAutoSave(activeMode);
    if (auto) {
      restoreSnapshotIntoViewport(auto);
      showToast('Restored previous cloud auto-saved session');
    } else {
      showToast('No cloud auto-save found for this mode');
    }
  };

  // Guided Lab Submissions
  const handleSaveDraft = (data: Partial<LabSubmission> & { assignmentId: string }) => {
    if (isGuest) {
      setIsAuthModalOpen(true);
      showToast('Sign in to save lab report drafts to the cloud.');
      return;
    }
    void (async () => {
      try {
        await labStorage.saveSubmissionDraft({
          ...data,
          sceneSnapshot: data.sceneSnapshot || captureCurrentSnapshot('Lab Draft Snapshot'),
        });
        showToast('Lab draft and 3D scene snapshot saved to cloud');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to save lab draft.');
      }
    })();
  };

  const handleSubmitLab = (submission: LabSubmission) => {
    if (isGuest) {
      setIsAuthModalOpen(true);
      showToast('Sign in to submit lab reports.');
      return;
    }
    void (async () => {
      try {
        await labStorage.submitLabReport(submission);
        setIsGuidedLabOpen(false);
        showToast('Lab report submitted with 3D scene snapshot for instructor grading!');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to submit lab report.');
      }
    })();
  };

  // Instructor Administrative & Grading Actions
  const handleGradeSubmission = (submissionId: string, grade: number, feedback: string) => {
    if (
      currentUser.role !== 'instructor' &&
      currentUser.role !== 'admin' &&
      currentUser.role !== 'super_admin'
    ) {
      showToast('Access Denied: Insufficient permissions to grade submissions.');
      return;
    }
    void (async () => {
      try {
        await labStorage.gradeSubmission(submissionId, grade, feedback);
        showToast(`Grade (${grade}/100) and feedback saved`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to save grade.');
      }
    })();
  };

  const handleEnrollStudent = (data: {
    name: string;
    email: string;
    password?: string;
    className?: string;
  }) => {
    if (
      currentUser.role !== 'instructor' &&
      currentUser.role !== 'admin' &&
      currentUser.role !== 'super_admin'
    ) {
      showToast('Access Denied: Insufficient permissions to enroll students.');
      return;
    }
    void (async () => {
      try {
        const stu = await labStorage.enrollStudentInClass(data);
        showToast(`Enrolled ${stu.name} (${stu.email}) into ${stu.className}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to enroll student.');
      }
    })();
  };

  const handleRemoveStudent = (studentId: string, studentName: string) => {
    if (
      currentUser.role !== 'instructor' &&
      currentUser.role !== 'admin' &&
      currentUser.role !== 'super_admin'
    ) {
      showToast('Access Denied: Insufficient permissions to remove students.');
      return;
    }
    void (async () => {
      try {
        await labStorage.removeStudentFromClass(studentId);
        showToast(`Removed ${studentName} from class roster`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to remove student from class.');
      }
    })();
  };

  const handleUpdateStudent = (
    studentId: string,
    updates: { name?: string; email?: string; className?: string }
  ) => {
    if (
      currentUser.role !== 'instructor' &&
      currentUser.role !== 'admin' &&
      currentUser.role !== 'super_admin'
    ) {
      showToast('Access Denied: Insufficient permissions to modify student records.');
      return;
    }
    void (async () => {
      try {
        const updated = await labStorage.updateStudentInfo(studentId, updates);
        showToast(`Updated student record for ${updated.name}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update student record.');
      }
    })();
  };

  const handleResetStudentSubmission = (submissionId: string, studentName: string) => {
    if (
      currentUser.role !== 'instructor' &&
      currentUser.role !== 'admin' &&
      currentUser.role !== 'super_admin'
    ) {
      showToast('Access Denied: Insufficient permissions to reset student work.');
      return;
    }
    void (async () => {
      try {
        await labStorage.resetStudentSubmission(submissionId);
        showToast(`Reset submission for ${studentName}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to reset submission.');
      }
    })();
  };

  const handleCreateAssignment = (data: Partial<LabAssignment>) => {
    if (
      currentUser.role !== 'instructor' &&
      currentUser.role !== 'admin' &&
      currentUser.role !== 'super_admin'
    ) {
      showToast('Access Denied: Insufficient permissions to create assignments.');
      return;
    }
    void (async () => {
      try {
        const created = await labStorage.createAssignment(data);
        showToast(`Created & assigned lab: "${created.title}"`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to create assignment.');
      }
    })();
  };

  const handleUpdateAssignment = (id: string, updates: Partial<LabAssignment>) => {
    void (async () => {
      try {
        const updated = await labStorage.updateAssignment(id, updates);
        showToast(`Updated lab assignment: "${updated.title}"`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update assignment.');
      }
    })();
  };

  const handleDeleteAssignment = (id: string, title: string) => {
    void (async () => {
      try {
        await labStorage.deleteAssignment(id);
        showToast(`Permanently deleted assignment "${title}"`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to delete assignment.');
      }
    })();
  };

  const handleCreateInviteCode = async (classId: string, expiresAt: string) => {
    try {
      const created = await labStorage.createClassInviteCode(classId, expiresAt);
      showToast(`Generated class join code ${created.code} for ${created.className}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to generate class join code.');
    }
  };

  const handleDeleteInviteCode = async (codeId: string) => {
    try {
      await labStorage.deleteClassInviteCode(codeId);
      showToast('Revoked and permanently deleted class join code.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to revoke class join code.');
    }
  };

  const handleJoinClassByCode = async (code: string): Promise<string> => {
    const res = await labStorage.joinClassByCode(code);
    showToast(`Enrolled in ${res.joinedClass.name}!`);
    return res.joinedClass.name;
  };

  const handleAddSubmissionComment = (submissionId: string, text: string) => {
    if (isGuest) {
      setIsAuthModalOpen(true);
      showToast('Sign in to post submission comments.');
      return;
    }
    void (async () => {
      try {
        await labStorage.addSubmissionComment(submissionId, text);
        showToast('Comment posted to submission');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to post comment.');
      }
    })();
  };

  // Account & Security Self-Service Actions
  const handleDeleteMyAccount = async () => {
    const accountName = currentUser.name;
    try {
      await labStorage.deleteMyAccount();
      setIsAdminPanelOpen(false);
      setIsTeacherDashboardOpen(false);
      showToast(`Account for ${accountName} was permanently deleted.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete account.');
      throw err;
    }
  };

  const handleResetMyProgress = async () => {
    try {
      await labStorage.resetMyProgress();
      showToast('Reset personal lab progress and submissions.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to reset progress.');
      throw err;
    }
  };

  const handleUpdateMyProfile = async (data: {
    username?: string;
    avatar?: string;
    classId?: string;
  }) => {
    await labStorage.updateMyProfile(data);
    showToast('Account profile updated.');
  };

  const handleChangeMyPassword = async (currentPassword: string, newPassword: string) => {
    await labStorage.changeMyPassword(currentPassword, newPassword);
    showToast('Password changed securely.');
  };

  const handleRestoreStudentSnapshot = (snapshot: SceneSnapshot, studentName: string) => {
    setReviewingStudentSnapshot({ studentName, snapshot });
    restoreSnapshotIntoViewport(snapshot);
    showToast(`Restoring ${studentName}'s exact 3D submission scene for evaluation`);
  };

  const handleExitReviewMode = () => {
    setReviewingStudentSnapshot(null);
    handleRestoreAutoSave();
    showToast('Returned to active workspace');
  };

  // Handle selecting a Unit Module card from the first-page Catalog
  const handleSelectUnit = (unit: PhysicsUnitModule) => {
    navigateTo({
      layer: 'unit',
      unit,
    });
  };

  // Handle selecting a simulation model slot from a Unit Subtopics page
  const handleSelectCatalogModel = (slot: PhysicsModelSlot, parentUnit?: PhysicsUnitModule) => {
    if (slot.status === 'live' && slot.simulationMode) {
      navigateTo({
        layer: 'workspace',
        mode: slot.simulationMode,
        modelTitle: slot.title,
        unit: parentUnit,
      });
      showToast(`Entered ${slot.title}`);
    } else {
      navigateTo({
        layer: 'slot-detail',
        slot,
      });
    }
  };

  // Calculate live separation distance between 1st & 2nd charges for Guided Lab
  const getLiveChargeDistance = (): number => {
    if (typeof window === 'undefined') return 4.0;
    const fieldData = (window as any).__fieldSandbox?.getSnapshot?.();
    if (fieldData?.charges && fieldData.charges.length >= 2) {
      const c1 = fieldData.charges[0];
      const c2 = fieldData.charges[1];
      const dx = c1.x - c2.x;
      const dz = c1.z - c2.z;
      return Math.sqrt(dx * dx + dz * dz);
    }
    return 4.0;
  };

  const liveDistance = typeof window !== 'undefined' ? getLiveChargeDistance() : 4.0;
  const liveForce = (COULOMB_K * 25e-12) / (liveDistance * liveDistance);

  // Oscilloscope sampler for Circuit Workbench
  const handleCircuitScopeSample = useCallback((v: number, i: number) => {
    setCircuitScopeHistory(prev => {
      const now = performance.now() * 0.001;
      const next = [...prev, { t: now, val1: v, val2: i }];
      if (next.length > 120) next.shift();
      return next;
    });
  }, []);

  const handleCircuitTelemetryUpdate = useCallback((data: CircuitWorkbenchTelemetry) => {
    setCircuitTelemetry(data);
  }, []);

  const handleFieldTelemetryUpdate = useCallback((data: {
    chargeCount: number;
    eFieldAtCursor: number;
    fPredicted: number;
    activeParticles: number;
    latestParticleEnergy?: { kinetic: number; potential: number; total: number };
  }) => {
    setFieldTelemetry({
      chargeCount: data.chargeCount,
      eFieldAtCursor: data.eFieldAtCursor,
      fPredicted: data.fPredicted,
      activeParticles: data.activeParticles,
    });

    if (data.latestParticleEnergy) {
      setFieldScopeHistory(prev => {
        const now = performance.now() * 0.001;
        const next = [
          ...prev,
          {
            t: now,
            val1: data.latestParticleEnergy!.kinetic,
            val2: data.latestParticleEnergy!.potential,
            val3: data.latestParticleEnergy!.total,
          },
        ];
        if (next.length > 120) next.shift();
        return next;
      });
    }
  }, []);

  const isUnitSelectionLayer = currentRoute.layer === 'unit';
  const activeUnitCourse: 'mechanics' | 'em' =
    currentRoute.layer === 'unit'
      ? currentRoute.unit.course === 'mechanics'
        ? 'mechanics'
        : 'em'
      : activeCourse === 'mechanics'
      ? 'mechanics'
      : 'em';
  // Catalog (course) pages and unit pages share the refined per-course top-bar theme
  const isCatalogThemeLayer = isUnitSelectionLayer || currentRoute.layer === 'catalog';
  const unitBarPalette = isCatalogThemeLayer ? getUnitThemePalette(activeUnitCourse) : null;

  return (
    <div
      suppressHydrationWarning
      className="relative w-screen h-screen overflow-hidden bg-[#050811] text-slate-100 select-none font-sans"
    >
      {/* ========================================================================= */}
      {/* FLOATING HIERARCHY & BACK/FORWARD NAVIGATION DOCK (NO TOP BAR!)           */}
      {/* ========================================================================= */}
      <div
        className={`fixed top-4 left-4 z-40 flex items-center gap-2 transition-all duration-300 ${
          (currentRoute.layer === 'catalog' || currentRoute.layer === 'unit') && !isHeaderVisible
            ? 'opacity-0 -translate-y-8 pointer-events-none'
            : 'opacity-100 translate-y-0'
        }`}
      >
        <div
          data-testid="top-nav-left-pod"
          className={`backdrop-blur-xl border rounded-2xl p-1.5 shadow-2xl flex items-center space-x-1.5 transition-colors duration-300 ${
            unitBarPalette ? unitBarPalette.topBarContainerClass : 'bg-[#080e1e]/85 border-white/10'
          }`}
        >
          {/* Back & Forward History Buttons */}
          <button
            onClick={goBack}
            disabled={!canGoBack}
            className={`p-2 rounded-xl transition flex items-center justify-center ${
              canGoBack
                ? unitBarPalette
                  ? `${unitBarPalette.topBarButtonClass} border cursor-pointer`
                  : 'bg-white/10 hover:bg-white/15 text-white cursor-pointer'
                : 'text-slate-600 cursor-not-allowed'
            }`}
            title="Navigate Back in Layer History"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            onClick={goForward}
            disabled={!canGoForward}
            className={`p-2 rounded-xl transition flex items-center justify-center ${
              canGoForward
                ? unitBarPalette
                  ? `${unitBarPalette.topBarButtonClass} border cursor-pointer`
                  : 'bg-white/10 hover:bg-white/15 text-white cursor-pointer'
                : 'text-slate-600 cursor-not-allowed'
            }`}
            title="Navigate Forward in Layer History"
          >
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="hidden sm:block h-5 w-px bg-white/10 mx-1" />

          {/* Interactive Hierarchy Breadcrumb Trail (hidden on phones so it never collides with the right pod) */}
          <div className="hidden sm:flex items-center space-x-1.5 px-2 text-xs">
            <Link
              href={getCoursePath(activeUnitCourse)}
              onClick={() => setSlotDetailState(null)}
              className={`font-semibold transition flex items-center gap-1.5 ${
                currentRoute.layer === 'catalog'
                  ? unitBarPalette
                    ? unitBarPalette.topBarBreadcrumbClass
                    : 'text-sky-400'
                  : 'text-slate-300 hover:text-white cursor-pointer'
              }`}
            >
              <Compass
                className={`w-3.5 h-3.5 ${
                  unitBarPalette
                    ? unitBarPalette.topBarIconClass
                    : activeCourse === 'mechanics'
                    ? 'text-emerald-400'
                    : 'text-sky-400'
                }`}
              />
              <span>Model Catalog</span>
            </Link>

            {currentRoute.layer === 'catalog' && (
              <>
                <span className="text-slate-500 font-mono">/</span>
                {/* Reversed order: Mechanics on the left, E&M on the right */}
                <div className="flex items-center bg-black/30 p-0.5 rounded-xl border border-white/[0.07] text-[11px]">
                  <Link
                    href={getCoursePath('mechanics')}
                    className={`px-2 py-0.5 rounded-lg font-medium transition ${
                      activeCourse === 'mechanics'
                        ? `${getUnitThemePalette('mechanics').accentSolidClass} font-semibold`
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    C: Mechanics
                  </Link>
                  <Link
                    href={getCoursePath('em')}
                    className={`px-2 py-0.5 rounded-lg font-medium transition ${
                      activeCourse === 'em'
                        ? `${getUnitThemePalette('em').accentSolidClass} font-semibold`
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    C: E&amp;M
                  </Link>
                </div>
              </>
            )}

            {currentRoute.layer === 'unit' && (
              <>
                <span className="text-slate-500 font-mono">/</span>
                <span
                  className={`font-bold truncate max-w-[260px] ${
                    unitBarPalette
                      ? unitBarPalette.topBarBreadcrumbClass
                      : currentRoute.unit.course === 'mechanics'
                      ? 'text-emerald-300'
                      : 'text-sky-300'
                  }`}
                >
                  {currentRoute.unit.title}
                </span>
              </>
            )}

            {currentRoute.layer === 'workspace' && (
              <>
                {currentRoute.unit && (
                  <>
                    <span className="text-slate-500 font-mono">/</span>
                    <Link
                      href={getUnitPath(currentRoute.unit.id)}
                      className="text-slate-300 hover:text-white font-medium truncate max-w-[140px]"
                    >
                      {currentRoute.unit.code}
                    </Link>
                  </>
                )}
                <span className="text-slate-500 font-mono">/</span>
                <span className="font-bold text-white truncate max-w-[200px] sm:max-w-xs">
                  {activeMode === 'field'
                    ? '8.3 Electric Fields Sandbox'
                    : activeMode === 'circuit'
                    ? 'Unit 11 Circuit Workbench'
                    : activeMode === 'coulomb'
                    ? '8.1 Electric Charge & Coulomb Force'
                    : activeMode === 'charging82'
                    ? '8.2 Conservation of Charge & Charging'
                    : activeMode === 'distributions84'
                    ? '8.4 Electric Fields of Charge Distributions'
                    : activeMode === 'flux85'
                    ? '8.5 Electric Flux'
                    : activeMode === 'gauss86'
                    ? '8.6 Gauss’s Law'
                    : activeMode === 'potential91'
                    ? '9.1 Electric Potential Energy'
                    : activeMode === 'potential92'
                    ? '9.2 Electric Potential'
                    : activeMode === 'energy93'
                    ? '9.3 Conservation of Electric Energy'
                    : activeMode === 'conductors101'
                    ? '10.1 Electrostatics with Conductors'
                    : activeMode === 'redistribution102'
                    ? '10.2 Redistribution of Charge'
                    : activeMode === 'capacitors103'
                    ? '10.3 Capacitors'
                    : activeMode === 'dielectrics104'
                    ? '10.4 Dielectrics'
                    : activeMode === 'current111'
                    ? '11.1 Electric Current'
                    : activeMode === 'circuits112'
                    ? '11.2 Simple Circuits'
                    : activeMode === 'resistance113'
                    ? "11.3 Resistance, Resistivity, and Ohm's Law"
                    : activeMode === 'power114'
                    ? '11.4 Electric Power'
                    : activeMode === 'compound115'
                    ? '11.5 Compound Direct Current Circuits'
                    : activeMode === 'loop116'
                    ? "11.6 Kirchhoff's Loop Rule"
                    : activeMode === 'junction117'
                    ? "11.7 Kirchhoff's Junction Rule"
                    : activeMode === 'rc118'
                    ? '11.8 Resistor-Capacitor (RC) Circuits'
                    : activeMode === 'mag121'
                    ? '12.1 Magnetic Fields'
                    : activeMode === 'mag122'
                    ? '12.2 Magnetism and Moving Charges'
                    : activeMode === 'mag123'
                    ? '12.3 Current-Carrying Wires & Biot-Savart Law'
                    : activeMode === 'mag124'
                    ? '12.4 Ampère’s Law'
                    : activeMode === 'flux131'
                    ? '13.1 Magnetic Flux'
                    : activeMode === 'induct132'
                    ? '13.2 Electromagnetic Induction'
                    : activeMode === 'force133'
                    ? '13.3 Induced Currents and Magnetic Forces'
                    : activeMode === 'induct134'
                    ? '13.4 Inductance'
                    : activeMode === 'lr135'
                    ? '13.5 Circuits with Resistors and Inductors (LR Circuits)'
                    : activeMode === 'lc136'
                    ? '13.6 Circuits with Capacitors and Inductors (LC Circuits)'
                    : activeMode === 'vectors'
                    ? '1.1 Scalars and Vectors'
                    : activeMode === 'kinematics12'
                    ? '1.2 Displacement, Velocity & Acceleration'
                    : activeMode === 'relative14'
                    ? '1.4 Reference Frames & Relative Motion'
                    : activeMode === 'motion15'
                    ? '1.5 Motion in Two or Three Dimensions'
                    : activeMode === 'systems21'
                    ? '2.1 Systems and Center of Mass'
                    : activeMode === 'forces22'
                    ? '2.2 Forces and Free-Body Diagrams'
                    : activeMode === 'newton23'
                    ? '2.3 Newton’s Third Law'
                    : activeMode === 'newton24'
                    ? '2.4 Newton’s First Law'
                    : activeMode === 'newton25'
                    ? '2.5 Newton’s Second Law'
                    : activeMode === 'gravity26'
                    ? '2.6 Gravitational Force'
                    : activeMode === 'friction27'
                    ? '2.7 Kinetic and Static Friction'
                    : activeMode === 'springs28'
                    ? '2.8 Spring Forces'
                    : activeMode === 'resistive29'
                    ? '2.9 Resistive Forces'
                    : activeMode === 'circular210'
                    ? '2.10 Circular Motion'
                    : activeMode === 'kinetic31'
                    ? '3.1 Translational Kinetic Energy'
                    : activeMode === 'work32'
                    ? '3.2 Work'
                    : activeMode === 'potential33'
                    ? '3.3 Potential Energy'
                    : activeMode === 'conservation34'
                    ? '3.4 Conservation of Energy'
                    : activeMode === 'power35'
                    ? '3.5 Power'
                    : activeMode === 'momentum41'
                    ? '4.1 Linear Momentum'
                    : activeMode === 'impulse42'
                    ? '4.2 Change in Momentum and Impulse'
                    : activeMode === 'conservation43'
                    ? '4.3 Conservation of Linear Momentum'
                    : activeMode === 'collisions44'
                    ? '4.4 Elastic and Inelastic Collisions'
                    : activeMode === 'rotkin51'
                    ? '5.1 Rotational Kinematics'
                    : activeMode === 'linrot52'
                    ? '5.2 Connecting Linear and Rotational Motion'
                    : activeMode === 'torque53'
                    ? '5.3 Torque'
                    : activeMode === 'inertia54'
                    ? '5.4 Rotational Inertia'
                    : activeMode === 'roteq55'
                    ? '5.5 Rotational Equilibrium & Newton’s 1st Law'
                    : activeMode === 'rotdyn56'
                    ? '5.6 Newton’s Second Law in Rotational Form'
                    : activeMode === 'rotke61'
                    ? '6.1 Rotational Kinetic Energy'
                    : activeMode === 'torquework62'
                    ? '6.2 Torque and Work'
                    : activeMode === 'angmom63'
                    ? '6.3 Angular Momentum and Angular Impulse'
                    : activeMode === 'angcons64'
                    ? '6.4 Conservation of Angular Momentum'
                    : activeMode === 'rolling65'
                    ? '6.5 Rolling'
                    : activeMode === 'orbits66'
                    ? '6.6 Motion of Orbiting Satellites'
                    : activeMode === 'shm71'
                    ? '7.1 Defining Simple Harmonic Motion (SHM)'
                    : activeMode === 'shm72'
                    ? '7.2 Frequency and Period of SHM'
                    : activeMode === 'shm73'
                    ? '7.3 Representing and Analyzing SHM'
                    : activeMode === 'shm74'
                    ? '7.4 Energy of Simple Harmonic Oscillators'
                    : activeMode === 'shm75'
                    ? '7.5 Simple and Physical Pendulums'
                    : '1.3 Projectile & Drag Ballistics'}
                </span>
              </>
            )}

            {currentRoute.layer === 'slot-detail' && (
              <>
                <span className="text-slate-500 font-mono">/</span>
                <span className="font-bold text-white truncate max-w-[240px]">
                  {currentRoute.slot.code}. {currentRoute.slot.title}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* FLOATING RIGHT CONTEXTUAL ACTIONS & ACCOUNT POD (NO TOP BAR!)             */}
      {/* ========================================================================= */}
      <div
        className={`fixed top-4 right-4 z-40 flex items-center gap-2 transition-all duration-300 ${
          (currentRoute.layer === 'catalog' || currentRoute.layer === 'unit') && !isHeaderVisible
            ? 'opacity-0 -translate-y-8 pointer-events-none'
            : 'opacity-100 translate-y-0'
        }`}
      >
        <div
          data-testid="top-nav-right-pod"
          className={`backdrop-blur-xl border rounded-2xl p-1.5 shadow-2xl flex items-center space-x-1.5 transition-colors duration-300 ${
            unitBarPalette
              ? unitBarPalette.topBarContainerClass
              : isCurrentMechanics
              ? 'bg-[#040e0b]/90 border-emerald-500/25'
              : 'bg-[#080e1e]/85 border-white/10'
          }`}
        >
          {currentRoute.layer === 'workspace' && (
            <>
              {/* 3D / 2D Camera Toggle (Synchronized with current simulation) */}
              {(() => {
                const is3DDisabled =
                  activeMode === 'coulomb' ||
                  (activeMode === 'vectors' && vectorsSubMode === 'sign_1d');
                const is3DActive =
                  !is3DDisabled &&
                  (activeMode === 'projectile'
                    ? projectileViewMode === '3d'
                    : activeMode === 'vectors'
                    ? vectorsViewMode === '3d'
                    : activeMode === 'kinematics12'
                    ? kinematics12ViewMode === '3d'
                    : activeMode === 'relative14'
                    ? relative14ViewMode === '3d'
                    : activeMode === 'motion15'
                    ? motion15ViewMode === '3d'
                    : activeMode === 'systems21'
                    ? systems21ViewMode === '3d'
                    : activeMode === 'forces22'
                    ? forces22ViewMode === '3d'
                    : activeMode === 'newton23'
                    ? newton23ViewMode === '3d'
                    : activeMode === 'newton24'
                    ? newton24ViewMode === '3d'
                    : activeMode === 'newton25'
                    ? newton25ViewMode === '3d'
                    : activeMode === 'gravity26'
                    ? gravity26ViewMode === '3d'
                    : activeMode === 'friction27'
                    ? friction27ViewMode === '3d'
                    : activeMode === 'springs28'
                    ? springs28ViewMode === '3d'
                    : activeMode === 'resistive29'
                    ? resistive29ViewMode === '3d'
                    : activeMode === 'circular210'
                    ? circular210ViewMode === '3d'
                    : activeMode === 'kinetic31'
                    ? kinetic31ViewMode === '3d'
                    : activeMode === 'work32'
                    ? work32ViewMode === '3d'
                    : activeMode === 'potential33'
                    ? potential33ViewMode === '3d'
                    : activeMode === 'conservation34'
                    ? conservation34ViewMode === '3d'
                    : activeMode === 'power35'
                    ? power35ViewMode === '3d'
                    : activeMode === 'momentum41'
                    ? momentum41ViewMode === '3d'
                    : activeMode === 'impulse42'
                    ? impulse42ViewMode === '3d'
                    : activeMode === 'conservation43'
                    ? conservation43ViewMode === '3d'
                    : activeMode === 'collisions44'
                    ? collisions44ViewMode === '3d'
                    : activeMode === 'rotkin51'
                    ? rotkin51ViewMode === '3d'
                    : activeMode === 'linrot52'
                    ? linrot52ViewMode === '3d'
                    : activeMode === 'torque53'
                    ? torque53ViewMode === '3d'
                    : activeMode === 'inertia54'
                    ? inertia54ViewMode === '3d'
                    : activeMode === 'roteq55'
                    ? roteq55ViewMode === '3d'
                    : activeMode === 'rotdyn56'
                    ? rotdyn56ViewMode === '3d'
                    : activeMode === 'rotke61'
                    ? rotke61ViewMode === '3d'
                    : activeMode === 'torquework62'
                    ? torquework62ViewMode === '3d'
                    : activeMode === 'angmom63'
                    ? angmom63ViewMode === '3d'
                    : activeMode === 'angcons64'
                    ? angcons64ViewMode === '3d'
                    : activeMode === 'rolling65'
                    ? rolling65ViewMode === '3d'
                    : activeMode === 'orbits66'
                    ? orbits66ViewMode === '3d'
                    : activeMode === 'shm71'
                    ? shm71ViewMode === '3d'
                    : activeMode === 'shm72'
                    ? shm72ViewMode === '3d'
                    : activeMode === 'shm73'
                    ? shm73ViewMode === '3d'
                    : activeMode === 'shm74'
                    ? shm74ViewMode === '3d'
                    : activeMode === 'shm75'
                    ? shm75ViewMode === '3d'
                    : activeMode === 'charging82'
                    ? charging82ViewMode === '3d'
                    : activeMode === 'distributions84'
                    ? distributions84ViewMode === '3d'
                    : activeMode === 'flux85'
                    ? flux85ViewMode === '3d'
                    : activeMode === 'gauss86'
                    ? gauss86ViewMode === '3d'
                    : activeMode === 'potential91'
                    ? potential91ViewMode === '3d'
                    : activeMode === 'potential92'
                    ? potential92ViewMode === '3d'
                    : activeMode === 'energy93'
                    ? energy93ViewMode === '3d'
                    : activeMode === 'conductors101'
                    ? conductors101ViewMode === '3d'
                    : activeMode === 'redistribution102'
                    ? redistribution102ViewMode === '3d'
                    : activeMode === 'capacitors103'
                    ? capacitors103ViewMode === '3d'
                    : activeMode === 'dielectrics104'
                    ? dielectrics104ViewMode === '3d'
                    : activeMode === 'current111'
                    ? current111ViewMode === '3d'
                    : activeMode === 'circuits112'
                    ? circuits112ViewMode === '3d'
                    : activeMode === 'resistance113'
                    ? resistance113ViewMode === '3d'
                    : activeMode === 'power114'
                    ? power114ViewMode === '3d'
                    : activeMode === 'compound115'
                    ? compound115ViewMode === '3d'
                    : activeMode === 'loop116'
                    ? loop116ViewMode === '3d'
                    : activeMode === 'junction117'
                    ? junction117ViewMode === '3d'
                    : activeMode === 'rc118'
                    ? rc118ViewMode === '3d'
                    : activeMode === 'mag121'
                    ? mag121ViewMode === '3d'
                    : activeMode === 'mag122'
                    ? mag122ViewMode === '3d'
                    : activeMode === 'mag123'
                    ? mag123ViewMode === '3d'
                    : activeMode === 'mag124'
                    ? mag124ViewMode === '3d'
                    : activeMode === 'flux131'
                    ? flux131ViewMode === '3d'
                    : activeMode === 'induct132'
                    ? induct132ViewMode === '3d'
                    : activeMode === 'force133'
                    ? force133ViewMode === '3d'
                    : activeMode === 'induct134'
                    ? induct134ViewMode === '3d'
                    : activeMode === 'lr135'
                    ? lr135ViewMode === '3d'
                    : activeMode === 'lc136'
                    ? lc136ViewMode === '3d'
                    : (activeMode === 'field' ? fieldControls.viewMode : circuitControls.viewMode) === '3d');
                const is2DActive = is3DDisabled || !is3DActive;

                return (
                  <div className="hidden md:flex items-center bg-[#050811] p-0.5 rounded-xl border border-white/10 text-[11px]">
                    <button
                      disabled={is3DDisabled}
                      onClick={() => {
                        if (is3DDisabled) return;
                        if (activeMode === 'field')
                          setFieldControls(prev => ({ ...prev, viewMode: '3d' }));
                        else if (activeMode === 'circuit')
                          setCircuitControls(prev => ({ ...prev, viewMode: '3d' }));
                        else if (activeMode === 'vectors')
                          setVectorsViewMode('3d');
                        else if (activeMode === 'kinematics12')
                          setKinematics12ViewMode('3d');
                        else if (activeMode === 'relative14')
                          setRelative14ViewMode('3d');
                        else if (activeMode === 'motion15')
                          setMotion15ViewMode('3d');
                        else if (activeMode === 'systems21')
                          setSystems21ViewMode('3d');
                        else if (activeMode === 'forces22')
                          setForces22ViewMode('3d');
                        else if (activeMode === 'newton23')
                          setNewton23ViewMode('3d');
                        else if (activeMode === 'newton24')
                          setNewton24ViewMode('3d');
                        else if (activeMode === 'newton25')
                          setNewton25ViewMode('3d');
                        else if (activeMode === 'gravity26')
                          setGravity26ViewMode('3d');
                        else if (activeMode === 'friction27')
                          setFriction27ViewMode('3d');
                        else if (activeMode === 'springs28')
                          setSprings28ViewMode('3d');
                        else if (activeMode === 'resistive29')
                          setResistive29ViewMode('3d');
                        else if (activeMode === 'circular210')
                          setCircular210ViewMode('3d');
                        else if (activeMode === 'kinetic31')
                          setKinetic31ViewMode('3d');
                        else if (activeMode === 'work32')
                          setWork32ViewMode('3d');
                        else if (activeMode === 'potential33')
                          setPotential33ViewMode('3d');
                        else if (activeMode === 'conservation34')
                          setConservation34ViewMode('3d');
                        else if (activeMode === 'power35')
                          setPower35ViewMode('3d');
                        else if (activeMode === 'momentum41')
                          setMomentum41ViewMode('3d');
                        else if (activeMode === 'impulse42')
                          setImpulse42ViewMode('3d');
                        else if (activeMode === 'conservation43')
                          setConservation43ViewMode('3d');
                        else if (activeMode === 'collisions44')
                          setCollisions44ViewMode('3d');
                        else if (activeMode === 'rotkin51')
                          setRotkin51ViewMode('3d');
                        else if (activeMode === 'linrot52')
                          setLinrot52ViewMode('3d');
                        else if (activeMode === 'torque53')
                          setTorque53ViewMode('3d');
                        else if (activeMode === 'inertia54')
                          setInertia54ViewMode('3d');
                        else if (activeMode === 'roteq55')
                          setRoteq55ViewMode('3d');
                        else if (activeMode === 'rotdyn56')
                          setRotdyn56ViewMode('3d');
                        else if (activeMode === 'rotke61')
                          setRotke61ViewMode('3d');
                        else if (activeMode === 'torquework62')
                          setTorquework62ViewMode('3d');
                        else if (activeMode === 'angmom63')
                          setAngmom63ViewMode('3d');
                        else if (activeMode === 'angcons64')
                          setAngcons64ViewMode('3d');
                        else if (activeMode === 'rolling65')
                          setRolling65ViewMode('3d');
                        else if (activeMode === 'orbits66')
                          setOrbits66ViewMode('3d');
                        else if (activeMode === 'shm71')
                          setShm71ViewMode('3d');
                        else if (activeMode === 'shm72')
                          setShm72ViewMode('3d');
                        else if (activeMode === 'shm73')
                          setShm73ViewMode('3d');
                        else if (activeMode === 'shm74')
                          setShm74ViewMode('3d');
                        else if (activeMode === 'shm75')
                          setShm75ViewMode('3d');
                        else if (activeMode === 'charging82')
                          setCharging82ViewMode('3d');
                        else if (activeMode === 'distributions84')
                          setDistributions84ViewMode('3d');
                        else if (activeMode === 'flux85')
                          setFlux85ViewMode('3d');
                        else if (activeMode === 'gauss86')
                          setGauss86ViewMode('3d');
                        else if (activeMode === 'potential91')
                          setPotential91ViewMode('3d');
                        else if (activeMode === 'potential92')
                          setPotential92ViewMode('3d');
                        else if (activeMode === 'energy93')
                          setEnergy93ViewMode('3d');
                        else if (activeMode === 'conductors101')
                          setConductors101ViewMode('3d');
                        else if (activeMode === 'redistribution102')
                          setRedistribution102ViewMode('3d');
                        else if (activeMode === 'capacitors103')
                          setCapacitors103ViewMode('3d');
                        else if (activeMode === 'dielectrics104')
                          setDielectrics104ViewMode('3d');
                        else if (activeMode === 'current111')
                          setCurrent111ViewMode('3d');
                        else if (activeMode === 'circuits112')
                          setCircuits112ViewMode('3d');
                        else if (activeMode === 'resistance113')
                          setResistance113ViewMode('3d');
                        else if (activeMode === 'power114')
                          setPower114ViewMode('3d');
                        else if (activeMode === 'compound115')
                          setCompound115ViewMode('3d');
                        else if (activeMode === 'loop116')
                          setLoop116ViewMode('3d');
                        else if (activeMode === 'junction117')
                          setJunction117ViewMode('3d');
                        else if (activeMode === 'rc118')
                          setRc118ViewMode('3d');
                        else if (activeMode === 'mag121')
                          setMag121ViewMode('3d');
                        else if (activeMode === 'mag122')
                          setMag122ViewMode('3d');
                        else if (activeMode === 'mag123')
                          setMag123ViewMode('3d');
                        else if (activeMode === 'mag124')
                          setMag124ViewMode('3d');
                        else if (activeMode === 'flux131')
                          setFlux131ViewMode('3d');
                        else if (activeMode === 'induct132')
                          setInduct132ViewMode('3d');
                        else if (activeMode === 'force133')
                          setForce133ViewMode('3d');
                        else if (activeMode === 'induct134')
                          setInduct134ViewMode('3d');
                        else if (activeMode === 'lr135')
                          setLr135ViewMode('3d');
                        else if (activeMode === 'lc136')
                          setLc136ViewMode('3d');
                        else
                          setProjectileViewMode('3d');
                      }}
                      className={`px-2.5 py-1 rounded-lg font-medium transition ${
                        is3DDisabled
                          ? 'text-slate-600 bg-white/[0.02] cursor-not-allowed opacity-45'
                          : is3DActive
                          ? isCurrentMechanics
                            ? 'bg-emerald-400 text-slate-950 font-bold shadow-lg shadow-emerald-500/20'
                            : 'bg-sky-400 text-slate-950 font-bold shadow-lg shadow-sky-500/20'
                          : 'text-slate-400 hover:text-white'
                      }`}
                      title={
                        activeMode === 'coulomb'
                          ? 'Topic 8.1 Workbench is a 2D simulation'
                          : activeMode === 'vectors' && vectorsSubMode === 'sign_1d'
                          ? '1D Signs (±) mode is a linear 1D/2D axis (3D disabled)'
                          : '3D Perspective View'
                      }
                    >
                      3D
                    </button>
                    <button
                      onClick={() => {
                        if (activeMode === 'field')
                          setFieldControls(prev => ({ ...prev, viewMode: 'top' }));
                        else if (activeMode === 'circuit')
                          setCircuitControls(prev => ({ ...prev, viewMode: 'top' }));
                        else if (activeMode === 'vectors')
                          setVectorsViewMode('2d');
                        else if (activeMode === 'kinematics12')
                          setKinematics12ViewMode('2d');
                        else if (activeMode === 'relative14')
                          setRelative14ViewMode('2d');
                        else if (activeMode === 'motion15')
                          setMotion15ViewMode('2d');
                        else if (activeMode === 'systems21')
                          setSystems21ViewMode('2d');
                        else if (activeMode === 'forces22')
                          setForces22ViewMode('2d');
                        else if (activeMode === 'newton23')
                          setNewton23ViewMode('2d');
                        else if (activeMode === 'newton24')
                          setNewton24ViewMode('2d');
                        else if (activeMode === 'newton25')
                          setNewton25ViewMode('2d');
                        else if (activeMode === 'gravity26')
                          setGravity26ViewMode('2d');
                        else if (activeMode === 'friction27')
                          setFriction27ViewMode('2d');
                        else if (activeMode === 'springs28')
                          setSprings28ViewMode('2d');
                        else if (activeMode === 'resistive29')
                          setResistive29ViewMode('2d');
                        else if (activeMode === 'circular210')
                          setCircular210ViewMode('2d');
                        else if (activeMode === 'kinetic31')
                          setKinetic31ViewMode('2d');
                        else if (activeMode === 'work32')
                          setWork32ViewMode('2d');
                        else if (activeMode === 'potential33')
                          setPotential33ViewMode('2d');
                        else if (activeMode === 'conservation34')
                          setConservation34ViewMode('2d');
                        else if (activeMode === 'power35')
                          setPower35ViewMode('2d');
                        else if (activeMode === 'momentum41')
                          setMomentum41ViewMode('2d');
                        else if (activeMode === 'impulse42')
                          setImpulse42ViewMode('2d');
                        else if (activeMode === 'conservation43')
                          setConservation43ViewMode('2d');
                        else if (activeMode === 'collisions44')
                          setCollisions44ViewMode('2d');
                        else if (activeMode === 'rotkin51')
                          setRotkin51ViewMode('2d');
                        else if (activeMode === 'linrot52')
                          setLinrot52ViewMode('2d');
                        else if (activeMode === 'torque53')
                          setTorque53ViewMode('2d');
                        else if (activeMode === 'inertia54')
                          setInertia54ViewMode('2d');
                        else if (activeMode === 'roteq55')
                          setRoteq55ViewMode('2d');
                        else if (activeMode === 'rotdyn56')
                          setRotdyn56ViewMode('2d');
                        else if (activeMode === 'rotke61')
                          setRotke61ViewMode('2d');
                        else if (activeMode === 'torquework62')
                          setTorquework62ViewMode('2d');
                        else if (activeMode === 'angmom63')
                          setAngmom63ViewMode('2d');
                        else if (activeMode === 'angcons64')
                          setAngcons64ViewMode('2d');
                        else if (activeMode === 'rolling65')
                          setRolling65ViewMode('2d');
                        else if (activeMode === 'orbits66')
                          setOrbits66ViewMode('2d');
                        else if (activeMode === 'shm71')
                          setShm71ViewMode('2d');
                        else if (activeMode === 'shm72')
                          setShm72ViewMode('2d');
                        else if (activeMode === 'shm73')
                          setShm73ViewMode('2d');
                        else if (activeMode === 'shm74')
                          setShm74ViewMode('2d');
                        else if (activeMode === 'shm75')
                          setShm75ViewMode('2d');
                        else if (activeMode === 'charging82')
                          setCharging82ViewMode('2d');
                        else if (activeMode === 'distributions84')
                          setDistributions84ViewMode('2d');
                        else if (activeMode === 'flux85')
                          setFlux85ViewMode('2d');
                        else if (activeMode === 'gauss86')
                          setGauss86ViewMode('2d');
                        else if (activeMode === 'potential91')
                          setPotential91ViewMode('2d');
                        else if (activeMode === 'potential92')
                          setPotential92ViewMode('2d');
                        else if (activeMode === 'energy93')
                          setEnergy93ViewMode('2d');
                        else if (activeMode === 'conductors101')
                          setConductors101ViewMode('2d');
                        else if (activeMode === 'redistribution102')
                          setRedistribution102ViewMode('2d');
                        else if (activeMode === 'capacitors103')
                          setCapacitors103ViewMode('2d');
                        else if (activeMode === 'dielectrics104')
                          setDielectrics104ViewMode('2d');
                        else if (activeMode === 'current111')
                          setCurrent111ViewMode('2d');
                        else if (activeMode === 'circuits112')
                          setCircuits112ViewMode('2d');
                        else if (activeMode === 'resistance113')
                          setResistance113ViewMode('2d');
                        else if (activeMode === 'power114')
                          setPower114ViewMode('2d');
                        else if (activeMode === 'compound115')
                          setCompound115ViewMode('2d');
                        else if (activeMode === 'loop116')
                          setLoop116ViewMode('2d');
                        else if (activeMode === 'junction117')
                          setJunction117ViewMode('2d');
                        else if (activeMode === 'rc118')
                          setRc118ViewMode('2d');
                        else if (activeMode === 'mag121')
                          setMag121ViewMode('2d');
                        else if (activeMode === 'mag122')
                          setMag122ViewMode('2d');
                        else if (activeMode === 'mag123')
                          setMag123ViewMode('2d');
                        else if (activeMode === 'mag124')
                          setMag124ViewMode('2d');
                        else if (activeMode === 'flux131')
                          setFlux131ViewMode('2d');
                        else if (activeMode === 'induct132')
                          setInduct132ViewMode('2d');
                        else if (activeMode === 'force133')
                          setForce133ViewMode('2d');
                        else if (activeMode === 'induct134')
                          setInduct134ViewMode('2d');
                        else if (activeMode === 'lr135')
                          setLr135ViewMode('2d');
                        else if (activeMode === 'lc136')
                          setLc136ViewMode('2d');
                        else
                          setProjectileViewMode('2d');
                      }}
                      className={`px-2.5 py-1 rounded-lg font-medium transition ${
                        is2DActive
                          ? isCurrentMechanics
                            ? 'bg-emerald-400 text-slate-950 font-bold shadow-lg shadow-emerald-500/20'
                            : 'bg-sky-400 text-slate-950 font-bold shadow-lg shadow-sky-500/20'
                          : 'text-slate-400 hover:text-white'
                      }`}
                      title="2D View"
                    >
                      2D
                    </button>
                  </div>
                );
              })()}
            </>
          )}

          {/* Persistent Saved Scenes Button — Available Everywhere (Catalog, Courses, Units & Simulations) */}
          <button
            onClick={() => setIsSavedScenesOpen(true)}
            className={`px-2.5 py-1.5 rounded-xl border transition flex items-center space-x-1.5 text-xs font-semibold ${
              unitBarPalette
                ? unitBarPalette.topBarButtonClass
                : 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/10'
            }`}
            title="Open Saved Scenes & Shareable Links"
          >
            <FolderOpen
              className={`w-3.5 h-3.5 ${
                unitBarPalette
                  ? unitBarPalette.topBarIconClass
                  : activeCourse === 'mechanics'
                  ? 'text-emerald-400'
                  : 'text-sky-400'
              }`}
            />
            <span className="hidden lg:inline">Saved Scenes</span>
          </button>

          <button
            onClick={() => setIsGuidedLabOpen(true)}
            className={`px-2.5 py-1.5 rounded-xl border transition flex items-center space-x-1.5 text-xs font-semibold ${
              unitBarPalette
                ? unitBarPalette.topBarButtonClass
                : activeCourse === 'mechanics'
                ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30'
                : 'bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border-sky-500/30'
            }`}
            title="Open Guided Lab Report"
          >
            <ClipboardList
              className={`w-3.5 h-3.5 ${
                unitBarPalette
                  ? unitBarPalette.topBarIconClass
                  : activeCourse === 'mechanics'
                  ? 'text-emerald-400'
                  : 'text-sky-400'
              }`}
            />
            <span className="hidden lg:inline">Lab Report</span>
          </button>

          {/* Administrator & Super-Admin Control Panel Button */}
          {isAdminOrSuper && (
            <button
              onClick={() => setIsAdminPanelOpen(true)}
              className={`px-2.5 py-1.5 rounded-xl border transition flex items-center space-x-1.5 text-xs font-semibold ${
                currentUser.role === 'super_admin'
                  ? 'bg-violet-500/20 hover:bg-violet-500/30 text-violet-200 border-violet-500/40'
                  : 'bg-fuchsia-500/15 hover:bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-500/35'
              }`}
              title="Open Administrator Control Panel"
            >
              <Shield
                className={`w-3.5 h-3.5 ${
                  currentUser.role === 'super_admin' ? 'text-violet-300' : 'text-fuchsia-300'
                }`}
              />
              <span className="hidden md:inline">Admin Panel</span>
              {currentUser.role === 'super_admin' && pendingAdminRequestCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-black text-[10px] font-bold leading-none">
                  {pendingAdminRequestCount}
                </span>
              )}
            </button>
          )}

          {/* Class Administration & Gradebook Button - ONLY for logged-in Instructor */}
          {isLoggedIn && currentUser.role === 'instructor' && (
            <button
              onClick={() => setIsTeacherDashboardOpen(true)}
              className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition flex items-center space-x-1.5 text-xs font-semibold"
              title="Open Teacher Class Roster, Student Management & Gradebook"
            >
              <Users className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden md:inline">
                Class Panel ({classStudents.length})
              </span>
            </button>
          )}

          {/* Account Settings Button - for logged-in Students */}
          {isLoggedIn && currentUser.role === 'student' && (
            <button
              onClick={() => setIsStudentAccountModalOpen(true)}
              className={`px-2.5 py-1.5 rounded-xl border transition flex items-center space-x-1.5 text-xs font-semibold ${
                unitBarPalette
                  ? unitBarPalette.topBarButtonClass
                  : activeCourse === 'mechanics'
                  ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30'
                  : 'bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border-cyan-500/30'
              }`}
              title="Manage account profile, change password, reset progress, or delete account"
            >
              <User
                className={`w-3.5 h-3.5 ${
                  unitBarPalette
                    ? unitBarPalette.topBarIconClass
                    : activeCourse === 'mechanics'
                    ? 'text-emerald-400'
                    : 'text-cyan-400'
                }`}
              />
              <span className="hidden md:inline">My Account</span>
            </button>
          )}

          <button
            onClick={() => setIsTheoryOpen(true)}
            className={`p-2 rounded-xl border transition text-xs ${
              unitBarPalette
                ? unitBarPalette.topBarButtonClass
                : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border-white/10'
            }`}
            title={
              activeUnitCourse === 'mechanics'
                ? 'AP Physics C: Mechanics Formula Sheet'
                : 'AP Physics C: Electricity & Magnetism Formula Sheet'
            }
          >
            <BookOpen
              className={`w-3.5 h-3.5 ${
                unitBarPalette
                  ? unitBarPalette.topBarIconClass
                  : activeCourse === 'mechanics'
                  ? 'text-emerald-400'
                  : 'text-sky-400'
              }`}
            />
          </button>

          <div className="h-5 w-px bg-white/10 mx-0.5" />

          <UserRoleBar
            currentUser={currentUser}
            isLoggedIn={isLoggedIn}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onLogout={handleLogout}
            onOpenAccountModal={() => setIsStudentAccountModalOpen(true)}
            onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
            onOpenTeacherPanel={() => setIsTeacherDashboardOpen(true)}
            pendingAdminRequestCount={pendingAdminRequestCount}
            course={activeUnitCourse}
            isUnitSelectionTheme={isCatalogThemeLayer}
          />
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed ${
            currentRoute.layer === 'workspace' &&
            (currentRoute.mode === 'friction27' || currentRoute.mode === 'springs28' || currentRoute.mode === 'resistive29' || currentRoute.mode === 'circular210' || currentRoute.mode === 'kinetic31' || currentRoute.mode === 'work32' || currentRoute.mode === 'potential33' || currentRoute.mode === 'conservation34' || currentRoute.mode === 'power35' || currentRoute.mode === 'momentum41' || currentRoute.mode === 'impulse42' || currentRoute.mode === 'conservation43' || currentRoute.mode === 'collisions44' || currentRoute.mode === 'rotkin51' || currentRoute.mode === 'linrot52' || currentRoute.mode === 'torque53' || currentRoute.mode === 'inertia54' || currentRoute.mode === 'roteq55' || currentRoute.mode === 'rotdyn56' || currentRoute.mode === 'rotke61' || currentRoute.mode === 'torquework62' || currentRoute.mode === 'angmom63' || currentRoute.mode === 'angcons64' || currentRoute.mode === 'rolling65' || currentRoute.mode === 'orbits66' || currentRoute.mode === 'shm71' || currentRoute.mode === 'shm72' || currentRoute.mode === 'shm73' || currentRoute.mode === 'shm74' || currentRoute.mode === 'shm75' || currentRoute.mode === 'potential91' || currentRoute.mode === 'potential92' || currentRoute.mode === 'energy93' || currentRoute.mode === 'conductors101' || currentRoute.mode === 'redistribution102' || currentRoute.mode === 'capacitors103' || currentRoute.mode === 'dielectrics104' || currentRoute.mode === 'current111' || currentRoute.mode === 'circuits112' || currentRoute.mode === 'resistance113' || currentRoute.mode === 'power114' || currentRoute.mode === 'compound115' || currentRoute.mode === 'loop116' || currentRoute.mode === 'junction117' || currentRoute.mode === 'rc118' || currentRoute.mode === 'mag121' || currentRoute.mode === 'mag122' || currentRoute.mode === 'mag123' || currentRoute.mode === 'mag124' || currentRoute.mode === 'flux131' || currentRoute.mode === 'induct132' || currentRoute.mode === 'force133' || currentRoute.mode === 'induct134' || currentRoute.mode === 'lr135' || currentRoute.mode === 'lc136')
              ? 'bottom-20'
              : 'bottom-6'
          } left-1/2 -translate-x-1/2 z-50 backdrop-blur-xl text-xs py-2.5 px-4 rounded-xl shadow-2xl transition-all duration-300 ${
            activeCourse === 'mechanics'
              ? 'bg-[#040e0b]/95 border border-emerald-400/40 text-emerald-200'
              : 'bg-[#080e1e]/95 border border-sky-400/40 text-sky-200'
          }`}
        >
          {toastMessage}
        </div>
      )}

      {/* ========================================================================= */}
      {/* LAYER 0: SCROLLABLE FIRST PAGE UNIT SELECTION CATALOG                     */}
      {/* ========================================================================= */}
      {currentRoute.layer === 'catalog' && (
        <ModelCatalogPortal
          activeCourse={activeCourse}
          onChangeCourse={course => navigateTo({ layer: 'catalog', course })}
          onHeaderVisibilityChange={setIsHeaderVisible}
          onSelectUnit={handleSelectUnit}
          onOpenClassroom={() => {
            if (currentUser.role === 'instructor') {
              setIsTeacherDashboardOpen(true);
            } else if (isAdminOrSuper) {
              setIsAdminPanelOpen(true);
            } else if (isGuest) {
              setIsAuthModalOpen(true);
            } else {
              setIsStudentAccountModalOpen(true);
            }
          }}
          onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          onOpenStudentAccount={() => {
            if (isGuest) setIsAuthModalOpen(true);
            else setIsStudentAccountModalOpen(true);
          }}
          onOpenSavedScenes={() => setIsSavedScenesOpen(true)}
          onOpenGuidedLab={() => setIsGuidedLabOpen(true)}
          onOpenTheory={() => setIsTheoryOpen(true)}
          currentUser={currentUser}
          studentCount={classStudents.length}
          submissionCount={teacherSubmissions.length}
        />
      )}

      {/* ========================================================================= */}
      {/* LAYER 1: UNIT SUBTOPICS & SIMULATION SELECTION PAGE                       */}
      {/* ========================================================================= */}
      {currentRoute.layer === 'unit' && (() => {
        const unit = currentRoute.unit;
        const unitCourse = unit.course === 'mechanics' ? 'mechanics' : 'em';
        const unitPalette = getUnitThemePalette(unitCourse);

        return (
          <div
            onScroll={e => {
              const top = e.currentTarget.scrollTop;
              if (top < 50) setIsHeaderVisible(true);
              else if (top > 90) setIsHeaderVisible(false);
            }}
            style={{ backgroundColor: unitPalette.canvasBg }}
            className="w-full h-full overflow-y-auto pt-[82px] pb-16 px-6 sm:px-10 transition-colors duration-300"
          >
            <UnitModelSelectionView
              unit={unit}
              onBack={() => navigateTo({ layer: 'catalog', course: unit.course })}
              onSelectModel={sim => handleSelectCatalogModel(sim, unit)}
            />
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* LAYER 1A: RESERVED / BLANK CURRICULUM SLOT DETAIL PAGE                    */}
      {/* ========================================================================= */}
      {currentRoute.layer === 'slot-detail' && (
        <div className="w-full h-full overflow-y-auto bg-[#050811] pt-24 pb-20 px-6">
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="p-8 rounded-3xl bg-[#0a1224]/90 border border-white/15 shadow-2xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
                <div className="space-y-1">
                  <div className="text-xs font-mono text-sky-400">
                    MODULE {currentRoute.slot.code} · {currentRoute.slot.unit.toUpperCase()}
                  </div>
                  <h1 className="text-3xl font-extrabold text-white tracking-tight">
                    {currentRoute.slot.title}
                  </h1>
                  <p className="text-sm text-slate-400">{currentRoute.slot.subtitle}</p>
                </div>
                <span className="text-xs font-mono text-amber-300">
                  Under Development
                </span>
              </div>

              <div className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                <button
                  onClick={goBack}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* LAYER 1B: FULL-VIEWPORT 3D SIMULATION WORKSPACE                           */}
      {/* ========================================================================= */}
      {currentRoute.layer === 'workspace' && (
        <main className="relative w-full h-full overflow-hidden">
          {/* Shared Scene Banner + Receiver "Save This Scene" Flow */}
          {sharedScene && !reviewingStudentSnapshot && (() => {
            const sharedBadge = getSimulationBadgeInfo(sharedScene.mode);
            return (
              <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-[#071122]/95 backdrop-blur-xl border border-sky-400/45 px-4 py-2 rounded-2xl flex flex-wrap items-center justify-center gap-3 text-xs text-slate-100 z-30 shadow-2xl max-w-[92vw]">
                <div className="flex items-center gap-2 min-w-0">
                  <Share2 className="w-4 h-4 text-sky-400 shrink-0" />
                  <span className="text-slate-400 hidden sm:inline">Shared Scene:</span>
                  <strong className="text-white truncate max-w-[180px] sm:max-w-[260px]">
                    {sharedScene.title}
                  </strong>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-md font-semibold hidden md:inline ${sharedBadge.badgeClass}`}
                  >
                    {sharedBadge.fullLabel}
                  </span>
                </div>
                <button
                  onClick={handleSaveSharedScene}
                  disabled={isSavingSharedCopy}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 font-bold transition flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 shrink-0"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>
                    {isSavingSharedCopy
                      ? 'Saving Copy…'
                      : isGuest
                      ? 'Sign In & Save This Scene'
                      : 'Save This Scene'}
                  </span>
                </button>
              </div>
            );
          })()}

          {/* Review Mode Banner (if instructor restored a student submission) */}
          {reviewingStudentSnapshot && (
            <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-amber-950/90 backdrop-blur-xl border border-amber-500/50 px-5 py-2.5 rounded-2xl flex items-center gap-4 text-xs text-amber-200 z-30 shadow-2xl">
              <div className="flex items-center space-x-2">
                <Eye className="w-4 h-4 text-amber-400" />
                <span>
                  Inspecting Student 3D Scene:{' '}
                  <strong>{reviewingStudentSnapshot.studentName}</strong>
                </span>
              </div>
              <button
                onClick={handleExitReviewMode}
                className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold transition flex items-center space-x-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Exit Review</span>
              </button>
            </div>
          )}

          {/* Top-Center Active Placement / Tool HUD Banner */}
          {activeMode === 'field' && fieldPlacementMode === 'tracer' && (
            <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 bg-emerald-950/90 backdrop-blur-md border border-emerald-500/60 text-emerald-200 text-xs px-4 py-2 rounded-2xl shadow-2xl flex items-center gap-2.5">
              <Target className="w-4 h-4 text-emerald-400" />
              <span>
                <strong>Cursor Placement Active:</strong> Click anywhere on the 60×60m Cartesian
                grid to deploy test charge at rest (v₀ = 0,{' '}
                {tracerSettings.qMicro >= 0 ? '+' : ''}
                {tracerSettings.qMicro.toFixed(1)} μC)
              </span>
              <button
                onClick={() => setFieldPlacementMode('none')}
                className="ml-2 text-[11px] bg-emerald-800 hover:bg-emerald-700 px-2.5 py-0.5 rounded-lg text-white font-bold"
              >
                Done
              </button>
            </div>
          )}

          {activeMode === 'circuit' && circuitControls.activeTool === 'wire' && (
            <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 bg-sky-950/90 backdrop-blur-md border border-sky-500/60 text-sky-200 text-xs px-4 py-2 rounded-2xl shadow-2xl flex items-center gap-2.5">
              <Cable className="w-4 h-4 text-sky-400" />
              <span>
                <strong>Wire Connection Tool Active:</strong> Select any two circuit elements to
                connect — terminals are sorted out automatically!
              </span>
              <button
                onClick={() => setCircuitControls(prev => ({ ...prev, activeTool: 'select' }))}
                className="ml-2 text-[11px] bg-sky-800 hover:bg-sky-700 px-2.5 py-0.5 rounded-lg text-white font-bold"
              >
                Done
              </button>
            </div>
          )}

          {activeMode === 'circuit' && circuitControls.activeTool === 'cut' && (
            <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 bg-rose-950/90 backdrop-blur-md border border-rose-500/60 text-rose-200 text-xs px-4 py-2 rounded-2xl shadow-2xl flex items-center gap-2.5">
              <Scissors className="w-4 h-4 text-rose-400" />
              <span>
                <strong>Wire Cutter Active:</strong> Click any wire on the table to snip and remove
                it!
              </span>
              <button
                onClick={() => setCircuitControls(prev => ({ ...prev, activeTool: 'select' }))}
                className="ml-2 text-[11px] bg-rose-800 hover:bg-rose-700 px-2.5 py-0.5 rounded-lg text-white font-bold"
              >
                Done
              </button>
            </div>
          )}

          {/* 3D Scene Viewport */}
          <div className="w-full h-full">
            {activeMode === 'field' ? (
              <FieldSandbox
                controlsState={fieldControls}
                onSelectCharge={setSelectedCharge}
                selectedChargeId={selectedCharge?.id ?? null}
                onUpdateTelemetry={handleFieldTelemetryUpdate}
                placementMode={fieldPlacementMode}
                defaultSourceQ={sourceDefaultQ}
                tracerSettings={tracerSettings}
              />
            ) : activeMode === 'circuit' ? (
              <CircuitWorkbench
                controlsState={circuitControls}
                onSelectComponent={setSelectedComponent}
                selectedComponentId={selectedComponent?.id ?? null}
                onUpdateTelemetry={handleCircuitTelemetryUpdate}
                onOscilloscopeSample={handleCircuitScopeSample}
                onToast={showToast}
              />
            ) : activeMode === 'coulomb' ? (
              <CoulombForceWorkbench onToast={showToast} />
            ) : activeMode === 'charging82' ? (
              <ChargeConservation82Workbench
                onToast={showToast}
                externalViewMode={charging82ViewMode}
                onViewModeChange={setCharging82ViewMode}
              />
            ) : activeMode === 'distributions84' ? (
              <ChargeDistributions84Workbench
                onToast={showToast}
                externalViewMode={distributions84ViewMode}
                onViewModeChange={setDistributions84ViewMode}
              />
            ) : activeMode === 'flux85' ? (
              <ElectricFlux85Workbench
                onToast={showToast}
                externalViewMode={flux85ViewMode}
                onViewModeChange={setFlux85ViewMode}
              />
            ) : activeMode === 'gauss86' ? (
              <ElectricGauss86Workbench
                onToast={showToast}
                externalViewMode={gauss86ViewMode}
                onViewModeChange={setGauss86ViewMode}
              />
            ) : activeMode === 'potential91' ? (
              <Potential91Workbench
                onToast={showToast}
                externalViewMode={potential91ViewMode}
                onViewModeChange={setPotential91ViewMode}
              />
            ) : activeMode === 'potential92' ? (
              <Potential92Workbench
                onToast={showToast}
                externalViewMode={potential92ViewMode}
                onViewModeChange={setPotential92ViewMode}
              />
            ) : activeMode === 'energy93' ? (
              <Energy93Workbench
                onToast={showToast}
                externalViewMode={energy93ViewMode}
                onViewModeChange={setEnergy93ViewMode}
              />
            ) : activeMode === 'conductors101' ? (
              <Conductors101Workbench
                onToast={showToast}
                externalViewMode={conductors101ViewMode}
                onViewModeChange={setConductors101ViewMode}
              />
            ) : activeMode === 'redistribution102' ? (
              <Redistribution102Workbench
                onToast={showToast}
                externalViewMode={redistribution102ViewMode}
                onViewModeChange={setRedistribution102ViewMode}
              />
            ) : activeMode === 'capacitors103' ? (
              <Capacitors103Workbench
                onToast={showToast}
                externalViewMode={capacitors103ViewMode}
                onViewModeChange={setCapacitors103ViewMode}
              />
            ) : activeMode === 'dielectrics104' ? (
              <Dielectrics104Workbench
                onToast={showToast}
                externalViewMode={dielectrics104ViewMode}
                onViewModeChange={setDielectrics104ViewMode}
              />
            ) : activeMode === 'current111' ? (
              <Current111Workbench externalViewMode={current111ViewMode} />
            ) : activeMode === 'circuits112' ? (
              <Circuits112Workbench externalViewMode={circuits112ViewMode} />
            ) : activeMode === 'resistance113' ? (
              <Resistance113Workbench externalViewMode={resistance113ViewMode} />
            ) : activeMode === 'power114' ? (
              <Power114Workbench externalViewMode={power114ViewMode} />
            ) : activeMode === 'compound115' ? (
              <Compound115Workbench externalViewMode={compound115ViewMode} />
            ) : activeMode === 'loop116' ? (
              <Loop116Workbench viewMode={loop116ViewMode} onViewModeChange={setLoop116ViewMode} />
            ) : activeMode === 'junction117' ? (
              <Junction117Workbench viewMode={junction117ViewMode} onViewModeChange={setJunction117ViewMode} />
            ) : activeMode === 'rc118' ? (
              <Rc118Workbench viewMode={rc118ViewMode} onViewModeChange={setRc118ViewMode} />
            ) : activeMode === 'mag121' ? (
              <Mag121Workbench viewMode={mag121ViewMode} onViewModeChange={setMag121ViewMode} />
            ) : activeMode === 'mag122' ? (
              <Mag122Workbench externalViewMode={mag122ViewMode} />
            ) : activeMode === 'mag123' ? (
              <Mag123Workbench externalViewMode={mag123ViewMode} />
            ) : activeMode === 'mag124' ? (
              <Mag124Workbench externalViewMode={mag124ViewMode} />
            ) : activeMode === 'flux131' ? (
              <Flux131Workbench externalViewMode={flux131ViewMode} onViewModeChange={setFlux131ViewMode} />
            ) : activeMode === 'induct132' ? (
              <Induct132Workbench externalViewMode={induct132ViewMode} onViewModeChange={setInduct132ViewMode} />
            ) : activeMode === 'force133' ? (
              <Force133Workbench externalViewMode={force133ViewMode} onViewModeChange={setForce133ViewMode} />
            ) : activeMode === 'induct134' ? (
              <Induct134Workbench externalViewMode={induct134ViewMode} onViewModeChange={setInduct134ViewMode} />
            ) : activeMode === 'lr135' ? (
              <Lr135Workbench externalViewMode={lr135ViewMode} onViewModeChange={setLr135ViewMode} />
            ) : activeMode === 'lc136' ? (
              <Lc136Workbench externalViewMode={lc136ViewMode} onViewModeChange={setLc136ViewMode} />
            ) : activeMode === 'vectors' ? (
              <ScalarsVectorsWorkbench
                onToast={showToast}
                externalViewMode={vectorsViewMode}
                onViewModeChange={setVectorsViewMode}
                onSubModeChange={setVectorsSubMode}
              />
            ) : activeMode === 'kinematics12' ? (
              <Kinematics12Workbench
                onToast={showToast}
                externalViewMode={kinematics12ViewMode}
                onViewModeChange={setKinematics12ViewMode}
              />
            ) : activeMode === 'relative14' ? (
              <RelativeMotion14Workbench
                onToast={showToast}
                externalViewMode={relative14ViewMode}
                onViewModeChange={setRelative14ViewMode}
              />
            ) : activeMode === 'motion15' ? (
              <Motion15Workbench
                onToast={showToast}
                externalViewMode={motion15ViewMode}
                onViewModeChange={setMotion15ViewMode}
              />
            ) : activeMode === 'systems21' ? (
              <SystemsCom21Workbench
                onToast={showToast}
                externalViewMode={systems21ViewMode}
                onViewModeChange={setSystems21ViewMode}
              />
            ) : activeMode === 'forces22' ? (
              <ForcesFbd22Workbench
                onToast={showToast}
                externalViewMode={forces22ViewMode}
                onViewModeChange={setForces22ViewMode}
              />
            ) : activeMode === 'newton23' ? (
              <NewtonThirdLaw23Workbench
                onToast={showToast}
                externalViewMode={newton23ViewMode}
                onViewModeChange={setNewton23ViewMode}
              />
            ) : activeMode === 'newton24' ? (
              <NewtonFirstLaw24Workbench
                onToast={showToast}
                externalViewMode={newton24ViewMode}
                onViewModeChange={setNewton24ViewMode}
              />
            ) : activeMode === 'newton25' ? (
              <NewtonSecondLaw25Workbench
                onToast={showToast}
                externalViewMode={newton25ViewMode}
                onViewModeChange={setNewton25ViewMode}
              />
            ) : activeMode === 'gravity26' ? (
              <Gravity26Workbench
                onToast={showToast}
                externalViewMode={gravity26ViewMode}
                onViewModeChange={setGravity26ViewMode}
              />
            ) : activeMode === 'friction27' ? (
              <Friction27Workbench
                onToast={showToast}
                externalViewMode={friction27ViewMode}
                onViewModeChange={setFriction27ViewMode}
              />
            ) : activeMode === 'springs28' ? (
              <Springs28Workbench
                onToast={showToast}
                externalViewMode={springs28ViewMode}
                onViewModeChange={setSprings28ViewMode}
              />
            ) : activeMode === 'resistive29' ? (
              <Resistive29Workbench
                externalViewMode={resistive29ViewMode}
              />
            ) : activeMode === 'circular210' ? (
              <Circular210Workbench
                externalViewMode={circular210ViewMode}
              />
            ) : activeMode === 'kinetic31' ? (
              <KineticEnergy31Workbench
                externalViewMode={kinetic31ViewMode}
                onToast={showToast}
              />
            ) : activeMode === 'work32' ? (
              <Work32Workbench
                externalViewMode={work32ViewMode}
                onToast={showToast}
              />
            ) : activeMode === 'potential33' ? (
              <Potential33Workbench
                externalViewMode={potential33ViewMode}
                onToast={showToast}
              />
            ) : activeMode === 'conservation34' ? (
              <Conservation34Workbench
                externalViewMode={conservation34ViewMode}
                onToast={showToast}
              />
            ) : activeMode === 'power35' ? (
              <Power35Workbench
                externalViewMode={power35ViewMode}
                onViewModeChange={setPower35ViewMode}
              />
            ) : activeMode === 'momentum41' ? (
              <Momentum41Workbench
                externalViewMode={momentum41ViewMode}
                onViewModeChange={setMomentum41ViewMode}
              />
            ) : activeMode === 'impulse42' ? (
              <Impulse42Workbench
                externalViewMode={impulse42ViewMode}
                onToast={showToast}
              />
            ) : activeMode === 'conservation43' ? (
              <Conservation43Workbench
                externalViewMode={conservation43ViewMode}
                onToast={showToast}
              />
            ) : activeMode === 'collisions44' ? (
              <Collisions44Workbench
                externalViewMode={collisions44ViewMode}
                onToast={showToast}
              />
            ) : activeMode === 'rotkin51' ? (
              <RotKin51Workbench
                externalViewMode={rotkin51ViewMode}
              />
            ) : activeMode === 'linrot52' ? (
              <LinRot52Workbench
                externalViewMode={linrot52ViewMode}
              />
            ) : activeMode === 'torque53' ? (
              <Torque53Workbench
                externalViewMode={torque53ViewMode}
              />
            ) : activeMode === 'inertia54' ? (
              <Inertia54Workbench
                externalViewMode={inertia54ViewMode}
              />
            ) : activeMode === 'roteq55' ? (
              <RotEq55Workbench
                externalViewMode={roteq55ViewMode}
              />
            ) : activeMode === 'rotdyn56' ? (
              <RotDyn56Workbench
                externalViewMode={rotdyn56ViewMode}
              />
            ) : activeMode === 'rotke61' ? (
              <RotKe61Workbench
                externalViewMode={rotke61ViewMode}
              />
            ) : activeMode === 'torquework62' ? (
              <TorqueWork62Workbench
                externalViewMode={torquework62ViewMode}
              />
            ) : activeMode === 'angmom63' ? (
              <AngMom63Workbench
                externalViewMode={angmom63ViewMode}
              />
            ) : activeMode === 'angcons64' ? (
              <AngCons64Workbench
                externalViewMode={angcons64ViewMode}
              />
            ) : activeMode === 'rolling65' ? (
              <Rolling65Workbench
                externalViewMode={rolling65ViewMode}
              />
            ) : activeMode === 'orbits66' ? (
              <Orbits66Workbench
                externalViewMode={orbits66ViewMode}
              />
            ) : activeMode === 'shm71' ? (
              <Shm71Workbench
                externalViewMode={shm71ViewMode}
              />
            ) : activeMode === 'shm72' ? (
              <Shm72Workbench
                externalViewMode={shm72ViewMode}
              />
            ) : activeMode === 'shm73' ? (
              <Shm73Workbench
                externalViewMode={shm73ViewMode}
              />
            ) : activeMode === 'shm74' ? (
              <Shm74Workbench
                externalViewMode={shm74ViewMode}
              />
            ) : activeMode === 'shm75' ? (
              <Shm75Workbench
                externalViewMode={shm75ViewMode}
              />
            ) : (
              <ProjectileSandbox
                onToast={showToast}
                externalViewMode={projectileViewMode}
                onViewModeChange={setProjectileViewMode}
              />
            )}
          </div>

          {/* ========================================================================= */}
          {/* FLOATING LEFT SIMULATION PARAMETERS DOCK                                  */}
          {/* ========================================================================= */}
          {(activeMode === 'field' || activeMode === 'circuit') && (
            <div className="absolute top-20 left-4 z-20 w-80 max-h-[calc(100vh-6.5rem)] overflow-y-auto bg-[#080e1e]/85 backdrop-blur-xl border border-white/10 rounded-2xl p-4 flex flex-col space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <Sliders className="w-3.5 h-3.5 text-sky-400" />
                <span className="text-xs font-bold text-white tracking-tight">
                  {activeMode === 'field' ? 'Electrostatic Controls' : 'Workbench Controls'}
                </span>
              </div>
              <button
                onClick={() => setIsLeftPanelCollapsed(prev => !prev)}
                className="text-[11px] text-slate-400 hover:text-white font-mono"
              >
                {isLeftPanelCollapsed ? 'Expand' : 'Minimize'}
              </button>
            </div>

            {!isLeftPanelCollapsed &&
              (activeMode === 'field' ? (
                /* Field Sandbox Controls */
                <>
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-300">
                        Field Topologies
                      </span>
                      <span className="text-[10px] text-sky-400 font-mono">
                        k = 8.99×10⁹ N·m²/C²
                      </span>
                    </div>
                    <select
                      onChange={e => {
                        (window as any).__fieldSandbox?.loadPreset(e.target.value);
                        showToast(`Loaded ${e.target.selectedOptions[0].text}`);
                      }}
                      defaultValue="dipole"
                      className="w-full mt-1.5 bg-[#050811] border border-white/10 text-slate-200 text-xs rounded-xl p-2.5 focus:border-sky-400 focus:outline-none"
                    >
                      <option value="dipole">Preset: Electric Dipole (+q / -q)</option>
                      <option value="quadrupole">Preset: Quadrupole Square</option>
                      <option value="capacitor">Preset: Parallel Plate Capacitor</option>
                      <option value="grounded_plane">Preset: Point near Grounded Plane</option>
                      <option value="repulsion">Preset: Like Charges (Repulsion)</option>
                      <option value="conductor_sphere">8.3.B.1: Charged Conducting Sphere (E_in = 0)</option>
                      <option value="insulator_sphere">8.3.B.2: Charged Insulating Sphere (E_in ≠ 0)</option>
                    </select>
                  </div>

                  {/* Charge Palette & Source Magnitude Controls */}
                  <div className="bg-[#050811]/75 p-3 rounded-xl border border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-white">
                        Source Charges
                      </span>
                      <span className="text-[10px] text-sky-400 font-mono">MAGNITUDE &amp; DROP</span>
                    </div>

                    <div className="space-y-1.5 bg-[#0a1224]/90 p-2.5 rounded-xl border border-white/5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">Deploy Magnitude:</span>
                        <div className="flex items-center space-x-1">
                          <input
                            type="number"
                            min="0.1"
                            max="30"
                            step="0.5"
                            value={sourceDefaultQ}
                            onChange={e =>
                              setSourceDefaultQ(Math.max(0.1, parseFloat(e.target.value) || 0.1))
                            }
                            className="w-16 px-1.5 py-0.5 bg-[#050811] border border-white/10 rounded text-right font-mono font-bold text-sky-300 text-xs focus:border-sky-400 focus:outline-none"
                          />
                          <span className="text-slate-400 font-mono text-[11px]">μC</span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="20"
                        step="0.5"
                        value={sourceDefaultQ}
                        onChange={e => setSourceDefaultQ(parseFloat(e.target.value))}
                        className="w-full accent-sky-400 cursor-pointer"
                      />
                      <div className="flex items-center justify-between gap-1 pt-0.5">
                        {[1, 2.5, 5, 10, 15].map(q => (
                          <button
                            key={q}
                            onClick={() => setSourceDefaultQ(q)}
                            className={`flex-1 py-0.5 text-[10px] rounded font-mono transition ${
                              sourceDefaultQ === q
                                ? 'bg-sky-400 text-slate-950 font-bold'
                                : 'bg-white/5 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {q}μC
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      <button
                        onClick={() => {
                          setFieldPlacementMode(prev =>
                            prev === 'charge_pos' ? 'none' : 'charge_pos'
                          );
                          showToast(
                            `Click Cartesian grid to place +${sourceDefaultQ.toFixed(1)} μC charge`
                          );
                        }}
                        className={`py-2 px-2 border rounded-xl flex items-center justify-center space-x-1.5 transition font-semibold ${
                          fieldPlacementMode === 'charge_pos'
                            ? 'bg-rose-500 text-white border-rose-400 shadow-md'
                            : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/30 text-rose-300'
                        }`}
                      >
                        <span className="text-sm leading-none font-bold">+</span>
                        <span>Drop (+{sourceDefaultQ.toFixed(1)} μC)</span>
                      </button>
                      <button
                        onClick={() => {
                          setFieldPlacementMode(prev =>
                            prev === 'charge_neg' ? 'none' : 'charge_neg'
                          );
                          showToast(
                            `Click Cartesian grid to place -${sourceDefaultQ.toFixed(1)} μC charge`
                          );
                        }}
                        className={`py-2 px-2 border rounded-xl flex items-center justify-center space-x-1.5 transition font-semibold ${
                          fieldPlacementMode === 'charge_neg'
                            ? 'bg-sky-500 text-slate-950 border-sky-400 shadow-md'
                            : 'bg-sky-500/10 hover:bg-sky-500/20 border-sky-500/30 text-sky-300'
                        }`}
                      >
                        <span className="text-sm leading-none font-bold">-</span>
                        <span>Drop (-{sourceDefaultQ.toFixed(1)} μC)</span>
                      </button>
                    </div>
                    <button
                      onClick={() => {
                        (window as any).__fieldSandbox?.clearCharges();
                        showToast('All source charges cleared');
                      }}
                      className="w-full py-1.5 px-2 text-rose-300 hover:text-white bg-rose-500/10 hover:bg-rose-500/20 rounded-xl border border-rose-500/20 transition text-xs"
                    >
                      Clear All Charges
                    </button>
                  </div>

                  {/* Test Charge Deployment (Zero Initial Velocity & Speed-Invariant RK4) */}
                  <div className="bg-[#050811]/75 p-3 rounded-xl border border-white/10 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-[11px]">
                        Test Charge Deployment
                      </span>
                      <span className="text-[10px] text-emerald-400 font-mono">
                        v₀ = 0 · INVARIANT RK4
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        setFieldPlacementMode(prev => (prev === 'tracer' ? 'none' : 'tracer'));
                        showToast(
                          fieldPlacementMode === 'tracer'
                            ? 'Exited cursor drop mode'
                            : 'Cursor Drop Active: Click anywhere on Cartesian grid to place test charge at rest'
                        );
                      }}
                      className={`w-full py-2.5 px-3 rounded-xl border flex items-center justify-center space-x-2 transition font-bold ${
                        fieldPlacementMode === 'tracer'
                          ? 'bg-emerald-400 text-slate-950 border-emerald-300 shadow-lg'
                          : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30'
                      }`}
                    >
                      <Target className="w-4 h-4" />
                      <span>
                        {fieldPlacementMode === 'tracer'
                          ? 'Cancel Cursor Placement'
                          : `Place Test Charge (${
                              tracerSettings.qMicro >= 0 ? '+' : ''
                            }${tracerSettings.qMicro.toFixed(1)} μC)`}
                      </span>
                    </button>

                    <div className="space-y-1.5 bg-[#0a1224]/90 p-2.5 rounded-xl border border-white/5">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Test Charge (q):</span>
                        <div className="flex items-center space-x-1">
                          <input
                            type="number"
                            min="-10"
                            max="10"
                            step="0.1"
                            value={tracerSettings.qMicro}
                            onChange={e =>
                              setTracerSettings(prev => ({
                                ...prev,
                                qMicro: parseFloat(e.target.value) || 0,
                              }))
                            }
                            className="w-16 px-1.5 py-0.5 bg-[#050811] border border-white/10 rounded text-right font-mono font-bold text-emerald-300 text-xs focus:border-emerald-400 focus:outline-none"
                          />
                          <span className="text-slate-400 font-mono text-[11px]">μC</span>
                        </div>
                      </div>

                      <input
                        type="range"
                        min="-5.0"
                        max="5.0"
                        step="0.1"
                        value={tracerSettings.qMicro}
                        onChange={e =>
                          setTracerSettings(prev => ({
                            ...prev,
                            qMicro: parseFloat(e.target.value),
                          }))
                        }
                        className="w-full accent-emerald-400 cursor-pointer"
                      />

                      <div className="flex items-center justify-between gap-1 pt-0.5">
                        {[-1.0, -0.5, 0.2, 0.5, 1.0, 2.0].map(val => (
                          <button
                            key={val}
                            onClick={() => setTracerSettings(prev => ({ ...prev, qMicro: val }))}
                            className={`flex-1 py-0.5 text-[10px] rounded font-mono transition ${
                              tracerSettings.qMicro === val
                                ? 'bg-emerald-400 text-slate-950 font-bold'
                                : 'bg-white/5 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {val > 0 ? `+${val}` : val}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-slate-400">Particle Mass (m):</span>
                        <div className="flex items-center space-x-1">
                          <span className="font-mono text-sky-300 font-bold">
                            {tracerSettings.massMicro}
                          </span>
                          <span className="text-slate-400 text-[10px]">mg</span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="50"
                        step="1"
                        value={tracerSettings.massMicro}
                        onChange={e =>
                          setTracerSettings(prev => ({
                            ...prev,
                            massMicro: parseInt(e.target.value, 10),
                          }))
                        }
                        className="w-full accent-sky-400 cursor-pointer"
                      />

                      <div className="pt-1.5 border-t border-white/10 space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Playback Speed:</span>
                          <span className="font-mono text-sky-400">
                            {tracerSettings.simSpeed.toFixed(1)}x (Path Invariant)
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0.2"
                          max="2.5"
                          step="0.1"
                          value={tracerSettings.simSpeed}
                          onChange={e =>
                            setTracerSettings(prev => ({
                              ...prev,
                              simSpeed: parseFloat(e.target.value),
                            }))
                          }
                          className="w-full accent-sky-400 cursor-pointer"
                        />

                        <div className="flex items-center justify-between pt-0.5">
                          <span className="text-slate-400">Damping / Field Alignment:</span>
                          <span className="font-mono text-sky-400">
                            {tracerSettings.damping === 0
                              ? 'Ballistic'
                              : tracerSettings.damping > 0.3
                              ? 'High Alignment'
                              : 'Balanced'}
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0.0"
                          max="0.5"
                          step="0.02"
                          value={tracerSettings.damping}
                          onChange={e =>
                            setTracerSettings(prev => ({
                              ...prev,
                              damping: parseFloat(e.target.value),
                            }))
                          }
                          className="w-full accent-sky-400 cursor-pointer"
                        />

                        <div className="flex items-center justify-between pt-0.5">
                          <span className="text-slate-300 font-medium">
                            2D Cartesian Plane Lock:
                          </span>
                          <input
                            type="checkbox"
                            checked={tracerSettings.lockToPlane}
                            onChange={e =>
                              setTracerSettings(prev => ({
                                ...prev,
                                lockToPlane: e.target.checked,
                              }))
                            }
                            className="w-3.5 h-3.5 rounded accent-emerald-400"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      <button
                        onClick={() => {
                          (window as any).__fieldSandbox?.fireTracer();
                          showToast('Test charge deployed at rest (v₀ = 0)');
                        }}
                        className="py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition flex items-center justify-center space-x-1"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Deploy (v₀ = 0)</span>
                      </button>
                      <button
                        onClick={() => {
                          (window as any).__fieldSandbox?.clearTracers();
                          showToast('Cleared all particle trails');
                        }}
                        className="py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 font-semibold border border-white/10 transition"
                      >
                        Clear Trails
                      </button>
                    </div>
                  </div>

                  {/* Selected Charge Inspector */}
                  <div className="bg-[#050811]/75 p-3 rounded-xl border border-white/10 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                      <span className="font-bold text-white">
                        {selectedCharge
                          ? `Charge (${selectedCharge.qMicro >= 0 ? '+' : ''}${selectedCharge.qMicro.toFixed(1)} μC)`
                          : 'Inspector: Select a Charge'}
                      </span>
                      {selectedCharge && (
                        <button
                          onClick={() => {
                            (window as any).__fieldSandbox?.deleteSelectedCharge(selectedCharge.id);
                            showToast('Charge deleted');
                          }}
                          className="text-[10px] text-rose-400 hover:text-rose-300 underline"
                        >
                          Delete
                        </button>
                      )}
                    </div>

                    <div
                      className={`space-y-2.5 transition-opacity ${
                        selectedCharge ? 'opacity-100' : 'opacity-40 pointer-events-none'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Magnitude (Q):</span>
                        <div className="flex items-center space-x-1">
                          <input
                            type="number"
                            min="-30"
                            max="30"
                            step="0.5"
                            value={selectedCharge?.qMicro ?? 5}
                            onChange={e => {
                              if (!selectedCharge) return;
                              const val = parseFloat(e.target.value) || 0;
                              const updated = { ...selectedCharge, qMicro: val, q: val * 1e-6 };
                              setSelectedCharge(updated);
                              (window as any).__fieldSandbox?.updateSelectedCharge(updated);
                            }}
                            className="w-16 px-1.5 py-0.5 bg-[#050811] border border-white/10 rounded text-right font-mono font-bold text-sky-300 text-xs focus:border-sky-400 focus:outline-none"
                          />
                          <span className="text-slate-400 font-mono text-[11px]">μC</span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min="-25"
                        max="25"
                        step="0.5"
                        value={selectedCharge?.qMicro ?? 5}
                        onChange={e => {
                          if (!selectedCharge) return;
                          const val = parseFloat(e.target.value);
                          const updated = { ...selectedCharge, qMicro: val, q: val * 1e-6 };
                          setSelectedCharge(updated);
                          (window as any).__fieldSandbox?.updateSelectedCharge(updated);
                        }}
                        className="w-full accent-sky-400 cursor-pointer"
                      />

                      <div className="flex items-center justify-between gap-1">
                        {[-2.0, -0.5, 0.5, 2.0].map(delta => (
                          <button
                            key={delta}
                            onClick={() => {
                              if (!selectedCharge) return;
                              const val = Math.round((selectedCharge.qMicro + delta) * 10) / 10;
                              const updated = { ...selectedCharge, qMicro: val, q: val * 1e-6 };
                              setSelectedCharge(updated);
                              (window as any).__fieldSandbox?.updateSelectedCharge(updated);
                            }}
                            className="flex-1 py-0.5 text-[10px] bg-white/5 hover:bg-white/10 text-slate-300 rounded font-mono"
                          >
                            {delta > 0 ? `+${delta}` : delta}
                          </button>
                        ))}
                        <button
                          onClick={() => {
                            if (!selectedCharge) return;
                            const val = -selectedCharge.qMicro;
                            const updated = { ...selectedCharge, qMicro: val, q: val * 1e-6 };
                            setSelectedCharge(updated);
                            (window as any).__fieldSandbox?.updateSelectedCharge(updated);
                            showToast(
                              `Flipped charge polarity to ${val >= 0 ? '+' : ''}${val.toFixed(1)} μC`
                            );
                          }}
                          className="px-2 py-0.5 text-[10px] bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 rounded font-bold"
                        >
                          ± Sign
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Field Visualizations */}
                  <div className="bg-[#050811]/75 p-3 rounded-xl border border-white/10 space-y-2 text-xs">
                    <span className="font-bold text-white text-[11px]">
                      Field Visualizations
                    </span>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300">Coulomb Vector Grid</span>
                      <input
                        type="checkbox"
                        checked={fieldControls.showVectors}
                        onChange={e =>
                          setFieldControls(prev => ({ ...prev, showVectors: e.target.checked }))
                        }
                        className="w-4 h-4 rounded accent-sky-400"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300">Pairwise Coulomb Forces</span>
                      <input
                        type="checkbox"
                        checked={fieldControls.showForces}
                        onChange={e =>
                          setFieldControls(prev => ({ ...prev, showForces: e.target.checked }))
                        }
                        className="w-4 h-4 rounded accent-sky-400"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300">Field Streamlines (RK4)</span>
                      <input
                        type="checkbox"
                        checked={fieldControls.showStreamlines}
                        onChange={e =>
                          setFieldControls(prev => ({ ...prev, showStreamlines: e.target.checked }))
                        }
                        className="w-4 h-4 rounded accent-sky-400"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300 font-medium">Equipotential 2D Plane</span>
                      <input
                        type="checkbox"
                        checked={fieldControls.showSlicePlane}
                        onChange={e =>
                          setFieldControls(prev => ({ ...prev, showSlicePlane: e.target.checked }))
                        }
                        className="w-4 h-4 rounded accent-sky-400"
                      />
                    </div>
                  </div>
                </>
              ) : (
                /* Circuit Workbench Controls */
                <>
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-300">
                        Circuits &amp; Topologies
                      </span>
                      <span className="text-[10px] text-amber-400 font-mono">MNA SOLVER</span>
                    </div>
                    <select
                      onChange={e => {
                        (window as any).__circuitWorkbench?.loadPreset(e.target.value);
                        showToast(`Loaded ${e.target.selectedOptions[0].text}`);
                      }}
                      defaultValue="parallel"
                      className="w-full mt-1.5 bg-[#050811] border border-white/10 text-slate-200 text-xs rounded-xl p-2.5 focus:border-amber-400 focus:outline-none"
                    >
                      <option value="parallel">Preset: Parallel Twin Branch</option>
                      <option value="series">Preset: Series (Resistor + Lamp + Voltmeter)</option>
                      <option value="rc">Preset: RC Transient Filter Circuit</option>
                      <option value="wheatstone">Preset: Wheatstone Bridge Network</option>
                      <option value="blank">Blank Breadboard (Build from Scratch)</option>
                    </select>
                  </div>

                  <div className="bg-[#050811]/75 p-3 rounded-xl border border-white/10 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-white">
                        Interactive Workbench Tools
                      </span>
                      <span className="text-[9px] text-sky-400 font-mono">MODES</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        onClick={() => {
                          setCircuitControls(prev => ({ ...prev, activeTool: 'select' }));
                          showToast('Select / Drag mode active');
                        }}
                        className={`py-2 px-1 rounded-xl text-center font-semibold transition flex flex-col items-center gap-1 ${
                          circuitControls.activeTool === 'select'
                            ? 'bg-sky-400 text-slate-950 shadow-md'
                            : 'bg-white/5 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <MousePointer className="w-3.5 h-3.5" />
                        <span className="text-[10px]">Select / Move</span>
                      </button>
                      <button
                        onClick={() => {
                          setCircuitControls(prev => ({ ...prev, activeTool: 'wire' }));
                          showToast('Wire Tool active: Select two elements to auto-connect terminals');
                        }}
                        className={`py-2 px-1 rounded-xl text-center font-semibold transition flex flex-col items-center gap-1 ${
                          circuitControls.activeTool === 'wire'
                            ? 'bg-amber-400 text-slate-950 shadow-md'
                            : 'bg-white/5 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <Cable className="w-3.5 h-3.5" />
                        <span className="text-[10px]">Connect Wire</span>
                      </button>
                      <button
                        onClick={() => {
                          setCircuitControls(prev => ({ ...prev, activeTool: 'cut' }));
                          showToast('Cut Wire active: Click any wire to remove it');
                        }}
                        className={`py-2 px-1 rounded-xl text-center font-semibold transition flex flex-col items-center gap-1 ${
                          circuitControls.activeTool === 'cut'
                            ? 'bg-rose-500 text-white shadow-md'
                            : 'bg-white/5 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <Scissors className="w-3.5 h-3.5" />
                        <span className="text-[10px]">Cut Wire</span>
                      </button>
                    </div>

                    <div className="pt-2 border-t border-white/10 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Wire Routing:</span>
                        <button
                          onClick={() => {
                            const nextStyle =
                              circuitControls.wireRouting === 'orthogonal' ? 'curved' : 'orthogonal';
                            setCircuitControls(prev => ({ ...prev, wireRouting: nextStyle }));
                          }}
                          className="px-2.5 py-0.5 rounded-lg text-[10px] font-mono font-semibold bg-white/5 hover:bg-white/10 text-sky-300 border border-white/10"
                        >
                          {circuitControls.wireRouting === 'orthogonal'
                            ? 'Textbook 90°'
                            : 'Curved Cable'}
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-white/10">
                        <span className="text-slate-400">Element Meter Overlays:</span>
                        <button
                          onClick={() => {
                            const nextVal = circuitControls.showMeterOverlays === false;
                            setCircuitControls(prev => ({
                              ...prev,
                              showMeterOverlays: nextVal,
                            }));
                            showToast(
                              nextVal
                                ? 'Showing voltmeter/ammeter readings directly above elements'
                                : 'Hiding voltmeter/ammeter readings directly above elements'
                            );
                          }}
                          className={`px-2.5 py-0.5 rounded-lg text-[10px] font-mono font-semibold transition border ${
                            circuitControls.showMeterOverlays !== false
                              ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold shadow-sm'
                              : 'bg-white/5 text-slate-400 border-white/10 hover:text-white'
                          }`}
                        >
                          {circuitControls.showMeterOverlays !== false ? 'Show Above Elements' : 'Hidden Above Elements'}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <button
                          onClick={() => {
                            (window as any).__circuitWorkbench?.alignToGrid();
                            showToast('Components snapped to textbook grid');
                          }}
                          className="py-1.5 px-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-[10px] flex items-center justify-center gap-1"
                        >
                          <Grid className="w-3 h-3" />
                          <span>Snap to Grid</span>
                        </button>
                        <button
                          onClick={() => {
                            (window as any).__circuitWorkbench?.clearAll();
                            showToast('Breadboard cleared');
                          }}
                          className="py-1.5 px-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/25 text-[10px] flex items-center justify-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Clear Board</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Component Palette */}
                  <div className="bg-[#050811]/75 p-3 rounded-xl border border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-white">Component Palette</span>
                      <span className="text-[9px] text-sky-400 font-mono">CLICK TO ADD</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      <button
                        onClick={() => {
                          (window as any).__circuitWorkbench?.addComponent('battery');
                          showToast('Added DC Battery');
                        }}
                        className="py-1.5 px-2 bg-white/5 hover:bg-white/10 text-slate-200 rounded-xl border border-white/10 transition"
                      >
                        + Battery (DC)
                      </button>
                      <button
                        onClick={() => {
                          (window as any).__circuitWorkbench?.addComponent('bulb');
                          showToast('Added Incandescent Light Bulb');
                        }}
                        className="py-1.5 px-2 bg-white/5 hover:bg-white/10 text-slate-200 rounded-xl border border-white/10 transition"
                      >
                        + Light Bulb
                      </button>
                      <button
                        onClick={() => {
                          (window as any).__circuitWorkbench?.addComponent('resistor');
                          showToast('Added Resistor (R)');
                        }}
                        className="py-1.5 px-2 bg-white/5 hover:bg-white/10 text-slate-200 rounded-xl border border-white/10 transition"
                      >
                        + Resistor
                      </button>
                      <button
                        onClick={() => {
                          (window as any).__circuitWorkbench?.addComponent('switch');
                          showToast('Added SPST Knife Switch');
                        }}
                        className="py-1.5 px-2 bg-white/5 hover:bg-white/10 text-slate-200 rounded-xl border border-white/10 transition"
                      >
                        + Knife Switch
                      </button>
                      <button
                        onClick={() => {
                          (window as any).__circuitWorkbench?.addComponent('capacitor');
                          showToast('Added Capacitor (C)');
                        }}
                        className="py-1.5 px-2 bg-white/5 hover:bg-white/10 text-slate-200 rounded-xl border border-white/10 transition"
                      >
                        + Capacitor
                      </button>
                      <button
                        onClick={() => {
                          (window as any).__circuitWorkbench?.addComponent('inductor');
                          showToast('Added Inductor Coil (L)');
                        }}
                        className="py-1.5 px-2 bg-white/5 hover:bg-white/10 text-slate-200 rounded-xl border border-white/10 transition"
                      >
                        + Inductor
                      </button>
                      <button
                        onClick={() => {
                          (window as any).__circuitWorkbench?.addComponent('voltmeter');
                          showToast('Added Digital Voltmeter');
                        }}
                        className="py-1.5 px-2 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-semibold rounded-xl border border-emerald-500/30 transition"
                      >
                        + Voltmeter (V)
                      </button>
                      <button
                        onClick={() => {
                          (window as any).__circuitWorkbench?.addComponent('ammeter');
                          showToast('Added Digital Ammeter');
                        }}
                        className="py-1.5 px-2 bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 font-semibold rounded-xl border border-sky-500/30 transition"
                      >
                        + Ammeter (A)
                      </button>
                    </div>
                  </div>

                  {/* Selected Component Inspector */}
                  <div className="bg-[#050811]/75 p-3 rounded-xl border border-white/10 space-y-2 text-xs">
                    <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                      <span className="font-bold text-white">
                        {selectedComponent
                          ? `Selected: ${selectedComponent.type.toUpperCase()}`
                          : 'Inspector: Select Component'}
                      </span>
                      {selectedComponent && (
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => {
                              (window as any).__circuitWorkbench?.rotateSelectedComponent(
                                selectedComponent.id
                              );
                            }}
                            className="text-[10px] text-sky-400 hover:text-sky-300 flex items-center gap-0.5"
                          >
                            <RotateCw className="w-3 h-3" />
                            <span>Rotate</span>
                          </button>
                          <button
                            onClick={() => {
                              (window as any).__circuitWorkbench?.deleteSelectedComponent(
                                selectedComponent.id
                              );
                            }}
                            className="text-[10px] text-rose-400 hover:text-rose-300 underline"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>

                    <div
                      className={`space-y-2.5 transition-opacity ${
                        selectedComponent ? 'opacity-100' : 'opacity-40 pointer-events-none'
                      }`}
                    >
                      {/* Auto-Connect into Circuit Branch Button */}
                      {selectedComponent && (
                        <button
                          onClick={() => {
                            const connected = (window as any).__circuitWorkbench?.autoConnectSelectedComponent(
                              selectedComponent.id
                            );
                            if (!connected) {
                              showToast('Drag component closer to a wire or drop onto the circuit to auto-connect');
                            }
                          }}
                          className="w-full py-1.5 px-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition"
                        >
                          <Cable className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Snap &amp; Auto-Connect to Nearest Branch</span>
                        </button>
                      )}

                      {/* Voltmeter / Ammeter Large LCD Inspection Station */}
                      {(selectedComponent?.type === 'voltmeter' || selectedComponent?.type === 'ammeter') && (
                        <div className="space-y-2 pt-1 font-sans">
                          <div
                            className={`p-3 rounded-xl border space-y-1.5 ${
                              selectedComponent.type === 'voltmeter'
                                ? 'bg-emerald-950/40 border-emerald-500/40'
                                : 'bg-sky-950/40 border-sky-500/40'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10px] font-mono">
                              <span
                                className={`font-bold ${
                                  selectedComponent.type === 'voltmeter' ? 'text-emerald-400' : 'text-sky-400'
                                }`}
                              >
                                {selectedComponent.type === 'voltmeter' ? 'DIGITAL VOLTMETER' : 'DIGITAL AMMETER'}
                              </span>
                              <span className="text-slate-400">ID: {selectedComponent.id}</span>
                            </div>
                            <div className="text-2xl font-black font-mono tracking-tight text-white">
                              {circuitTelemetry.meterReadings?.find(m => m.id === selectedComponent.id)?.formatted ??
                                (selectedComponent.measuredValue !== undefined
                                  ? `${selectedComponent.measuredValue >= 0 ? '+' : ''}${selectedComponent.measuredValue.toFixed(selectedComponent.type === 'voltmeter' ? 2 : 3)} ${selectedComponent.type === 'voltmeter' ? 'V' : 'A'}`
                                  : selectedComponent.type === 'voltmeter'
                                  ? '0.00 V'
                                  : '0.000 A')}
                            </div>
                            <p className="text-[10px] text-slate-300 leading-tight">
                              {selectedComponent.type === 'voltmeter'
                                ? 'Input Impedance: 10 MΩ (High-Z). Measures electric potential difference.'
                                : 'Shunt Resistance: 0.001 Ω (Low-Z). Measures branch current drift.'}
                            </p>
                          </div>
                        </div>
                      )}

                      {selectedComponent?.type === 'switch' && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex justify-between items-center">
                            <span className="text-slate-400">Knife Switch:</span>
                            <span
                              className={`font-mono font-bold ${
                                selectedComponent.closed ? 'text-emerald-400' : 'text-amber-400'
                              }`}
                            >
                              {selectedComponent.closed ? 'CLOSED (ON)' : 'OPEN (OFF)'}
                            </span>
                          </div>
                          <button
                            onClick={() => {
                              const updated = {
                                ...selectedComponent,
                                closed: !selectedComponent.closed,
                              };
                              setSelectedComponent(updated);
                              (window as any).__circuitWorkbench?.updateSelectedComponent(updated);
                            }}
                            className="w-full py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition"
                          >
                            {selectedComponent.closed ? 'Open Knife Switch' : 'Close Knife Switch'}
                          </button>
                        </div>
                      )}

                      {selectedComponent?.type === 'battery' && (
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-400">EMF Voltage (V):</span>
                            <span className="font-mono text-sky-400 font-bold">
                              {selectedComponent.value.toFixed(1)} V
                            </span>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="48"
                            step="0.5"
                            value={selectedComponent.value}
                            onChange={e => {
                              const val = parseFloat(e.target.value);
                              const updated = { ...selectedComponent, value: val };
                              setSelectedComponent(updated);
                              (window as any).__circuitWorkbench?.updateSelectedComponent(updated);
                            }}
                            className="w-full accent-sky-400"
                          />
                        </div>
                      )}

                      {(selectedComponent?.type === 'resistor' ||
                        selectedComponent?.type === 'bulb') && (
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-400">Resistance (Ω):</span>
                            <span className="font-mono text-amber-400 font-bold">
                              {selectedComponent.value.toFixed(1)} Ω
                            </span>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="100"
                            step="1"
                            value={selectedComponent.value}
                            onChange={e => {
                              const val = parseFloat(e.target.value);
                              const updated = { ...selectedComponent, value: val };
                              setSelectedComponent(updated);
                              (window as any).__circuitWorkbench?.updateSelectedComponent(updated);
                            }}
                            className="w-full accent-sky-400"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ))}
            </div>
          )}

          {/* ========================================================================= */}
          {/* FLOATING RIGHT TELEMETRY POD                                              */}
          {/* ========================================================================= */}
          {(activeMode === 'field' || activeMode === 'circuit') && (
            <div
              className={`absolute top-20 right-4 z-10 bg-[#080e1e]/85 backdrop-blur-xl border border-white/10 rounded-2xl p-4 ${
                isRightPanelCollapsed ? 'w-56' : 'w-72'
              } flex flex-col space-y-2.5 text-xs shadow-2xl transition-all duration-200`}
            >
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="font-bold text-white flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-sky-400" />
                Live Telemetry
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-sky-400">
                  {isAutoSaving ? 'Saving...' : activeMode === 'field' ? 'RK4 Engine' : 'MNA Solver'}
                </span>
                <button
                  onClick={() => setIsRightPanelCollapsed(prev => !prev)}
                  className="text-[11px] text-slate-400 hover:text-white font-mono px-1 py-0.5 rounded hover:bg-white/10 transition"
                  title={isRightPanelCollapsed ? 'Expand Telemetry Pod' : 'Minimize Telemetry Pod'}
                >
                  {isRightPanelCollapsed ? 'Expand' : 'Minimize'}
                </button>
              </div>
            </div>

            {!isRightPanelCollapsed && (
              <>

            {activeMode === 'field' ? (
              <div className="space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between text-slate-400">
                  <span>Source Charges:</span>
                  <span className="text-white font-bold">{fieldTelemetry.chargeCount}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Charge Separation r:</span>
                  <span className="text-emerald-400 font-bold">{liveDistance.toFixed(2)} m</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Pairwise |F_coulomb|:</span>
                  <span className="text-amber-400 font-bold">{liveForce.toFixed(2)} N</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Active Test Charges:</span>
                  <span className="text-sky-400 font-bold">{fieldTelemetry.activeParticles}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between text-slate-400">
                  <span>Source EMF (ε):</span>
                  <span className="text-sky-400 font-bold">
                    {circuitTelemetry.supplyEmf.toFixed(1)} V
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Total Current (I):</span>
                  <span className="text-amber-400 font-bold">
                    {circuitTelemetry.totalCurrent.toFixed(3)} A
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>KCL Max Residual:</span>
                  <span className="text-emerald-400 font-bold">
                    {circuitTelemetry.kclMaxResidual.toFixed(4)} A
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>KVL Balance:</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Verified</span>
                  </span>
                </div>

                {/* Live Multimeter Readouts Section */}
                <div className="pt-2 border-t border-white/10 space-y-1.5 font-sans">
                  <div className="flex items-center justify-between text-[11px] font-bold text-white">
                    <span className="flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Multimeter Readings</span>
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400">
                      {circuitTelemetry.meterReadings?.length || 0} ACTIVE
                    </span>
                  </div>

                  {circuitTelemetry.meterReadings && circuitTelemetry.meterReadings.length > 0 ? (
                    <div className="space-y-1.5 pt-0.5">
                      {circuitTelemetry.meterReadings.map(m => (
                        <div
                          key={m.id}
                          className={`p-2 rounded-xl border flex items-center justify-between font-mono text-xs ${
                            m.type === 'voltmeter'
                              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                              : 'bg-sky-950/40 border-sky-500/40 text-sky-300'
                          }`}
                        >
                          <div className="flex items-center space-x-1.5 min-w-0">
                            <span
                              className={`text-[9px] px-1 py-0.2 rounded font-bold uppercase ${
                                m.type === 'voltmeter'
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                                  : 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                              }`}
                            >
                              {m.type === 'voltmeter' ? 'VOLTS' : 'AMPS'}
                            </span>
                            <span className="font-semibold text-white truncate text-[11px]">
                              {m.id}
                            </span>
                          </div>
                          <span className="text-sm font-black tracking-tight text-white ml-2">
                            {m.formatted}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-center space-y-1.5">
                      <p className="text-[10px] text-slate-400">No meters currently in circuit</p>
                      <div className="flex justify-center gap-1.5">
                        <button
                          onClick={() => {
                            (window as any).__circuitWorkbench?.addComponent('voltmeter', true);
                            showToast('Added Voltmeter & auto-connected');
                          }}
                          className="px-2 py-0.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-[10px] font-semibold border border-emerald-500/30"
                        >
                          + Voltmeter
                        </button>
                        <button
                          onClick={() => {
                            (window as any).__circuitWorkbench?.addComponent('ammeter', true);
                            showToast('Added Ammeter & auto-connected');
                          }}
                          className="px-2 py-0.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-[10px] font-semibold border border-sky-500/30"
                        >
                          + Ammeter
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            </>
            )}
          </div>
          )}

          {/* ========================================================================= */}
          {/* BOTTOM OSCILLOSCOPE DOCK                                                  */}
          {/* ========================================================================= */}
          {(activeMode === 'field' || activeMode === 'circuit') && (
            <div className="absolute bottom-4 right-4 z-10 w-96 max-w-[calc(100vw-2rem)]">
            {activeMode === 'field' ? (
              <Oscilloscope
                mode="field"
                history={fieldScopeHistory}
                labels={{
                  title: 'Particle Energy Telemetry (ΔE = 0)',
                  line1: 'Kinetic (K)',
                  line2: 'Potential (U)',
                  line3: 'Total (E)',
                  unit1: 'μJ',
                  unit2: 'μJ',
                }}
                expanded={isScopeExpanded}
                onToggleExpand={() => setIsScopeExpanded(prev => !prev)}
              />
            ) : (
              <Oscilloscope
                mode="circuit"
                history={circuitScopeHistory}
                labels={{
                  title: 'Transient Oscilloscope (V & I vs t)',
                  line1: 'Supply Voltage',
                  line2: 'Total Current',
                  unit1: 'V',
                  unit2: 'A',
                }}
                expanded={isScopeExpanded}
                onToggleExpand={() => setIsScopeExpanded(prev => !prev)}
              />
            )}
          </div>
          )}
        </main>
      )}

      {/* Guided Lab Report Card Modal (Strictly Blank When Unassigned or Guest) */}
      {isGuidedLabOpen && (
        <GuidedLabModal
          isOpen={isGuidedLabOpen}
          onClose={() => setIsGuidedLabOpen(false)}
          assignments={assignedLabReports}
          submissions={mySubmissions}
          currentUser={currentUser}
          course={activeCourse}
          isGuest={isGuest}
          onRequireSignIn={() => setIsAuthModalOpen(true)}
          onSaveDraft={handleSaveDraft}
          onSubmitLab={handleSubmitLab}
          onAddComment={(assignmentId: string, submissionId: string | null, text: string) => {
            if (isGuest) {
              setIsAuthModalOpen(true);
              showToast('Sign in to post lab report comments.');
              return;
            }
            void (async () => {
              try {
                if (submissionId) {
                  await labStorage.addSubmissionComment(submissionId, text);
                  showToast('Comment posted to submission');
                } else {
                  const draft = await labStorage.saveSubmissionDraft({
                    assignmentId,
                    sceneSnapshot: captureCurrentSnapshot('Lab Draft Snapshot'),
                  });
                  await labStorage.addSubmissionComment(draft.id, text);
                  showToast('Draft created and comment posted');
                }
              } catch (err) {
                showToast(err instanceof Error ? err.message : 'Failed to post comment.');
              }
            })();
          }}
          getLiveSceneSnapshot={() => captureCurrentSnapshot('Lab Submission Snapshot')}
          liveSeparationDistance={liveDistance}
          liveCoulombForce={liveForce}
        />
      )}

      {/* Saved Scenes & Shareable Links Drawer */}
      {isSavedScenesOpen && (
        <SavedScenesDrawer
          isOpen={isSavedScenesOpen}
          onClose={() => setIsSavedScenesOpen(false)}
          savedExperiments={savedExperiments}
          onSaveCurrentScene={handleSaveScene}
          onLoadExperiment={handleLoadScene}
          onDeleteExperiment={handleDeleteScene}
          onExportCurrentScene={handleExportCurrentScene}
          onImportSceneJSON={handleImportSceneJSON}
          lastAutoSave={lastAutoSaveSnapshot}
          onRestoreAutoSave={handleRestoreAutoSave}
          isGuest={isGuest}
          isInSimulation={currentRoute.layer === 'workspace'}
          onRequireSignIn={() => setIsAuthModalOpen(true)}
          onShareCopied={url => showToast(`Copied shareable link: ${url}`)}
        />
      )}

      {/* Instructor Class Administration, Student Roster & Grading Modal */}
      {isTeacherDashboardOpen && (
        <InstructorDashboardModal
          isOpen={isTeacherDashboardOpen}
          onClose={() => setIsTeacherDashboardOpen(false)}
          submissions={teacherSubmissions}
          students={classStudents}
          classes={classes}
          inviteCodes={classInviteCodes}
          savedExperiments={allSavedExperiments}
          assignments={managedAssignments}
          currentUser={currentUser}
          course={activeCourse}
          onGradeSubmission={handleGradeSubmission}
          onRestoreSceneSnapshot={handleRestoreStudentSnapshot}
          onEnrollStudent={handleEnrollStudent}
          onRemoveStudent={handleRemoveStudent}
          onUpdateStudent={handleUpdateStudent}
          onResetStudentSubmission={handleResetStudentSubmission}
          onCreateAssignment={handleCreateAssignment}
          onUpdateAssignment={handleUpdateAssignment}
          onDeleteAssignment={handleDeleteAssignment}
          onCreateInviteCode={handleCreateInviteCode}
          onDeleteInviteCode={handleDeleteInviteCode}
          onAddComment={handleAddSubmissionComment}
          onExportCSV={() => {
            labStorage.exportSubmissionsCSV();
            showToast('Downloaded student grades and submissions as CSV spreadsheet');
          }}
        />
      )}

      {/* Administrator & Super-Administrator Platform Control Panel */}
      {isAdminPanelOpen && isAdminOrSuper && (
        <AdminControlPanelModal
          isOpen={isAdminPanelOpen}
          onClose={() => setIsAdminPanelOpen(false)}
          currentUser={currentUser}
          course={activeCourse}
          onRestoreSceneSnapshot={handleRestoreStudentSnapshot}
          onToast={showToast}
        />
      )}

      {/* Account & Security Settings Modal */}
      {isStudentAccountModalOpen && !isGuest && (
        <StudentAccountModal
          isOpen={isStudentAccountModalOpen}
          onClose={() => setIsStudentAccountModalOpen(false)}
          currentUser={currentUser}
          classes={classes}
          course={activeCourse}
          submission={currentSubmission}
          onDeleteAccount={handleDeleteMyAccount}
          onResetProgress={handleResetMyProgress}
          onUpdateProfile={handleUpdateMyProfile}
          onChangePassword={handleChangeMyPassword}
          onJoinClassByCode={handleJoinClassByCode}
        />
      )}

      {/* Login & Sign-Up Auth Modal */}
      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          classes={classes}
          course={activeCourse}
          onLogin={handleLogin}
          onRegister={handleRegister}
        />
      )}

      {/* AP Physics C Theory Modal */}
      {isTheoryOpen && (
        <CalculusTheoryModal
          isOpen={isTheoryOpen}
          onClose={() => setIsTheoryOpen(false)}
          course={activeCourse}
        />
      )}
    </div>
  );
}
