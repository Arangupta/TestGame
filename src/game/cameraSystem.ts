import type { CameraViewMode, ColliderBox, VehicleKind } from './types';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function normalizeAngleRad(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function clampCameraPitch(
  pitch: number,
  mode: CameraViewMode,
  inVehicle: boolean,
  isFlying: boolean,
): number {
  if (mode === 'first_person') {
    return inVehicle
      ? clampNumber(pitch, -0.58, 0.52)
      : clampNumber(pitch, -1.24, 1.24);
  }
  if (inVehicle && isFlying) {
    return clampNumber(pitch, -0.45, 0.95);
  }
  if (inVehicle) {
    return clampNumber(pitch, -0.22, 0.85);
  }
  return clampNumber(pitch, -0.28, 0.95);
}

export function applyMouseLookDelta(
  yaw: number,
  pitch: number,
  dx: number,
  dy: number,
  sensitivity: number,
  mode: CameraViewMode,
  inVehicle: boolean,
  isFlying: boolean,
): { yaw: number; pitch: number } {
  const sens = clampNumber(sensitivity, 0.25, 3.0);
  const yawRate = mode === 'first_person' ? 0.0036 : 0.0046;
  const pitchRate = mode === 'first_person' ? 0.0032 : 0.0039;
  const nextYaw = normalizeAngleRad(yaw - dx * yawRate * sens);
  const nextPitch = clampCameraPitch(
    pitch + dy * pitchRate * sens,
    mode,
    inVehicle,
    isFlying,
  );
  return { yaw: nextYaw, pitch: nextPitch };
}

/**
 * Computes unit camera forward vector from (yaw, pitch).
 * Matches orbital camera placement: pos = target + (sin(yaw)*cos(pitch), sin(pitch), cos(yaw)*cos(pitch)) * dist,
 * so forward = (-sin(yaw)*cos(pitch), -sin(pitch), -cos(yaw)*cos(pitch)).
 */
export function computeCameraForward(yaw: number, pitch: number): Vec3 {
  const cosP = Math.cos(pitch);
  return {
    x: -Math.sin(yaw) * cosP,
    y: -Math.sin(pitch),
    z: -Math.cos(yaw) * cosP,
  };
}

export function computeCameraRelativeMove(
  forwardInput: number,
  rightInput: number,
  camYaw: number,
): { moveX: number; moveZ: number; length: number } {
  const sinY = Math.sin(camYaw);
  const cosY = Math.cos(camYaw);
  let moveX = -sinY * forwardInput + cosY * rightInput;
  let moveZ = -cosY * forwardInput - sinY * rightInput;
  const len = Math.hypot(moveX, moveZ);
  if (len > 1e-4) {
    moveX /= len;
    moveZ /= len;
  } else {
    moveX = 0;
    moveZ = 0;
  }
  return { moveX, moveZ, length: len };
}

export function computeThirdPersonCameraIdeal(opts: {
  px: number;
  py: number;
  pz: number;
  yaw: number;
  pitch: number;
  distance: number;
  crouching: boolean;
  inVehicle: boolean;
  isFlying: boolean;
  insideVenue: boolean;
  aiming: boolean;
}): { target: Vec3; idealPos: Vec3 } {
  const focusHeight = opts.inVehicle
    ? opts.isFlying
      ? 1.85
      : 1.55
    : opts.crouching
      ? 1.3
      : 1.7;
  const shoulderOffset = opts.inVehicle
    ? 0
    : opts.insideVenue
      ? 0.35
      : opts.aiming
        ? 0.72
        : 0.52;

  const rightX = Math.cos(opts.yaw) * shoulderOffset;
  const rightZ = -Math.sin(opts.yaw) * shoulderOffset;

  const target: Vec3 = {
    x: opts.px + rightX,
    y: opts.py + focusHeight,
    z: opts.pz + rightZ,
  };

  let dist = opts.distance;
  if (opts.inVehicle) {
    dist = opts.distance + (opts.isFlying ? 3.8 : 1.8);
  } else if (opts.insideVenue) {
    dist = Math.min(3.5, opts.distance);
  } else if (opts.aiming) {
    dist = Math.max(3.1, opts.distance * 0.76);
  }

  const effectivePitch = opts.insideVenue ? Math.min(0.24, opts.pitch) : opts.pitch;
  const horiz = Math.cos(effectivePitch) * dist;
  const vert = Math.sin(effectivePitch) * dist;

  const idealPos: Vec3 = {
    x: target.x + Math.sin(opts.yaw) * horiz,
    y: target.y + vert,
    z: target.z + Math.cos(opts.yaw) * horiz,
  };

  return { target, idealPos };
}

export function computeVehicleCockpitEyeLocal(kind: VehicleKind | null | undefined): Vec3 {
  if (kind === 'rickshaw') {
    return { x: 0, y: 1.48, z: 0.28 };
  }
  if (kind === 'interceptor') {
    return { x: -0.38, y: 1.24, z: 0.08 };
  }
  // sedan & police_car
  return { x: -0.38, y: 1.28, z: 0.06 };
}

export function computeFirstPersonCameraPose(opts: {
  px: number;
  py: number;
  pz: number;
  yaw: number;
  pitch: number;
  crouching: boolean;
  inVehicle: boolean;
  vehicleKind?: VehicleKind | null;
  vehicleHeading?: number;
  vehiclePitch?: number;
  vehicleRoll?: number;
}): { eye: Vec3; lookTarget: Vec3 } {
  const fwd = computeCameraForward(opts.yaw, opts.pitch);

  if (opts.inVehicle) {
    const local = computeVehicleCockpitEyeLocal(opts.vehicleKind);
    const h = opts.vehicleHeading ?? 0;
    const vp = opts.vehiclePitch ?? 0;
    const vr = opts.vehicleRoll ?? 0;

    // Apply vehicle roll (Z) -> pitch (X) -> heading (Y) matching bodyGroup/root hierarchy
    const cr = Math.cos(vr);
    const sr = Math.sin(vr);
    const rx = local.x * cr - local.y * sr;
    const ry = local.x * sr + local.y * cr;
    const rz = local.z;

    const cp = Math.cos(vp);
    const sp = Math.sin(vp);
    const pxLocal = rx;
    const pyLocal = ry * cp - rz * sp;
    const pzLocal = ry * sp + rz * cp;

    const ch = Math.cos(h);
    const sh = Math.sin(h);
    const worldX = opts.px + (pxLocal * ch + pzLocal * sh);
    const worldY = opts.py + pyLocal;
    const worldZ = opts.pz + (-pxLocal * sh + pzLocal * ch);

    const eye: Vec3 = { x: worldX, y: worldY, z: worldZ };
    return {
      eye,
      lookTarget: {
        x: eye.x + fwd.x * 24,
        y: eye.y + fwd.y * 24,
        z: eye.z + fwd.z * 24,
      },
    };
  }

  // Nudge eye slightly ahead of neck pivot so looking straight down avoids torso/jacket self-clipping
  const fwdHorizX = -Math.sin(opts.yaw);
  const fwdHorizZ = -Math.cos(opts.yaw);
  const eyeHeight = opts.crouching ? 1.18 : 1.67;
  const eye: Vec3 = {
    x: opts.px + fwdHorizX * 0.16,
    y: opts.py + eyeHeight,
    z: opts.pz + fwdHorizZ * 0.16,
  };

  return {
    eye,
    lookTarget: {
      x: eye.x + fwd.x * 24,
      y: eye.y + fwd.y * 24,
      z: eye.z + fwd.z * 24,
    },
  };
}

/**
 * Analytical 3D slab ray-vs-AABB obstruction test from camera target toward desired camera position.
 * Pulls camera inward before intersecting walls or closed doors while ignoring open doors.
 */
export function resolveRayAabbObstruction(
  origin: Vec3,
  desired: Vec3,
  colliders: readonly ColliderBox[],
  openDoorIds: ReadonlySet<string>,
  minDistance = 1.45,
  wallMargin = 0.38,
): Vec3 {
  const dx = desired.x - origin.x;
  const dy = desired.y - origin.y;
  const dz = desired.z - origin.z;
  const totalDist = Math.hypot(dx, dy, dz);
  if (totalDist < 1e-4) return { ...desired };

  let bestT = 1.0;

  for (const box of colliders) {
    if (box.doorId && openDoorIds.has(box.doorId)) continue;
    if (box.height <= 1.1) continue; // don't pull camera on low curbs/crates

    const minX = box.x - box.halfW;
    const maxX = box.x + box.halfW;
    const minY = -0.5;
    const maxY = box.height;
    const minZ = box.z - box.halfD;
    const maxZ = box.z + box.halfD;

    let tmin = 0;
    let tmax = bestT;

    // X slab
    if (Math.abs(dx) < 1e-8) {
      if (origin.x < minX || origin.x > maxX) continue;
    } else {
      const inv = 1 / dx;
      let t1 = (minX - origin.x) * inv;
      let t2 = (maxX - origin.x) * inv;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    // Y slab
    if (Math.abs(dy) < 1e-8) {
      if (origin.y < minY || origin.y > maxY) continue;
    } else {
      const inv = 1 / dy;
      let t1 = (minY - origin.y) * inv;
      let t2 = (maxY - origin.y) * inv;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    // Z slab
    if (Math.abs(dz) < 1e-8) {
      if (origin.z < minZ || origin.z > maxZ) continue;
    } else {
      const inv = 1 / dz;
      let t1 = (minZ - origin.z) * inv;
      let t2 = (maxZ - origin.z) * inv;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    if (tmin > 0.01 && tmin < bestT) {
      bestT = tmin;
    }
  }

  if (bestT < 1.0) {
    const hitDist = bestT * totalDist;
    const clampedDist = Math.max(Math.min(minDistance, totalDist), hitDist - wallMargin);
    const ratio = clampedDist / totalDist;
    return {
      x: origin.x + dx * ratio,
      y: origin.y + dy * ratio,
      z: origin.z + dz * ratio,
    };
  }

  return { ...desired };
}

export function computeDynamicCameraFov(opts: {
  mode: CameraViewMode;
  inVehicle: boolean;
  speedAbs: number;
  sprinting: boolean;
  aiming: boolean;
}): number {
  if (opts.mode === 'first_person') {
    if (opts.inVehicle) {
      return 74 + Math.min(12, opts.speedAbs * 0.35);
    }
    if (opts.aiming) return 58;
    if (opts.sprinting) return 79;
    return 74;
  }

  if (opts.inVehicle) {
    return 62 + Math.min(18, opts.speedAbs * 0.45);
  }
  if (opts.aiming) return 54;
  if (opts.sprinting) return 66;
  return 62;
}

export function cycleCameraMode(current: CameraViewMode): CameraViewMode {
  return current === 'third_person' ? 'first_person' : 'third_person';
}
