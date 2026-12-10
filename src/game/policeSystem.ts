import type {
  ColliderBox,
  CrimeSeverity,
  PoliceAiState,
  PoliceAlertStage,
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
  timeSinceOffense: number;
  timeSinceVisual: number;
  hasVisualContact: boolean;
  minorCrimesCount: number;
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
    timeSinceOffense: 99,
    timeSinceVisual: 99,
    hasVisualContact: false,
    minorCrimesCount: 0,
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
 * - A SINGLE minor crime (e.g., punching empty air/prop, misfiring once, stealing empty parked car)
 *   raises `suspicion` (or starts a witness alert) WITHOUT immediately spawning police (stars stay 0).
 * - Repeated minor crimes, or witnessed/reported crimes, escalate to Investigation (1 star) then Pursuit.
 * - Severe crimes (murder, blowing up vehicle, shooting police) escalate directly to Pursuit.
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

  if (severity === 'minor') {
    next.minorCrimesCount += 1;
    // First minor crime alone builds suspicion & alerts witness rather than spawning SWAT/cops instantly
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
    return next;
  }

  // Severe crime (homicide, police assault, explosion)
  next.suspicion = 100;
  next.heat = Math.min(100, Math.max(24, next.heat + 32));
  next.stars = starsFromHeat(next.heat);
  next.lastKnownX = crimeX;
  next.lastKnownY = crimeY;
  next.lastKnownZ = crimeZ;
  next.stage = hasWitnessOrPoliceNearby || next.hasVisualContact ? 'pursuit' : 'investigating';
  next.searchRadius = 26 + next.stars * 7;
  next.searchTimer = 20 + next.stars * 3;
  return next;
}

export function onWitnessReportedCrime(
  state: ProgressivePoliceState,
  crimeX: number,
  crimeY: number,
  crimeZ: number,
): ProgressivePoliceState {
  const next = { ...state };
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
  return next;
}

/**
 * Fighting hostile Syndicate enemies (gunships, enforcers, drones, gang targets)
 * must NOT alert police. Police only respond when the player commits an actual
 * crime (harming civilians/police, hijacking vehicles, robbing vaults, or reckless
 * street gunfire with no hostile combat active).
 */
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
): PoliceDispatchPlan {
  if (stars <= 0 || stage === 'none' || stage === 'suspicious') {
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

/**
 * Pure per-tick state transition for progressive police pursuit & escape:
 * - Updates visual contact tracking
 * - Transitions pursuit -> searching when LOS is lost for > 2.2s
 * - Decays search timer faster when player leaves the last-known search radius!
 * - Clears stars completely once search timer expires or player hides inside safehouse.
 */
export function stepProgressivePoliceState(
  state: ProgressivePoliceState,
  dt: number,
  playerX: number,
  playerY: number,
  playerZ: number,
  anyPoliceHasVisual: boolean,
  playerCrouching: boolean,
): ProgressivePoliceState {
  const next = { ...state };
  next.timeSinceOffense += dt;
  next.hasVisualContact = anyPoliceHasVisual;

  // Pre-star suspicion decays quietly if player behaves
  if (next.stars === 0) {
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
    next.searchTimer = 14 + next.stars * 2.5;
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
    const stealthBoost = playerCrouching ? 1.35 : 1.0;
    const rate = (outsideZone ? 2.1 : 0.72) * stealthBoost;

    next.searchTimer = Math.max(0, next.searchTimer - dt * rate);
    if (next.searchTimer <= 0 && next.timeSinceOffense > 4) {
      next.heat = 0;
      next.suspicion = 0;
      next.stars = 0;
      next.stage = 'none';
      next.lastKnownX = null;
      next.lastKnownZ = null;
      next.minorCrimesCount = 0;
    }
  }

  return next;
}

export function determineUnitAiState(
  globalStage: PoliceAlertStage,
  unitSeesPlayer: boolean,
  isRoadblockUnit: boolean,
): PoliceAiState {
  if (globalStage === 'none' || globalStage === 'suspicious') return 'patrol';
  if (isRoadblockUnit && !unitSeesPlayer) return 'roadblock';
  if (unitSeesPlayer) return 'pursue';
  if (globalStage === 'investigating') return 'investigate';
  return 'search';
}
