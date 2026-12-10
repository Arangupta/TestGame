import type {
  ArrestStage,
  ColliderBox,
  CrimeSeverity,
  PoliceAiState,
  PoliceAlertStage,
  StealthStatusSnapshot,
} from './types';
import type { SpatialHashGrid } from './spatialIndex';

const _losScratch: ColliderBox[] = [];

export interface ProgressivePoliceState {
  heat: number; // 0..100 (drives 0..5 stars once alerted)
  suspicion: number; // 0..100 pre-star minor offense gauge
  stars: number; // 0..5
  stage: PoliceAlertStage;
  lastKnownX: number | null;
  lastKnownZ: number | null;
  lastKnownY: number;
  searchRadius: number;
  searchTimer: number; // seconds left in search mode before escape succeeds
  maxSearchTimer: number; // initial timer for normalized searchIntensity
  searchIntensity: number; // 0..1 gradually decreases as police lose the trail
  withdrawing: boolean;
  timeSinceOffense: number;
  timeSinceVisual: number;
  hasVisualContact: boolean;
  minorCrimesCount: number;
  flaggedVehicleId: string | null;
  flaggedOutfitIndex: number;
  disguiseUsed: boolean;
  vehicleSwapUsed: boolean;
}

export function createInitialPoliceState(): ProgressivePoliceState {
  return {
    heat: 0,
    suspicion: 0,
    stars: 0,
    stage: 'none',
    lastKnownX: null,
    lastKnownZ: null,
    lastKnownY: 0,
    searchRadius: 24,
    searchTimer: 0,
    maxSearchTimer: 18,
    searchIntensity: 0,
    withdrawing: false,
    timeSinceOffense: 99,
    timeSinceVisual: 99,
    hasVisualContact: false,
    minorCrimesCount: 0,
    flaggedVehicleId: null,
    flaggedOutfitIndex: 0,
    disguiseUsed: false,
    vehicleSwapUsed: false,
  };
}

/**
 * Exact 2D Slab Ray-AABB intersection test used for Police & Witness Line-of-Sight checks.
 * Prevents police from magically seeing through solid skyscrapers or enterable building walls.
 */
export function segmentIntersectsAabb2D(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  box: ColliderBox,
  maxOccluderHeight = 2.0,
): boolean {
  if (box.height < maxOccluderHeight) return false;
  const minX = box.x - box.halfW;
  const maxX = box.x + box.halfW;
  const minZ = box.z - box.halfD;
  const maxZ = box.z + box.halfD;

  const dx = bx - ax;
  const dz = bz - az;

  let tmin = 0;
  let tmax = 1;

  if (Math.abs(dx) < 1e-6) {
    if (ax < minX || ax > maxX) return false;
  } else {
    const invD = 1 / dx;
    let t1 = (minX - ax) * invD;
    let t2 = (maxX - ax) * invD;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  if (Math.abs(dz) < 1e-6) {
    if (az < minZ || az > maxZ) return false;
  } else {
    const invD = 1 / dz;
    let t1 = (minZ - az) * invD;
    let t2 = (maxZ - az) * invD;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  return tmin > 0.02 && tmin < 0.98;
}

export function hasLineOfSight2D(
  observerX: number,
  observerZ: number,
  targetX: number,
  targetZ: number,
  colliders: ColliderBox[],
  observerHeightY = 1.6,
  targetHeightY = 1.6,
): boolean {
  // If both observer or target fly well above typical rooftop heights, open sky LOS applies
  const minAlt = Math.min(observerHeightY, targetHeightY);
  if (minAlt > 26) return true;
  const cutoffHeight = Math.max(2.2, Math.max(observerHeightY, targetHeightY) + 0.8);

  for (let i = 0; i < colliders.length; i++) {
    const box = colliders[i];
    if (box.doorId) continue; // doorways don't block whole sight across city block reliably unless closed wall
    if (box.height < cutoffHeight) continue;
    if (segmentIntersectsAabb2D(observerX, observerZ, targetX, targetZ, box, cutoffHeight)) {
      return false;
    }
  }
  return true;
}

export function hasLineOfSight2DGrid(
  observerX: number,
  observerZ: number,
  targetX: number,
  targetZ: number,
  grid: SpatialHashGrid,
  extraColliders?: readonly ColliderBox[],
  observerHeightY = 1.6,
  targetHeightY = 1.6,
): boolean {
  const minAlt = Math.min(observerHeightY, targetHeightY);
  if (minAlt > 26) return true;
  const candidates = grid.querySegment(observerX, observerZ, targetX, targetZ, _losScratch);
  if (extraColliders && extraColliders.length > 0) {
    for (let i = 0; i < extraColliders.length; i++) {
      candidates.push(extraColliders[i]);
    }
  }
  return hasLineOfSight2D(
    observerX,
    observerZ,
    targetX,
    targetZ,
    candidates,
    observerHeightY,
    targetHeightY,
  );
}

export function starsFromHeat(heat: number): number {
  if (heat < 12) return 0;
  if (heat < 30) return 1;
  if (heat < 52) return 2;
  if (heat < 74) return 3;
  if (heat < 90) return 4;
  return 5;
}

/**
 * Progressive Crime Handler:
 * - A SINGLE minor crime builds suspicion without immediately spawning police.
 * - Repeated minor crimes, or witnessed/reported crimes, escalate to Investigation (1 star) then Pursuit.
 * - Severe crimes escalate directly to Investigation/Pursuit depending on witness/police proximity.
 */
export function registerCrimeOffense(
  state: ProgressivePoliceState,
  severity: CrimeSeverity,
  crimeX: number,
  crimeY: number,
  crimeZ: number,
  hasWitnessOrPoliceNearby: boolean,
): ProgressivePoliceState {
  const next = { ...state };
  next.timeSinceOffense = 0;
  next.withdrawing = false;

  if (severity === 'minor') {
    next.minorCrimesCount += 1;
    if (next.stars === 0 && !hasWitnessOrPoliceNearby && next.minorCrimesCount <= 1) {
      next.suspicion = Math.min(85, next.suspicion + 45);
      next.stage = 'suspicious';
      next.lastKnownX = crimeX;
      next.lastKnownY = crimeY;
      next.lastKnownZ = crimeZ;
      return next;
    }
    next.suspicion = Math.min(100, next.suspicion + 38);
    if (next.suspicion >= 80 || next.minorCrimesCount >= 2 || hasWitnessOrPoliceNearby) {
      next.heat = Math.min(100, Math.max(next.heat, 14) + 10);
      next.stars = starsFromHeat(next.heat);
      next.lastKnownX = crimeX;
      next.lastKnownY = crimeY;
      next.lastKnownZ = crimeZ;
      next.stage = next.hasVisualContact ? 'pursuit' : 'investigating';
      next.searchRadius = Math.max(next.searchRadius, 22 + next.stars * 5);
      next.searchTimer = Math.max(next.searchTimer, 14);
      next.maxSearchTimer = Math.max(next.maxSearchTimer, next.searchTimer);
      next.searchIntensity = 1;
    }
    return next;
  }

  if (severity === 'moderate') {
    if (next.stars === 0 && !hasWitnessOrPoliceNearby) {
      next.suspicion = 100;
      next.heat = 16;
      next.stars = 1;
      next.stage = 'investigating';
    } else {
      next.heat = Math.min(100, next.heat + 22);
      next.stars = starsFromHeat(next.heat);
      next.stage = next.hasVisualContact || hasWitnessOrPoliceNearby ? 'pursuit' : 'investigating';
    }
    next.lastKnownX = crimeX;
    next.lastKnownY = crimeY;
    next.lastKnownZ = crimeZ;
    next.searchRadius = 24 + next.stars * 6;
    next.searchTimer = 16 + next.stars * 2;
    next.maxSearchTimer = Math.max(next.maxSearchTimer, next.searchTimer);
    next.searchIntensity = 1;
    return next;
  }

  // Severe crime
  next.suspicion = 100;
  next.heat = Math.min(100, Math.max(24, next.heat + 32));
  next.stars = starsFromHeat(next.heat);
  next.lastKnownX = crimeX;
  next.lastKnownY = crimeY;
  next.lastKnownZ = crimeZ;
  next.stage = hasWitnessOrPoliceNearby || next.hasVisualContact ? 'pursuit' : 'investigating';
  next.searchRadius = 26 + next.stars * 7;
  next.searchTimer = 20 + next.stars * 3;
  next.maxSearchTimer = Math.max(next.maxSearchTimer, next.searchTimer);
  next.searchIntensity = 1;
  return next;
}

export function onWitnessReportedCrime(
  state: ProgressivePoliceState,
  crimeX: number,
  crimeY: number,
  crimeZ: number,
): ProgressivePoliceState {
  const next = { ...state };
  next.withdrawing = false;
  next.heat = Math.min(100, Math.max(16, next.heat + 18));
  next.stars = starsFromHeat(next.heat);
  next.lastKnownX = crimeX;
  next.lastKnownY = crimeY;
  next.lastKnownZ = crimeZ;
  if (next.stage !== 'pursuit') {
    next.stage = 'investigating';
  }
  next.searchRadius = Math.max(next.searchRadius, 24 + next.stars * 5);
  next.searchTimer = Math.max(next.searchTimer, 16);
  next.maxSearchTimer = Math.max(next.maxSearchTimer, next.searchTimer);
  next.searchIntensity = Math.max(next.searchIntensity, 0.9);
  return next;
}

export function shouldSuppressWeaponFireCrime(opts: {
  fightingHostileEnemies: boolean;
  recentEnemyCombat: boolean;
  aimingAtHostileEnemy: boolean;
  hittingPoliceOrCivilian: boolean;
}): boolean {
  if (opts.hittingPoliceOrCivilian) return false;
  return (
    opts.fightingHostileEnemies ||
    opts.recentEnemyCombat ||
    opts.aimingAtHostileEnemy
  );
}

export interface PoliceDispatchPlan {
  groundPatrolCars: number;
  footOfficers: number;
  airInterceptors: number;
  roadblocks: number;
}

export function computeEscalatedPoliceResponse(
  stars: number,
  stage: PoliceAlertStage,
  playerAltitude: number,
  searchIntensity = 1,
): PoliceDispatchPlan {
  if (stars <= 0 || stage === 'none' || stage === 'suspicious') {
    return { groundPatrolCars: 0, footOfficers: 0, airInterceptors: 0, roadblocks: 0 };
  }
  // When search intensity drops very low during search termination, stop spawning reinforcements
  if (stage === 'searching' && searchIntensity < 0.28) {
    return { groundPatrolCars: 0, footOfficers: 0, airInterceptors: 0, roadblocks: 0 };
  }
  const airborne = playerAltitude > 6.5;
  if (stars === 1) {
    return {
      groundPatrolCars: 1,
      footOfficers: 2,
      airInterceptors: airborne ? 1 : 0,
      roadblocks: 0,
    };
  }
  if (stars === 2) {
    return {
      groundPatrolCars: 2,
      footOfficers: 3,
      airInterceptors: airborne ? 1 : 0,
      roadblocks: 0,
    };
  }
  if (stars === 3) {
    return {
      groundPatrolCars: 2,
      footOfficers: 4,
      airInterceptors: 1,
      roadblocks: 1,
    };
  }
  if (stars === 4) {
    return {
      groundPatrolCars: 3,
      footOfficers: 5,
      airInterceptors: 2,
      roadblocks: 2,
    };
  }
  return {
    groundPatrolCars: 3,
    footOfficers: 6,
    airInterceptors: 2,
    roadblocks: 2,
  };
}

export interface StealthEvalInput {
  insideBuilding: boolean;
  inUndergroundArea: boolean;
  inHidingSpot: boolean;
  inAlley: boolean;
  onRooftop: boolean;
  discreetParking: boolean;
  isCrouching: boolean;
  vehicleSwapped: boolean;
  outfitDisguised: boolean;
}

export interface StealthEvalResult extends StealthStatusSnapshot {
  decayMultiplier: number;
  hideAirUnits: boolean;
}

export function evaluatePlayerStealth(input: StealthEvalInput): StealthEvalResult {
  let detectionMult = 1.0;
  let decayMultiplier = 1.0;
  let reason: string | null = null;
  let concealed = false;

  if (input.inUndergroundArea) {
    concealed = true;
    detectionMult *= 0.28;
    decayMultiplier *= 2.05;
    reason = 'Underground Cover';
  } else if (input.insideBuilding) {
    concealed = true;
    detectionMult *= 0.34;
    decayMultiplier *= 1.85;
    reason = 'Inside Building';
  } else if (input.inHidingSpot) {
    concealed = true;
    detectionMult *= 0.32;
    decayMultiplier *= 1.9;
    reason = 'Hiding Cover';
  } else if (input.discreetParking) {
    concealed = true;
    detectionMult *= 0.45;
    decayMultiplier *= 1.7;
    reason = 'Discreet Parking';
  } else if (input.onRooftop) {
    concealed = true;
    detectionMult *= 0.52;
    decayMultiplier *= 1.5;
    reason = 'Rooftop Escape';
  } else if (input.inAlley) {
    concealed = true;
    detectionMult *= 0.56;
    decayMultiplier *= 1.45;
    reason = 'Alley Shadow';
  }

  if (input.isCrouching) {
    detectionMult *= 0.62;
    decayMultiplier *= 1.32;
    if (!reason) reason = 'Low Profile';
    concealed = true;
  }

  if (input.vehicleSwapped) {
    detectionMult *= 0.6;
    decayMultiplier *= 1.35;
    if (!reason) reason = 'Vehicle Swapped';
    concealed = true;
  }

  if (input.outfitDisguised) {
    detectionMult *= 0.65;
    decayMultiplier *= 1.3;
    if (!reason) reason = 'Disguised';
    concealed = true;
  }

  return {
    concealed,
    reason,
    detectionMult: Math.max(0.2, Math.min(1, Number(detectionMult.toFixed(2)))),
    disguised: input.outfitDisguised,
    vehicleSwapped: input.vehicleSwapped,
    decayMultiplier: Math.min(3.2, Number(decayMultiplier.toFixed(2))),
    hideAirUnits: input.inUndergroundArea || input.insideBuilding,
  };
}

export function notifyVehicleOrOutfitSwitch(
  state: ProgressivePoliceState,
  opts: {
    newVehicleId?: string | null;
    newOutfitIndex?: number;
  },
): { next: ProgressivePoliceState; triggered: boolean; kind: 'vehicle' | 'outfit' | null } {
  if (state.stars <= 0 || state.hasVisualContact) {
    return { next: state, triggered: false, kind: null };
  }
  const next = { ...state };
  if (
    opts.newVehicleId !== undefined &&
    opts.newVehicleId !== null &&
    opts.newVehicleId !== state.flaggedVehicleId &&
    !state.vehicleSwapUsed
  ) {
    next.vehicleSwapUsed = true;
    next.flaggedVehicleId = opts.newVehicleId;
    next.searchTimer = Math.max(2.5, next.searchTimer * 0.58);
    next.heat = Math.max(12, next.heat - 12);
    next.stars = starsFromHeat(next.heat);
    if (next.stage === 'pursuit') next.stage = 'searching';
    return { next, triggered: true, kind: 'vehicle' };
  }
  if (
    opts.newOutfitIndex !== undefined &&
    opts.newOutfitIndex !== state.flaggedOutfitIndex &&
    !state.disguiseUsed
  ) {
    next.disguiseUsed = true;
    next.flaggedOutfitIndex = opts.newOutfitIndex;
    next.searchTimer = Math.max(2.2, next.searchTimer * 0.55);
    next.heat = Math.max(12, next.heat - 14);
    next.stars = starsFromHeat(next.heat);
    if (next.stage === 'pursuit') next.stage = 'searching';
    return { next, triggered: true, kind: 'outfit' };
  }
  return { next: state, triggered: false, kind: null };
}

/**
 * Pure per-tick state transition for progressive police pursuit, search decay, & termination:
 * - Updates visual contact tracking
 * - Transitions pursuit -> searching when LOS is lost for > 2.2s
 * - Gradually reduces searchIntensity & searchRadius as police fail to find new evidence
 * - Accelerates termination when player uses hiding spots, underground areas, rooftops, alleys, or leaves search zone
 * - Clears stars & triggers police withdrawal once search terminates
 */
export function stepProgressivePoliceState(
  state: ProgressivePoliceState,
  dt: number,
  playerX: number,
  playerY: number,
  playerZ: number,
  anyPoliceHasVisual: boolean,
  playerCrouching: boolean,
  stealthOpts?: { decayMultiplier?: number },
): ProgressivePoliceState {
  const next = { ...state };
  next.timeSinceOffense += dt;
  next.hasVisualContact = anyPoliceHasVisual;

  // Pre-star suspicion decays quietly if player behaves
  if (next.stars === 0) {
    next.searchIntensity = 0;
    if (next.timeSinceOffense > 5) {
      next.suspicion = Math.max(0, next.suspicion - dt * 14);
      if (next.suspicion <= 1) {
        next.stage = 'none';
        next.minorCrimesCount = 0;
        next.lastKnownX = null;
        next.lastKnownZ = null;
      }
    }
    return next;
  }

  if (anyPoliceHasVisual) {
    next.timeSinceVisual = 0;
    next.lastKnownX = playerX;
    next.lastKnownY = playerY;
    next.lastKnownZ = playerZ;
    next.stage = 'pursuit';
    const maxDuration = 14 + next.stars * 2.5;
    next.searchTimer = maxDuration;
    next.maxSearchTimer = maxDuration;
    next.searchIntensity = 1;
    next.withdrawing = false;
    next.searchRadius = 24 + next.stars * 6;
    return next;
  }

  next.timeSinceVisual += dt;

  // Police reached or lost sight -> transition to searching around lastKnown
  if (next.stage === 'pursuit' && next.timeSinceVisual >= 2.2) {
    next.stage = 'searching';
  }

  if (next.stage === 'investigating' || next.stage === 'searching') {
    const distFromLast =
      next.lastKnownX !== null && next.lastKnownZ !== null
        ? Math.hypot(playerX - next.lastKnownX, playerZ - next.lastKnownZ)
        : 999;
    const outsideZone = distFromLast > next.searchRadius;
    const stealthBoost = stealthOpts?.decayMultiplier ?? (playerCrouching ? 1.35 : 1.0);
    const rate = (outsideZone ? 2.15 : 0.78) * stealthBoost;

    next.searchTimer = Math.max(0, next.searchTimer - dt * rate);
    const denom = Math.max(1, next.maxSearchTimer);
    next.searchIntensity = Math.max(0, Math.min(1, next.searchTimer / denom));
    // Search zone narrows down gradually as search loses momentum
    const baseRadius = 24 + next.stars * 6;
    next.searchRadius = Math.max(12, baseRadius * (0.45 + 0.55 * next.searchIntensity));

    // When search intensity gets low (<18%), police begin pulling back
    if (next.searchIntensity <= 0.18) {
      next.withdrawing = true;
    }

    if (next.searchTimer <= 0 && next.timeSinceOffense > 3.5) {
      next.heat = 0;
      next.suspicion = 0;
      next.stars = 0;
      next.stage = 'none';
      next.searchIntensity = 0;
      next.withdrawing = true;
      next.lastKnownX = null;
      next.lastKnownZ = null;
      next.minorCrimesCount = 0;
      next.disguiseUsed = false;
      next.vehicleSwapUsed = false;
      next.flaggedVehicleId = null;
    }
  }

  return next;
}

export function determineUnitAiState(
  globalStage: PoliceAlertStage,
  unitSeesPlayer: boolean,
  isRoadblockUnit: boolean,
  withdrawing = false,
): PoliceAiState {
  if (withdrawing) return 'withdraw';
  if (globalStage === 'none' || globalStage === 'suspicious') return 'patrol';
  if (isRoadblockUnit && !unitSeesPlayer) return 'roadblock';
  if (unitSeesPlayer) return 'pursue';
  if (globalStage === 'investigating') return 'investigate';
  return 'search';
}

export function computeArrestBailCost(stars: number): number {
  return Math.max(100, Math.round(stars) * 160);
}

export function computePrisonSentenceSec(stars: number): number {
  return 14 + Math.max(1, Math.round(stars)) * 4;
}

export function stepArrestProgress(
  currentProgress: number,
  dt: number,
  opts: {
    policeStars: number;
    nearestOfficerDist: number;
    officerHasLos: boolean;
    playerSpeed: number;
    playerHp: number;
    maxHp: number;
    inVehicle: boolean;
    surrendering: boolean;
  },
): { progress: number; stage: ArrestStage; busted: boolean } {
  if (opts.policeStars <= 0) {
    return { progress: 0, stage: 'none', busted: false };
  }

  let next = currentProgress;
  const lowHp = opts.playerHp <= opts.maxHp * 0.25;
  const onFootCapture =
    !opts.inVehicle &&
    opts.officerHasLos &&
    opts.nearestOfficerDist <= (lowHp ? 6.5 : 4.6) &&
    opts.playerSpeed < 3.6;
  const pinnedInVehicle =
    opts.inVehicle &&
    opts.officerHasLos &&
    opts.nearestOfficerDist <= 6.2 &&
    opts.playerSpeed < 2.2;

  if (opts.surrendering && opts.nearestOfficerDist <= 26) {
    next = Math.min(1, next + dt * 0.85);
  } else if (onFootCapture) {
    const rate = lowHp ? 0.65 : 0.46;
    next = Math.min(1, next + dt * rate);
  } else if (pinnedInVehicle) {
    next = Math.min(1, next + dt * 0.36);
  } else {
    next = Math.max(0, next - dt * 0.7);
  }

  if (next >= 1) {
    return { progress: 1, stage: 'busted', busted: true };
  }
  if (next >= 0.45) {
    return { progress: next, stage: 'cuffing', busted: false };
  }
  if (next > 0.05) {
    return { progress: next, stage: 'warning', busted: false };
  }
  return { progress: 0, stage: 'none', busted: false };
}
