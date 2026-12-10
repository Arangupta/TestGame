import type { InteractableKind } from './types';

export interface PlayerOutfitSpec {
  id: string;
  name: string;
  jacket: number;
  shirt: number;
  accent: number;
  armor: number;
  pants: number;
}

export const PLAYER_OUTFITS: PlayerOutfitSpec[] = [
  {
    id: 'courier_saffron',
    name: 'Courier Saffron',
    jacket: 0x1e293b,
    shirt: 0xd97706,
    accent: 0xf59e0b,
    armor: 0x334155,
    pants: 0x141b29,
  },
  {
    id: 'isro_flight',
    name: 'ISRO Orbital Blue',
    jacket: 0x0f2942,
    shirt: 0xe2e8f0,
    accent: 0x22d3ee,
    armor: 0x1e3a5f,
    pants: 0x0f172a,
  },
  {
    id: 'cyber_emerald',
    name: 'Chakra Emerald',
    jacket: 0x064e3b,
    shirt: 0xf59e0b,
    accent: 0x10b981,
    armor: 0x1f2937,
    pants: 0x111827,
  },
  {
    id: 'nightwing_crimson',
    name: 'Syndicate Crimson',
    jacket: 0x3f121e,
    shirt: 0x18181b,
    accent: 0xf43f5e,
    armor: 0x27272a,
    pants: 0x09090b,
  },
  {
    id: 'royal_jaipur',
    name: 'Jaipur Royal Gold',
    jacket: 0x7c2d12,
    shirt: 0xfef3c7,
    accent: 0xfbbf24,
    armor: 0x451a03,
    pants: 0x292524,
  },
];

export type HandInteractionProp =
  | 'none'
  | 'dumbbells'
  | 'barbell'
  | 'food_plate'
  | 'chai_cup'
  | 'drink_can'
  | 'phone'
  | 'nozzle'
  | 'wrench';

export interface WorldInteractable {
  id: string;
  kind: InteractableKind;
  label: string;
  /** World X where player approaches on foot */
  standX: number;
  /** World Y floor level */
  standY: number;
  /** World Z where player approaches on foot */
  standZ: number;
  /** Optional world X/Y/Z eased onto during 'active' (e.g. seat cushion or mattress center) */
  poseX?: number;
  poseY?: number;
  poseZ?: number;
  /** Optional world X/Y/Z destination stepped onto during 'exiting' (defaults to standX/Y/Z) */
  exitX?: number;
  exitY?: number;
  exitZ?: number;
  /** Target look-at or interaction point X/Z */
  targetX: number;
  targetZ: number;
  /** Desired player root.rotation.y (yaw, +Z forward) when active */
  facingYaw: number;
  detectRadius?: number;
  durationSec: number;
  /** True for indefinite poses such as sitting or using a computer until cancelled */
  cancellable: boolean;
  costCredits?: number;
  venueId?: string;
  exerciseId?: string;
  foodId?: string;
  elevatorId?: string;
  elevatorTargetFloor?: 'top' | 'bottom';
  serviceKind?: 'fuel' | 'garage';
}

export type InteractionPhase = 'approaching' | 'active' | 'exiting';

export interface ActiveInteractionState {
  target: WorldInteractable;
  phase: InteractionPhase;
  phaseTimer: number;
  elapsedActive: number;
  totalDuration: number;
  lastCycleIndex: number;
  completed: boolean;
  cancelled: boolean;
}

export interface InteractionSystemState {
  active: ActiveInteractionState | null;
  cooldowns: Record<string, number>;
}

export type InteractionAnimEventKind =
  | 'rep'
  | 'bite'
  | 'sip'
  | 'step'
  | 'weld'
  | 'spray'
  | 'key'
  | 'ring'
  | 'door'
  | 'chime';

export interface InteractionStepResult {
  state: InteractionSystemState;
  px: number;
  py: number;
  pz: number;
  heading: number;
  walkCycleDelta: number;
  isMoving: boolean;
  events: InteractionAnimEventKind[];
  finishedTarget: WorldInteractable | null;
  wasCancelled: boolean;
}

export interface InteractionPose {
  pelvisY: number;
  pelvisRotX: number;
  pelvisRotY: number;
  pelvisRotZ: number;
  torsoRotX: number;
  torsoRotY: number;
  torsoRotZ: number;
  headRotX: number;
  headRotY: number;
  headRotZ: number;
  leftArmRot: [number, number, number];
  leftElbowRot: [number, number, number];
  rightArmRot: [number, number, number];
  rightElbowRot: [number, number, number];
  leftLegRot: [number, number, number];
  leftKneeRot: [number, number, number];
  rightLegRot: [number, number, number];
  rightKneeRot: [number, number, number];
  handProp: HandInteractionProp;
  benchBarLift01: number;
  cablePull01: number;
  treadmillBeltPhase: number;
  wardrobeOpen01: number;
  showerSprayActive: boolean;
  weldSparkActive: boolean;
}

export function createInitialInteractionState(): InteractionSystemState {
  return {
    active: null,
    cooldowns: {},
  };
}

export function normalizeYaw(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function shortestYawDelta(fromYaw: number, toYaw: number): number {
  return normalizeYaw(toYaw - fromYaw);
}

/**
 * Computes +Z forward humanoid yaw pointing from `(fromX, fromZ)` toward `(toX, toZ)`.
 */
export function yawTowardPoint(fromX: number, fromZ: number, toX: number, toZ: number): number {
  return Math.atan2(toX - fromX, toZ - fromZ);
}

export function advanceClockHours(currentHours: number, addHours: number): number {
  const next = (currentHours + addHours) % 24;
  return next < 0 ? next + 24 : Number(next.toFixed(2));
}

export function findClosestInteractable(
  px: number,
  py: number,
  pz: number,
  interactables: readonly WorldInteractable[],
  cooldowns?: Record<string, number>,
): WorldInteractable | null {
  let best: WorldInteractable | null = null;
  let bestDist = Infinity;

  for (let i = 0; i < interactables.length; i++) {
    const item = interactables[i];
    if (cooldowns && (cooldowns[item.id] ?? 0) > 0) continue;

    // Must be on roughly the same elevation (e.g. ground vs skyscraper roof)
    if (Math.abs(py - item.standY) > 2.4) continue;

    const maxR = item.detectRadius ?? 2.4;
    const dx = px - item.standX;
    const dz = pz - item.standZ;
    const dist = Math.hypot(dx, dz);
    if (dist <= maxR && dist < bestDist) {
      bestDist = dist;
      best = item;
    }
  }
  return best;
}

export function beginInteraction(
  state: InteractionSystemState,
  target: WorldInteractable,
): { started: boolean; state: InteractionSystemState } {
  // Prevent multiple simultaneous interactions
  if (state.active !== null) {
    return { started: false, state };
  }
  if ((state.cooldowns[target.id] ?? 0) > 0) {
    return { started: false, state };
  }
  return {
    started: true,
    state: {
      ...state,
      active: {
        target,
        phase: 'approaching',
        phaseTimer: 0,
        elapsedActive: 0,
        totalDuration: Math.max(0.35, target.durationSec),
        lastCycleIndex: -1,
        completed: false,
        cancelled: false,
      },
    },
  };
}

export function requestCancelActiveInteraction(
  state: InteractionSystemState,
): InteractionSystemState {
  if (!state.active) return state;
  if (state.active.phase === 'exiting') return state;
  if (state.active.phase === 'approaching') {
    return {
      ...state,
      active: {
        ...state.active,
        phase: 'exiting',
        phaseTimer: 0,
        cancelled: true,
      },
    };
  }
  if (!state.active.target.cancellable) return state;
  return {
    ...state,
    active: {
      ...state.active,
      phase: 'exiting',
      phaseTimer: 0,
      cancelled: true,
    },
  };
}

function getCyclePeriodForKind(kind: InteractableKind): number {
  switch (kind) {
    case 'gym_dumbbells':
    case 'gym_barbell':
    case 'gym_bench_press':
    case 'gym_machine':
      return 1.15;
    case 'gym_treadmill':
      return 0.44;
    case 'food_counter':
    case 'food_kitchen':
    case 'food_table':
      return 1.05;
    case 'vending_machine':
      return 1.1;
    case 'garage_equipment':
      return 0.65;
    case 'shower':
      return 0.85;
    case 'computer':
    case 'prison_terminal':
      return 0.42;
    case 'telephone':
      return 1.25;
    default:
      return 10.0;
  }
}

function getEventKindForInteractable(kind: InteractableKind): InteractionAnimEventKind {
  switch (kind) {
    case 'gym_dumbbells':
    case 'gym_barbell':
    case 'gym_bench_press':
    case 'gym_machine':
      return 'rep';
    case 'gym_treadmill':
      return 'step';
    case 'food_counter':
    case 'food_kitchen':
    case 'food_table':
      return 'bite';
    case 'vending_machine':
      return 'sip';
    case 'garage_equipment':
      return 'weld';
    case 'shower':
      return 'spray';
    case 'computer':
    case 'prison_terminal':
      return 'key';
    case 'telephone':
      return 'ring';
    case 'door':
      return 'door';
    default:
      return 'chime';
  }
}

export function stepInteraction(
  prevState: InteractionSystemState,
  dt: number,
  px: number,
  py: number,
  pz: number,
  heading: number,
): InteractionStepResult {
  const safeDt = Math.max(0, Math.min(dt, 0.1));
  const nextCooldowns: Record<string, number> = {};
  for (const [k, v] of Object.entries(prevState.cooldowns)) {
    const rem = v - safeDt;
    if (rem > 0) nextCooldowns[k] = rem;
  }

  if (!prevState.active) {
    return {
      state: { active: null, cooldowns: nextCooldowns },
      px,
      py,
      pz,
      heading,
      walkCycleDelta: 0,
      isMoving: false,
      events: [],
      finishedTarget: null,
      wasCancelled: false,
    };
  }

  const active = { ...prevState.active };
  const t = active.target;
  const events: InteractionAnimEventKind[] = [];
  let nextX = px;
  let nextY = py;
  let nextZ = pz;
  let nextHeading = heading;
  let walkCycleDelta = 0;
  let isMoving = false;

  if (active.phase === 'approaching') {
    active.phaseTimer += safeDt;
    const dx = t.standX - px;
    const dz = t.standZ - pz;
    const dist = Math.hypot(dx, dz);
    const desiredYaw = dist > 0.08 ? yawTowardPoint(px, pz, t.standX, t.standZ) : t.facingYaw;

    // Smoothly turn without teleporting
    nextHeading = heading + shortestYawDelta(heading, desiredYaw) * Math.min(1, safeDt * 12);

    const walkSpeed = 3.8;
    const stepMove = walkSpeed * safeDt;
    if (dist > stepMove && dist > 0.05 && active.phaseTimer < 2.2) {
      nextX = px + (dx / dist) * stepMove;
      nextZ = pz + (dz / dist) * stepMove;
      nextY = py + (t.standY - py) * Math.min(1, safeDt * 12);
      walkCycleDelta = stepMove * 1.6;
      isMoving = true;
    } else {
      // Arrived smoothly at exact stand coordinates; align facing direction before starting animation
      nextX = t.standX;
      nextZ = t.standZ;
      nextY = t.standY;
      nextHeading =
        heading + shortestYawDelta(heading, t.facingYaw) * Math.min(1, safeDt * 14);
      const yawDiff = Math.abs(shortestYawDelta(nextHeading, t.facingYaw));
      if (yawDiff < 0.09 || active.phaseTimer >= 1.8) {
        nextHeading = t.facingYaw;
        active.phase = 'active';
        active.phaseTimer = 0;
        active.elapsedActive = 0;
        active.lastCycleIndex = -1;
        if (t.kind === 'door' || t.kind === 'elevator') {
          events.push(getEventKindForInteractable(t.kind));
        }
      }
    }

    return {
      state: { active, cooldowns: nextCooldowns },
      px: nextX,
      py: nextY,
      pz: nextZ,
      heading: nextHeading,
      walkCycleDelta,
      isMoving,
      events,
      finishedTarget: null,
      wasCancelled: false,
    };
  }

  if (active.phase === 'active') {
    active.phaseTimer += safeDt;
    active.elapsedActive += safeDt;
    nextHeading = t.facingYaw;

    // Smooth entry slide onto pose anchor (chair cushion, mattress, bench) — never teleports
    const targetPoseX = t.poseX ?? t.standX;
    const targetPoseY = t.poseY ?? t.standY;
    const targetPoseZ = t.poseZ ?? t.standZ;
    const ease = 1 - Math.exp(-10 * safeDt);
    nextX = px + (targetPoseX - px) * ease;
    nextY = py + (targetPoseY - py) * ease;
    nextZ = pz + (targetPoseZ - pz) * ease;

    // Emit periodic animation events (reps, bites, sips, steps, sparks)
    const period = getCyclePeriodForKind(t.kind);
    const cycIdx = Math.floor(active.elapsedActive / period);
    if (cycIdx > active.lastCycleIndex && active.elapsedActive >= 0.25) {
      active.lastCycleIndex = cycIdx;
      events.push(getEventKindForInteractable(t.kind));
    }

    if (!t.cancellable && active.elapsedActive >= active.totalDuration) {
      active.phase = 'exiting';
      active.phaseTimer = 0;
      active.completed = true;
    }

    return {
      state: { active, cooldowns: nextCooldowns },
      px: nextX,
      py: nextY,
      pz: nextZ,
      heading: nextHeading,
      walkCycleDelta: t.kind === 'gym_treadmill' ? safeDt * 8.5 : 0,
      isMoving: false,
      events,
      finishedTarget: null,
      wasCancelled: false,
    };
  }

  // active.phase === 'exiting'
  active.phaseTimer += safeDt;
  const exitDuration = t.kind === 'bed' || t.kind === 'gym_bench_press' ? 0.42 : 0.28;
  const targetExitX = t.exitX ?? t.standX;
  const targetExitY = t.exitY ?? t.standY;
  const targetExitZ = t.exitZ ?? t.standZ;
  const easeOut = 1 - Math.exp(-11 * safeDt);
  nextX = px + (targetExitX - px) * easeOut;
  nextY = py + (targetExitY - py) * easeOut;
  nextZ = pz + (targetExitZ - pz) * easeOut;
  nextHeading = t.facingYaw;

  if (active.phaseTimer >= exitDuration) {
    nextX = targetExitX;
    nextY = targetExitY;
    nextZ = targetExitZ;
    nextCooldowns[t.id] = t.kind === 'door' || t.kind === 'elevator' ? 0.65 : 0.9;
    return {
      state: { active: null, cooldowns: nextCooldowns },
      px: nextX,
      py: nextY,
      pz: nextZ,
      heading: nextHeading,
      walkCycleDelta: 0,
      isMoving: false,
      events,
      finishedTarget: t,
      wasCancelled: active.cancelled && !active.completed,
    };
  }

  return {
    state: { active, cooldowns: nextCooldowns },
    px: nextX,
    py: nextY,
    pz: nextZ,
    heading: nextHeading,
    walkCycleDelta: 0,
    isMoving: false,
    events,
    finishedTarget: null,
    wasCancelled: false,
  };
}

/**
 * Evaluates full-body procedural joint rotations, pelvis position, and IK/prop synchronization
 * for every Phase 7 interactive station & activity.
 */
export function evaluateInteractionPose(
  kind: InteractableKind,
  phase: InteractionPhase,
  elapsedSec: number,
  totalDurationSec: number,
): InteractionPose {
  const pose: InteractionPose = {
    pelvisY: 0.91,
    pelvisRotX: 0,
    pelvisRotY: 0,
    pelvisRotZ: 0,
    torsoRotX: 0.03,
    torsoRotY: 0,
    torsoRotZ: 0,
    headRotX: 0,
    headRotY: 0,
    headRotZ: 0,
    leftArmRot: [0, 0, 0.09],
    leftElbowRot: [-0.28, 0, 0],
    rightArmRot: [0, 0, -0.09],
    rightElbowRot: [-0.28, 0, 0],
    leftLegRot: [0.02, 0, 0.04],
    leftKneeRot: [0.08, 0, 0],
    rightLegRot: [-0.02, 0, -0.04],
    rightKneeRot: [0.08, 0, 0],
    handProp: 'none',
    benchBarLift01: 0,
    cablePull01: 0,
    treadmillBeltPhase: 0,
    wardrobeOpen01: 0,
    showerSprayActive: false,
    weldSparkActive: false,
  };

  if (phase === 'approaching') {
    return pose;
  }

  const exitBlend = phase === 'exiting' ? Math.max(0, 1 - elapsedSec / 0.35) : 1;
  const cyc = (elapsedSec / getCyclePeriodForKind(kind)) * Math.PI * 2;

  switch (kind) {
    case 'gym_dumbbells': {
      const curlL = 0.5 + 0.5 * Math.sin(cyc);
      const curlR = 0.5 + 0.5 * Math.sin(cyc + Math.PI);
      pose.handProp = 'dumbbells';
      pose.pelvisY = 0.89;
      pose.torsoRotX = 0.06;
      pose.leftLegRot = [-0.14, 0, 0.08];
      pose.leftKneeRot = [0.24, 0, 0];
      pose.rightLegRot = [-0.14, 0, -0.08];
      pose.rightKneeRot = [0.24, 0, 0];
      pose.leftArmRot = [-0.15 - curlL * 0.45, 0, 0.14];
      pose.leftElbowRot = [-0.35 - curlL * 1.55, 0, 0];
      pose.rightArmRot = [-0.15 - curlR * 0.45, 0, -0.14];
      pose.rightElbowRot = [-0.35 - curlR * 1.55, 0, 0];
      break;
    }
    case 'gym_barbell': {
      const lift = 0.5 - 0.5 * Math.cos(cyc);
      pose.handProp = 'barbell';
      pose.pelvisY = 0.72 + lift * 0.2;
      pose.torsoRotX = 0.42 * (1 - lift) + 0.06 * lift;
      pose.headRotX = -0.2 * (1 - lift);
      pose.leftLegRot = [-0.62 * (1 - lift) - 0.06, 0, 0.08];
      pose.leftKneeRot = [1.02 * (1 - lift) + 0.14, 0, 0];
      pose.rightLegRot = [-0.62 * (1 - lift) - 0.06, 0, -0.08];
      pose.rightKneeRot = [1.02 * (1 - lift) + 0.14, 0, 0];
      pose.leftArmRot = [-0.55 - lift * 0.85, -0.1, 0.08];
      pose.leftElbowRot = [-0.18 - lift * 1.45, 0, 0];
      pose.rightArmRot = [-0.55 - lift * 0.85, 0.1, -0.08];
      pose.rightElbowRot = [-0.18 - lift * 1.45, 0, 0];
      break;
    }
    case 'gym_bench_press': {
      const press = 0.5 - 0.5 * Math.cos(cyc);
      pose.benchBarLift01 = press;
      // Supine posture resting on the bench cushion (pelvis lowered onto bench)
      pose.pelvisY = 0.56;
      pose.pelvisRotX = -Math.PI * 0.48 * exitBlend;
      pose.torsoRotX = 0.04;
      pose.headRotX = 0.15;
      // Thighs overhang front of bench, shins bent vertically downward
      pose.leftLegRot = [-0.35, 0, 0.1];
      pose.leftKneeRot = [1.35, 0, 0];
      pose.rightLegRot = [-0.35, 0, -0.1];
      pose.rightKneeRot = [1.35, 0, 0];
      // Arms push upward perpendicular to supine chest (+Z body axis = upward in world)
      pose.leftArmRot = [-1.45 - press * 0.22, 0.12, 0.24];
      pose.leftElbowRot = [-1.25 + press * 1.05, 0, 0];
      pose.rightArmRot = [-1.45 - press * 0.22, -0.12, -0.24];
      pose.rightElbowRot = [-1.25 + press * 1.05, 0, 0];
      break;
    }
    case 'gym_treadmill': {
      const stride = cyc;
      const sL = Math.sin(stride);
      const sR = Math.sin(stride + Math.PI);
      pose.treadmillBeltPhase = elapsedSec * 4.5;
      pose.pelvisY = 0.92 + Math.abs(Math.cos(stride)) * 0.05;
      pose.torsoRotX = 0.24;
      pose.headRotX = -0.16;
      pose.leftLegRot = [-sL * 0.72, 0, 0.04];
      pose.leftKneeRot = [0.22 + Math.max(0, sL) * 0.85, 0, 0];
      pose.rightLegRot = [-sR * 0.72, 0, -0.04];
      pose.rightKneeRot = [0.22 + Math.max(0, sR) * 0.85, 0, 0];
      pose.leftArmRot = [sL * 0.78 - 0.15, 0, 0.14];
      pose.leftElbowRot = [-1.35, 0, 0];
      pose.rightArmRot = [sR * 0.78 - 0.15, 0, -0.14];
      pose.rightElbowRot = [-1.35, 0, 0];
      break;
    }
    case 'gym_machine': {
      const pull = 0.5 - 0.5 * Math.cos(cyc);
      pose.cablePull01 = pull;
      // Seated cable lat-pulldown
      pose.pelvisY = 0.56;
      pose.torsoRotX = -0.08 + pull * 0.18;
      pose.leftLegRot = [-1.45, 0, 0.08];
      pose.leftKneeRot = [1.45, 0, 0];
      pose.rightLegRot = [-1.45, 0, -0.08];
      pose.rightKneeRot = [1.45, 0, 0];
      pose.leftArmRot = [-2.55 + pull * 1.15, 0.15, 0.36];
      pose.leftElbowRot = [-0.25 - pull * 1.25, 0, 0];
      pose.rightArmRot = [-2.55 + pull * 1.15, -0.15, -0.36];
      pose.rightElbowRot = [-0.25 - pull * 1.25, 0, 0];
      break;
    }
    case 'food_table': {
      const eatCycle = 0.5 + 0.5 * Math.sin(cyc);
      const sipWindow = Math.sin(elapsedSec * 1.4) > 0.35;
      pose.handProp = sipWindow ? 'chai_cup' : 'food_plate';
      pose.pelvisY = 0.54;
      pose.torsoRotX = 0.08 + eatCycle * 0.05;
      pose.headRotX = 0.14 - eatCycle * 0.1;
      pose.leftLegRot = [-1.48, 0, 0.07];
      pose.leftKneeRot = [1.48, 0, 0];
      pose.rightLegRot = [-1.48, 0, -0.07];
      pose.rightKneeRot = [1.48, 0, 0];
      pose.leftArmRot = [-0.62, -0.25, 0.14];
      pose.leftElbowRot = [-0.95, 0, 0];
      pose.rightArmRot = [-0.72 - eatCycle * 0.42, 0.22, -0.12];
      pose.rightElbowRot = [-0.85 - eatCycle * 0.95, 0, 0];
      break;
    }
    case 'food_counter':
    case 'food_kitchen': {
      const bite = 0.5 + 0.5 * Math.sin(cyc);
      pose.handProp = 'food_plate';
      pose.pelvisY = 0.9;
      pose.torsoRotX = 0.06 + bite * 0.04;
      pose.headRotX = 0.08 - bite * 0.12;
      pose.leftArmRot = [-0.68, -0.24, 0.14];
      pose.leftElbowRot = [-1.05, 0, 0];
      pose.rightArmRot = [-0.75 - bite * 0.45, 0.24, -0.1];
      pose.rightElbowRot = [-0.85 - bite * 0.95, 0, 0];
      break;
    }
    case 'bed':
    case 'prison_cot': {
      const p = Math.min(1, elapsedSec / Math.max(0.5, totalDurationSec));
      // Smooth get-into-bed -> sleeping -> wake up sit
      const lieFactor = p < 0.16 ? p / 0.16 : p > 0.85 ? (1 - p) / 0.15 : 1;
      const breath = Math.sin(elapsedSec * 1.9);
      pose.pelvisY = 0.56 + (1 - lieFactor) * 0.22;
      pose.pelvisRotX = -Math.PI * 0.48 * lieFactor * exitBlend;
      pose.torsoRotX = 0.04 + breath * 0.02;
      pose.headRotX = 0.12;
      pose.leftLegRot = [-0.08 * lieFactor, 0, 0.06];
      pose.leftKneeRot = [0.22 + (1 - lieFactor) * 0.95, 0, 0];
      pose.rightLegRot = [-0.06 * lieFactor, 0, -0.06];
      pose.rightKneeRot = [0.18 + (1 - lieFactor) * 0.95, 0, 0];
      pose.leftArmRot = [-0.25, 0, 0.26];
      pose.leftElbowRot = [-0.55, 0, 0];
      pose.rightArmRot = [-0.35, 0.18, -0.18];
      pose.rightElbowRot = [-0.95, 0, 0];
      break;
    }
    case 'sit_chair':
    case 'sit_bench':
    case 'sit_sofa': {
      const breath = Math.sin(elapsedSec * 2.1);
      const sitBlend = phase === 'exiting' ? exitBlend : Math.min(1, elapsedSec / 0.32);
      pose.pelvisY = 0.91 - 0.38 * sitBlend + breath * 0.008;
      pose.torsoRotX = -0.06 * sitBlend + breath * 0.015;
      pose.headRotY = Math.sin(elapsedSec * 0.65) * 0.12;
      pose.leftLegRot = [-1.48 * sitBlend, 0, 0.08];
      pose.leftKneeRot = [1.48 * sitBlend, 0, 0];
      pose.rightLegRot = [-1.48 * sitBlend, 0, -0.08];
      pose.rightKneeRot = [1.48 * sitBlend, 0, 0];
      pose.leftArmRot = [-0.45 * sitBlend, -0.15, 0.18];
      pose.leftElbowRot = [-0.88 * sitBlend, 0, 0];
      pose.rightArmRot = [-0.45 * sitBlend, 0.15, -0.18];
      pose.rightElbowRot = [-0.88 * sitBlend, 0, 0];
      break;
    }
    case 'door': {
      const reach = Math.sin(Math.min(1, elapsedSec / 0.45) * Math.PI);
      pose.pelvisY = 0.91;
      pose.torsoRotY = -0.22 * reach;
      pose.rightArmRot = [-1.25 * reach, -0.1, -0.08];
      pose.rightElbowRot = [-0.45 - 0.35 * reach, 0, 0];
      break;
    }
    case 'elevator': {
      const reach = elapsedSec < 0.7 ? Math.sin((elapsedSec / 0.7) * Math.PI) : 0;
      pose.pelvisY = 0.91;
      pose.headRotY = Math.sin(elapsedSec * 1.1) * 0.14;
      pose.rightArmRot = [-1.22 * reach, -0.12, -0.12];
      pose.rightElbowRot = [-0.55 * reach, 0, 0];
      break;
    }
    case 'atm':
    case 'shop_counter':
    case 'prison_bail': {
      const tap = 0.5 + 0.5 * Math.sin(elapsedSec * 7.5);
      pose.pelvisY = 0.91;
      pose.torsoRotX = 0.08;
      pose.rightArmRot = [-0.95 - tap * 0.18, 0.14, -0.08];
      pose.rightElbowRot = [-0.72 - tap * 0.25, 0, 0];
      pose.leftArmRot = [-0.4, -0.18, 0.12];
      pose.leftElbowRot = [-0.75, 0, 0];
      break;
    }
    case 'prison_locker': {
      const reach = Math.sin(Math.min(1, elapsedSec / Math.max(0.5, totalDurationSec)) * Math.PI);
      pose.pelvisY = 0.91;
      pose.torsoRotX = 0.08;
      pose.leftArmRot = [-0.85 * reach, -0.15, 0.15];
      pose.leftElbowRot = [-0.65 * reach, 0, 0];
      pose.rightArmRot = [-1.15 * reach, 0.12, -0.14];
      pose.rightElbowRot = [-0.75 * reach, 0, 0];
      break;
    }
    case 'computer':
    case 'prison_terminal': {
      const typeL = Math.sin(elapsedSec * 15.0) * 0.16;
      const typeR = Math.sin(elapsedSec * 15.0 + 1.8) * 0.16;
      pose.pelvisY = kind === 'prison_terminal' ? 0.91 : 0.56;
      pose.torsoRotX = 0.12;
      pose.headRotX = 0.16;
      if (kind === 'computer') {
        pose.leftLegRot = [-1.45, 0, 0.08];
        pose.leftKneeRot = [1.45, 0, 0];
        pose.rightLegRot = [-1.45, 0, -0.08];
        pose.rightKneeRot = [1.45, 0, 0];
      }
      pose.leftArmRot = [-0.75 + typeL, -0.22, 0.08];
      pose.leftElbowRot = [-1.15 - typeL * 0.4, 0, 0];
      pose.rightArmRot = [-0.75 + typeR, 0.22, -0.08];
      pose.rightElbowRot = [-1.15 - typeR * 0.4, 0, 0];
      break;
    }
    case 'telephone': {
      const nod = Math.sin(elapsedSec * 3.8) * 0.08;
      pose.handProp = 'phone';
      pose.pelvisY = 0.91;
      pose.headRotX = nod;
      pose.headRotZ = 0.08;
      pose.rightArmRot = [-1.18, 0.28, -0.22];
      pose.rightElbowRot = [-1.72, 0, 0];
      pose.leftArmRot = [-0.25, 0, 0.12];
      pose.leftElbowRot = [-0.65, 0, 0];
      break;
    }
    case 'vending_machine': {
      const p = Math.min(1, elapsedSec / Math.max(0.5, totalDurationSec));
      pose.pelvisY = p > 0.3 && p < 0.6 ? 0.74 : 0.91;
      if (p < 0.32) {
        pose.rightArmRot = [-1.15, 0.12, -0.08];
        pose.rightElbowRot = [-0.55, 0, 0];
      } else if (p < 0.62) {
        pose.torsoRotX = 0.35;
        pose.leftKneeRot = [0.65, 0, 0];
        pose.rightKneeRot = [0.65, 0, 0];
        pose.rightArmRot = [-0.85, 0, -0.1];
        pose.rightElbowRot = [-0.35, 0, 0];
      } else {
        pose.handProp = 'drink_can';
        pose.headRotX = -0.14;
        pose.rightArmRot = [-1.12, 0.2, -0.14];
        pose.rightElbowRot = [-1.58, 0, 0];
      }
      break;
    }
    case 'shower': {
      const scrub = Math.sin(elapsedSec * 6.5) * 0.22;
      pose.showerSprayActive = true;
      pose.pelvisY = 0.91;
      pose.headRotX = -0.18;
      pose.leftArmRot = [-2.05 + scrub, -0.25, 0.35];
      pose.leftElbowRot = [-1.45, 0, 0];
      pose.rightArmRot = [-2.05 - scrub, 0.25, -0.35];
      pose.rightElbowRot = [-1.45, 0, 0];
      break;
    }
    case 'wardrobe': {
      const p = Math.min(1, elapsedSec / Math.max(0.5, totalDurationSec));
      pose.wardrobeOpen01 = Math.sin(p * Math.PI);
      pose.pelvisY = 0.91;
      pose.torsoRotY = Math.sin(elapsedSec * 4.2) * 0.24;
      pose.leftArmRot = [-0.85, -0.25, 0.22];
      pose.leftElbowRot = [-0.95, 0, 0];
      pose.rightArmRot = [-0.95, 0.25, -0.22];
      pose.rightElbowRot = [-0.95, 0, 0];
      break;
    }
    case 'garage_equipment': {
      const pulse = Math.sin(elapsedSec * 12) * 0.14;
      pose.handProp = 'wrench';
      pose.weldSparkActive = true;
      pose.pelvisY = 0.84;
      pose.torsoRotX = 0.22;
      pose.leftLegRot = [-0.25, 0, 0.08];
      pose.leftKneeRot = [0.45, 0, 0];
      pose.rightLegRot = [-0.25, 0, -0.08];
      pose.rightKneeRot = [0.45, 0, 0];
      pose.rightArmRot = [-1.18 + pulse, 0.12, -0.14];
      pose.rightElbowRot = [-0.58 - pulse * 0.8, 0, 0];
      pose.leftArmRot = [-0.72, -0.22, 0.16];
      pose.leftElbowRot = [-0.85, 0, 0];
      break;
    }
    case 'fuel_pump': {
      const sway = Math.sin(elapsedSec * 3.5) * 0.06;
      pose.handProp = 'nozzle';
      pose.pelvisY = 0.91;
      pose.torsoRotX = 0.1;
      pose.rightArmRot = [-1.08 + sway, 0.16, -0.1];
      pose.rightElbowRot = [-0.62, 0, 0];
      pose.leftArmRot = [-0.45, -0.15, 0.12];
      pose.leftElbowRot = [-0.75, 0, 0];
      break;
    }
  }

  return pose;
}
