import type {
  ColliderBox,
  VehicleFlightMode,
  VehicleHandlingSpec,
  VehicleKind,
} from './types';
import { groundHeightAt, PLAYABLE_RADIUS } from './worldData';

export const VEHICLE_SPECS: Record<VehicleKind, VehicleHandlingSpec> = {
  rickshaw: {
    kind: 'rickshaw',
    label: 'Surya Auto-Hover',
    maxSpeed: 21,
    accel: 16,
    brakeDecel: 26,
    turnRate: 2.85,
    maxHull: 120,
    flightTopSpeed: 28,
    flightAccel: 22,
    climbSpeed: 12,
    maxAltitude: 52,
    weaponCooldown: 0.24,
    weaponDamage: 22,
  },
  interceptor: {
    kind: 'interceptor',
    label: 'Garuda GT-2099',
    maxSpeed: 31,
    accel: 22,
    brakeDecel: 32,
    turnRate: 2.5,
    maxHull: 165,
    flightTopSpeed: 38,
    flightAccel: 28,
    climbSpeed: 15,
    maxAltitude: 65,
    weaponCooldown: 0.16,
    weaponDamage: 28,
  },
  sedan: {
    kind: 'sedan',
    label: 'Indra Taxi Cruiser',
    maxSpeed: 24,
    accel: 17,
    brakeDecel: 28,
    turnRate: 2.4,
    maxHull: 145,
    flightTopSpeed: 31,
    flightAccel: 23,
    climbSpeed: 13,
    maxAltitude: 56,
    weaponCooldown: 0.22,
    weaponDamage: 24,
  },
  police_car: {
    kind: 'police_car',
    label: 'Surya Police Interceptor',
    maxSpeed: 29,
    accel: 21,
    brakeDecel: 30,
    turnRate: 2.65,
    maxHull: 190,
    flightTopSpeed: 36,
    flightAccel: 27,
    climbSpeed: 14,
    maxAltitude: 62,
    weaponCooldown: 0.18,
    weaponDamage: 26,
  },
};

export interface VehiclePhysicsState {
  kind: VehicleKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  heading: number;
  speed: number;
  hull: number;
  maxHull: number;
  flightMode: VehicleFlightMode;
  hoverLock: boolean;
  pitch: number; // visual/suspension pitch
  roll: number; // visual/suspension roll
  boostCharge: number;
  wrecked: boolean;
}

export type VehicleDamageTier = 'normal' | 'damaged' | 'burning' | 'wrecked';

export function getVehicleDamageTier(hull: number, maxHull: number): VehicleDamageTier {
  if (hull <= 0) return 'wrecked';
  const ratio = hull / Math.max(1, maxHull);
  if (ratio < 0.25) return 'burning';
  if (ratio < 0.55) return 'damaged';
  return 'normal';
}

export function createVehiclePhysicsState(
  kind: VehicleKind,
  x: number,
  z: number,
  heading: number,
): VehiclePhysicsState {
  const spec = VEHICLE_SPECS[kind];
  return {
    kind,
    x,
    y: groundHeightAt(x, z),
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    heading,
    speed: 0,
    hull: spec.maxHull,
    maxHull: spec.maxHull,
    flightMode: 'ground',
    hoverLock: true,
    pitch: 0,
    roll: 0,
    boostCharge: 100,
    wrecked: false,
  };
}

export function toggleVehicleFlightMode(state: VehiclePhysicsState): VehiclePhysicsState {
  if (state.wrecked) return state;
  const next = { ...state };
  if (next.flightMode === 'ground' || next.flightMode === 'landing') {
    next.flightMode = 'takeoff';
    next.vy = Math.max(next.vy, 7.5);
    next.hoverLock = true;
  } else {
    next.flightMode = 'landing';
  }
  return next;
}

export interface VehicleInputControls {
  throttle: number; // -1..1
  steer: number; // -1..1
  ascend: boolean;
  descend: boolean;
  boost: boolean;
  handbrake: boolean;
}

export interface VehicleStepResult {
  next: VehiclePhysicsState;
  collidedBuilding: boolean;
  impactSeverity: number;
}

/**
 * Pure simulation step for ANY vehicle across Ground Driving and Universal VTOL Flight Mode.
 */
export function stepVehiclePhysics(
  state: VehiclePhysicsState,
  input: VehicleInputControls,
  dt: number,
  colliders: ColliderBox[],
  openDoors?: Set<string>,
  minWorldRadius = PLAYABLE_RADIUS - 2.4,
): VehicleStepResult {
  const spec = VEHICLE_SPECS[state.kind];
  const next = { ...state };
  const tier = getVehicleDamageTier(next.hull, next.maxHull);

  if (next.wrecked || tier === 'wrecked') {
    next.wrecked = true;
    next.speed *= Math.max(0, 1 - dt * 4);
    next.vx *= Math.max(0, 1 - dt * 4);
    next.vz *= Math.max(0, 1 - dt * 4);
    const groundY = groundHeightAt(next.x, next.z);
    if (next.y > groundY) {
      next.vy -= 18 * dt;
      next.y = Math.max(groundY, next.y + next.vy * dt);
    } else {
      next.vy = 0;
    }
    next.flightMode = 'ground';
    return { next, collidedBuilding: false, impactSeverity: 0 };
  }

  const dmgHandlingMul = tier === 'burning' ? 0.68 : tier === 'damaged' ? 0.86 : 1.0;
  const boosting = input.boost && next.boostCharge > 6 && (input.throttle > 0.1 || next.flightMode !== 'ground');
  if (boosting) {
    next.boostCharge = Math.max(0, next.boostCharge - dt * 28);
  } else {
    next.boostCharge = Math.min(100, next.boostCharge + dt * 15);
  }

  const boostMul = boosting ? 1.38 : 1.0;
  const terrainY = groundHeightAt(next.x, next.z);
  const alt = Math.max(0, next.y - terrainY);

  if (next.flightMode === 'ground') {
    const topSpeed = spec.maxSpeed * boostMul * dmgHandlingMul;
    const targetSpeed = input.throttle * topSpeed;

    if (input.handbrake) {
      next.speed = moveToward(next.speed, 0, spec.brakeDecel * 1.45 * dt);
    } else if (Math.abs(input.throttle) > 0.05) {
      const rate = Math.sign(input.throttle) !== Math.sign(next.speed) && Math.abs(next.speed) > 1
        ? spec.brakeDecel
        : spec.accel * boostMul;
      next.speed = moveToward(next.speed, targetSpeed, rate * dt);
    } else {
      next.speed = moveToward(next.speed, 0, 8.5 * dt);
    }

    const speedTurnFactor = Math.min(1, Math.abs(next.speed) / 4.5);
    const revSign = next.speed >= -0.3 ? 1 : -1;
    next.heading += input.steer * spec.turnRate * dmgHandlingMul * speedTurnFactor * revSign * dt;

    next.vx = Math.sin(next.heading) * next.speed;
    next.vz = Math.cos(next.heading) * next.speed;
    next.x += next.vx * dt;
    next.z += next.vz * dt;
    next.y = groundHeightAt(next.x, next.z);
    next.vy = 0;

    // Suspension pitch & roll on accel/brake/cornering
    const accelPitch = -input.throttle * 0.045;
    const turnRoll = -input.steer * speedTurnFactor * 0.065;
    next.pitch += (accelPitch - next.pitch) * Math.min(1, dt * 8);
    next.roll += (turnRoll - next.roll) * Math.min(1, dt * 8);
  } else {
    // VTOL Flight Mode (Takeoff -> Flying -> Landing)
    if (next.flightMode === 'takeoff') {
      next.vy = Math.min(spec.climbSpeed, next.vy + 22 * dt);
      if (alt >= 5.5) {
        next.flightMode = 'flying';
      }
    } else if (next.flightMode === 'landing') {
      next.vy = Math.max(-11, next.vy - 18 * dt);
      if (alt <= 0.25) {
        next.y = terrainY;
        next.vy = 0;
        next.flightMode = 'ground';
      }
    } else {
      let targetVy = 0;
      if (input.ascend) targetVy = spec.climbSpeed;
      else if (input.descend) targetVy = -spec.climbSpeed * 0.9;
      else if (!next.hoverLock) targetVy = -3.8; // gentle sink when hover assist off

      // Damage-induced subtle vertical wobble when severely damaged
      if (tier === 'burning') {
        targetVy += Math.sin(next.x * 0.35 + next.z * 0.35) * 1.4;
      }

      next.vy += (targetVy - next.vy) * Math.min(1, dt * 6);
    }

    next.y = Math.max(terrainY, Math.min(terrainY + spec.maxAltitude, next.y + next.vy * dt));
    if (next.flightMode === 'landing' && next.y <= terrainY + 0.05) {
      next.y = terrainY;
      next.vy = 0;
      next.flightMode = 'ground';
    }

    const turnRateFlight = spec.turnRate * 0.95 * dmgHandlingMul;
    next.heading += input.steer * turnRateFlight * dt;

    const topAir = spec.flightTopSpeed * boostMul * dmgHandlingMul;
    const targetAirSpeed = input.throttle * topAir;
    if (Math.abs(input.throttle) > 0.05) {
      next.speed = moveToward(next.speed, targetAirSpeed, spec.flightAccel * boostMul * dt);
    } else {
      next.speed = moveToward(next.speed, 0, 10.5 * dt);
    }

    next.vx = Math.sin(next.heading) * next.speed;
    next.vz = Math.cos(next.heading) * next.speed;
    next.x += next.vx * dt;
    next.z += next.vz * dt;

    // Aerodynamic banking & pitch
    const bankRoll = -input.steer * 0.26 * Math.min(1, 0.4 + Math.abs(next.speed) / 18);
    const nosePitch = input.throttle * 0.16 - next.vy * 0.015;
    next.pitch += (nosePitch - next.pitch) * Math.min(1, dt * 6);
    next.roll += (bankRoll - next.roll) * Math.min(1, dt * 6);
  }

  // Clamp playable perimeter
  const rDist = Math.hypot(next.x, next.z);
  if (rDist > minWorldRadius) {
    const s = minWorldRadius / rDist;
    next.x *= s;
    next.z *= s;
    next.speed *= 0.65;
  }

  // 3D AABB Building Collision (blocks ground AND low-altitude flight; flying ABOVE roof clears!)
  let collidedBuilding = false;
  let impactSeverity = 0;
  const radius = next.kind === 'rickshaw' ? 1.35 : 1.75;
  const vehicleBottomY = next.y + 0.25;

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.doorId && openDoors?.has(c.doorId)) continue;
    // If vehicle is hovering cleanly above the building roof, clear!
    if (vehicleBottomY >= c.height + 0.35) continue;

    const minX = c.x - c.halfW;
    const maxX = c.x + c.halfW;
    const minZ = c.z - c.halfD;
    const maxZ = c.z + c.halfD;

    const cx = Math.max(minX, Math.min(next.x, maxX));
    const cz = Math.max(minZ, Math.min(next.z, maxZ));
    const dx = next.x - cx;
    const dz = next.z - cz;
    const dSq = dx * dx + dz * dz;

    if (dSq < radius * radius) {
      collidedBuilding = true;
      impactSeverity = Math.max(impactSeverity, Math.abs(next.speed));

      // Check if scraping rooftop surface instead of hitting vertical side wall
      if (next.flightMode !== 'ground' && next.y >= c.height - 0.8 && next.vy <= 0) {
        next.y = c.height + 0.1;
        next.vy = Math.max(0, next.vy);
      } else if (dSq > 1e-6) {
        const d = Math.sqrt(dSq);
        const ov = radius - d;
        next.x += (dx / d) * ov;
        next.z += (dz / d) * ov;
      } else {
        next.x = c.x + (next.x >= c.x ? c.halfW + radius : -(c.halfW + radius));
      }
      next.speed *= 0.35;
    }
  }

  if (collidedBuilding && impactSeverity > 9) {
    const dmg = Math.round((impactSeverity - 8) * 1.35);
    next.hull = Math.max(0, next.hull - dmg);
    if (next.hull <= 0) {
      next.wrecked = true;
      next.flightMode = 'ground';
    }
  }

  return { next, collidedBuilding, impactSeverity };
}

function moveToward(cur: number, target: number, maxDelta: number): number {
  if (Math.abs(target - cur) <= maxDelta) return target;
  return cur + Math.sign(target - cur) * maxDelta;
}
