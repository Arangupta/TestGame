import {
  CENTRAL_PARK_ZONE,
  HARBOUR_BASIN,
  HARBOUR_PIERS,
  MID_HIGHWAY_RADIUS,
  PERIMETER_HIGHWAY_RADIUS,
} from './worldExpansion';

export type WaterZoneKind = 'none' | 'ganga' | 'dal_lake' | 'park_lake' | 'harbour';

export interface WaterSample {
  inWater: boolean;
  zone: WaterZoneKind;
  surfaceY: number;
  depth: number;
}

export interface MeleeComboState {
  stage: 0 | 1 | 2 | 3;
  windowTimer: number;
  activeTimer: number;
}

export interface MeleeStrikeSpec {
  stage: 1 | 2 | 3;
  label: string;
  damageMultiplier: number;
  durationSec: number;
  cooldownSec: number;
  knockbackForce: number;
  lungeSpeed: number;
  rangeBonus: number;
  hitstopSec: number;
}

const EXPRESSWAY_BRIDGE_CENTERS: readonly { bz: number; yaw: number }[] = [
  { bz: -83.4, yaw: 0.81 },
  { bz: 83.4, yaw: -0.81 },
];

export function isOnGangaBridgeOrPier(x: number, z: number): boolean {
  // Lakshman-Jhula Suspension Bridge along East Boulevard (z = 0)
  if (x >= 64.5 && x <= 113.5 && Math.abs(z) <= 6.2) {
    return true;
  }
  // Secondary East-West Avenue Bridges at z = +-240 and z = +-520
  if (
    x >= 64.5 &&
    x <= 113.5 &&
    (Math.abs(Math.abs(z) - 240) <= 8.5 || Math.abs(Math.abs(z) - 520) <= 8.5)
  ) {
    return true;
  }
  // Waterfront Viewing Pier jutting from East Shore at z = 42
  if (x >= 97.8 && x <= 112.5 && z >= 38.0 && z <= 46.0) {
    return true;
  }
  // Mid-City (r=420) and Grand Trunk Perimeter (r=780) Ring Bridges over Cyber-Ganga
  const r = Math.hypot(x, z);
  if (Math.abs(r - MID_HIGHWAY_RADIUS) <= 9.5 || Math.abs(r - PERIMETER_HIGHWAY_RADIUS) <= 10.5) {
    return true;
  }
  // Twin Inner Surya Ring Expressway Bridges (r=122)
  const dx = x - 89;
  for (const b of EXPRESSWAY_BRIDGE_CENTERS) {
    const dz = z - b.bz;
    const cosY = Math.cos(b.yaw);
    const sinY = Math.sin(b.yaw);
    const localX = dx * cosY - dz * sinY;
    const localZ = dx * sinY + dz * cosY;
    if (Math.abs(localX) <= 29.2 && Math.abs(localZ) <= 7.7) {
      return true;
    }
  }
  return false;
}

export function isOnHarbourPierOrCauseway(x: number, z: number): boolean {
  for (const p of HARBOUR_PIERS) {
    if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ) {
      return true;
    }
  }
  const r = Math.hypot(x, z);
  if (Math.abs(r - PERIMETER_HIGHWAY_RADIUS) <= 10.5) {
    return true;
  }
  return false;
}

/**
 * Samples water zones (Cyber-Ganga channel, Dal Lake oasis, Central Park lake, and Sangam Harbour)
 * while keeping bridges, ghats, and container piers cleanly walkable and dry.
 */
export function getWaterSampleAt(x: number, z: number): WaterSample {
  if (x >= 71.2 && x <= 106.9 && Math.abs(z) <= 915 && !isOnGangaBridgeOrPier(x, z)) {
    const bankDist = Math.min(x - 71.2, 106.9 - x);
    const depth = bankDist < 2.2 ? 0.55 : 1.15;
    return {
      inWater: true,
      zone: 'ganga',
      surfaceY: -0.35,
      depth,
    };
  }

  // Dal Lake Oasis at (-40, 44), inner basin 21.2m x 17.2m
  if (Math.abs(x + 40) <= 10.6 && Math.abs(z - 44) <= 8.6) {
    return {
      inWater: true,
      zone: 'dal_lake',
      surfaceY: 0.24,
      depth: 0.48,
    };
  }

  // Surya Central Park Botanical Lake
  const parkLakeDist = Math.hypot(x - CENTRAL_PARK_ZONE.lakeX, z - CENTRAL_PARK_ZONE.lakeZ);
  if (parkLakeDist <= CENTRAL_PARK_ZONE.lakeRadius) {
    const shoreDist = CENTRAL_PARK_ZONE.lakeRadius - parkLakeDist;
    return {
      inWater: true,
      zone: 'park_lake',
      surfaceY: 0.08,
      depth: shoreDist < 3 ? 0.45 : 0.88,
    };
  }

  // Sangam Deep Harbour Basin (with walkable concrete container piers & perimeter causeway bridge)
  if (
    x >= HARBOUR_BASIN.minX &&
    x <= HARBOUR_BASIN.maxX &&
    z >= HARBOUR_BASIN.minZ &&
    z <= HARBOUR_BASIN.maxZ &&
    !isOnHarbourPierOrCauseway(x, z)
  ) {
    const edgeDist = Math.min(
      x - HARBOUR_BASIN.minX,
      HARBOUR_BASIN.maxX - x,
      z - HARBOUR_BASIN.minZ,
      HARBOUR_BASIN.maxZ - z,
    );
    return {
      inWater: true,
      zone: 'harbour',
      surfaceY: -0.35,
      depth: edgeDist < 3.0 ? 0.65 : 1.45,
    };
  }

  return {
    inWater: false,
    zone: 'none',
    surfaceY: 0,
    depth: 0,
  };
}

export function advanceMeleeCombo(
  state: MeleeComboState,
): { next: MeleeComboState; strike: MeleeStrikeSpec } {
  const nextStage =
    state.windowTimer > 0 && state.stage > 0 && state.stage < 3
      ? ((state.stage + 1) as 1 | 2 | 3)
      : 1;

  const specs: Record<1 | 2 | 3, MeleeStrikeSpec> = {
    1: {
      stage: 1,
      label: 'Left Jab',
      damageMultiplier: 1.0,
      durationSec: 0.24,
      cooldownSec: 0.23,
      knockbackForce: 18,
      lungeSpeed: 4.5,
      rangeBonus: 0,
      hitstopSec: 0,
    },
    2: {
      stage: 2,
      label: 'Right Cross',
      damageMultiplier: 1.18,
      durationSec: 0.26,
      cooldownSec: 0.25,
      knockbackForce: 22,
      lungeSpeed: 5.8,
      rangeBonus: 0.2,
      hitstopSec: 0.025,
    },
    3: {
      stage: 3,
      label: 'Vajra Uppercut',
      damageMultiplier: 1.55,
      durationSec: 0.36,
      cooldownSec: 0.38,
      knockbackForce: 32,
      lungeSpeed: 7.4,
      rangeBonus: 0.45,
      hitstopSec: 0.05,
    },
  };

  const strike = specs[nextStage];
  return {
    strike,
    next: {
      stage: nextStage,
      windowTimer: 0.9,
      activeTimer: strike.durationSec,
    },
  };
}

export function tickMeleeComboState(state: MeleeComboState, dt: number): MeleeComboState {
  const activeTimer = Math.max(0, state.activeTimer - dt);
  const windowTimer = Math.max(0, state.windowTimer - dt);
  return {
    stage: windowTimer <= 0 ? 0 : state.stage,
    windowTimer,
    activeTimer,
  };
}

export interface VehicleBodyInput {
  x: number;
  z: number;
  vx: number;
  vz: number;
  speed: number;
  mass: number;
}

export interface VehicleCollisionOutcome {
  collided: boolean;
  ax: number;
  az: number;
  avx: number;
  avz: number;
  aSpeed: number;
  bx: number;
  bz: number;
  bvx: number;
  bvz: number;
  bSpeed: number;
  impactSpeed: number;
}

/**
 * Resolves 2D elastic/inelastic momentum transfer between two ground vehicles
 * so traffic & police interceptors deflect and crunch rather than phasing through.
 */
export function resolveVehicleCollisionImpulse(
  a: VehicleBodyInput,
  b: VehicleBodyInput,
  minSep = 2.65,
  restitution = 0.42,
): VehicleCollisionOutcome {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const dist = Math.hypot(dx, dz);

  if (dist >= minSep) {
    return {
      collided: false,
      ax: a.x,
      az: a.z,
      avx: a.vx,
      avz: a.vz,
      aSpeed: a.speed,
      bx: b.x,
      bz: b.z,
      bvx: b.vx,
      bvz: b.vz,
      bSpeed: b.speed,
      impactSpeed: 0,
    };
  }

  const nx = dist > 1e-4 ? dx / dist : 1;
  const nz = dist > 1e-4 ? dz / dist : 0;
  const overlap = minSep - dist;
  const totalMass = Math.max(0.2, a.mass + b.mass);
  const aShare = b.mass / totalMass;
  const bShare = a.mass / totalMass;

  const ax = a.x - nx * overlap * aShare;
  const az = a.z - nz * overlap * aShare;
  const bx = b.x + nx * overlap * bShare;
  const bz = b.z + nz * overlap * bShare;

  const rvx = b.vx - a.vx;
  const rvz = b.vz - a.vz;
  const velAlongNormal = rvx * nx + rvz * nz;

  if (velAlongNormal > 0) {
    return {
      collided: true,
      ax,
      az,
      avx: a.vx,
      avz: a.vz,
      aSpeed: a.speed,
      bx,
      bz,
      bvx: b.vx,
      bvz: b.vz,
      bSpeed: b.speed,
      impactSpeed: 0,
    };
  }

  const j = (-(1 + restitution) * velAlongNormal) / (1 / a.mass + 1 / b.mass);
  const impulseX = j * nx;
  const impulseZ = j * nz;

  const avx = a.vx - impulseX / a.mass;
  const avz = a.vz - impulseZ / a.mass;
  const bvx = b.vx + impulseX / b.mass;
  const bvz = b.vz + impulseZ / b.mass;

  return {
    collided: true,
    ax,
    az,
    avx,
    avz,
    aSpeed: a.speed * 0.58,
    bx,
    bz,
    bvx,
    bvz,
    bSpeed: b.speed * 0.58,
    impactSpeed: Math.abs(velAlongNormal),
  };
}

/**
 * Checks whether the central Plaza traffic lights are stopping traffic along
 * North-South vs East-West avenues near the intersection approaches (r ~ 18..28m).
 */
export function isTrafficIntersectionRed(
  x: number,
  z: number,
  heading: number,
  elapsedSec: number,
): boolean {
  const r = Math.hypot(x, z);
  // Inner boulevard ring intersects NS (x ~ 0) and EW (z ~ 0) approaches near Plaza
  if (r < 17.5 || r > 27.5) return false;

  const tlPhase = ((elapsedSec % 14) + 14) % 14;
  const nsGreen = tlPhase < 6.4;
  const ewGreen = tlPhase >= 7.0 && tlPhase < 13.4;

  const movingMoreNs = Math.abs(Math.cos(heading)) >= Math.abs(Math.sin(heading));
  return movingMoreNs ? !nsGreen : !ewGreen;
}
