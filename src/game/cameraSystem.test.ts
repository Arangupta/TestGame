import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMouseLookDelta,
  clampCameraPitch,
  computeCameraForward,
  computeCameraRelativeMove,
  computeDynamicCameraFov,
  computeFirstPersonCameraPose,
  computeThirdPersonCameraIdeal,
  cycleCameraMode,
  resolveRayAabbObstruction,
} from './cameraSystem';
import type { ColliderBox } from './types';

test('applyMouseLookDelta turns right on +dx and pitches down on +dy with clamps', () => {
  const start = applyMouseLookDelta(0, 0.2, 100, 50, 1.0, 'third_person', false, false);
  assert.ok(start.yaw < 0, 'moving mouse right (+dx) rotates yaw negative for +X look');
  assert.ok(start.pitch > 0.2, 'moving mouse down (+dy) increases downward pitch');

  const highPitch = clampCameraPitch(5.0, 'first_person', false, false);
  const lowPitch = clampCameraPitch(-5.0, 'first_person', false, false);
  assert.ok(highPitch <= 1.25);
  assert.ok(lowPitch >= -1.25);
});

test('computeCameraRelativeMove aligns W/S/A/D with camera yaw', () => {
  const north = computeCameraRelativeMove(1, 0, 0);
  assert.ok(Math.abs(north.moveX) < 1e-6);
  assert.ok(north.moveZ < -0.99, 'W at yaw 0 moves north (-Z)');

  const right = computeCameraRelativeMove(0, 1, 0);
  assert.ok(right.moveX > 0.99, 'D at yaw 0 strafes east (+X)');
  assert.ok(Math.abs(right.moveZ) < 1e-6);

  const rotated = computeCameraRelativeMove(1, 0, Math.PI / 2);
  assert.ok(rotated.moveX < -0.99, 'W at yaw +PI/2 moves west (-X)');
});

test('computeFirstPersonCameraPose places eye at crouching/standing height and vehicle cockpit seat', () => {
  const standing = computeFirstPersonCameraPose({
    px: 10,
    py: 0,
    pz: 20,
    yaw: 0,
    pitch: 0,
    crouching: false,
    inVehicle: false,
  });
  assert.ok(standing.eye.y > 1.6);
  assert.ok(standing.lookTarget.z < standing.eye.z, 'yaw 0 looks toward -Z');

  const crouched = computeFirstPersonCameraPose({
    px: 10,
    py: 0,
    pz: 20,
    yaw: 0,
    pitch: 0,
    crouching: true,
    inVehicle: false,
  });
  assert.ok(crouched.eye.y < standing.eye.y - 0.3);

  const carFps = computeFirstPersonCameraPose({
    px: 0,
    py: 0,
    pz: 0,
    yaw: Math.PI,
    pitch: 0,
    crouching: false,
    inVehicle: true,
    vehicleKind: 'sedan',
    vehicleHeading: 0,
    vehiclePitch: 0,
    vehicleRoll: 0,
  });
  assert.ok(carFps.eye.x < -0.3, 'driver eye sits on left-hand driver seat (-0.38m)');
  assert.ok(carFps.eye.y > 1.15 && carFps.eye.y < 1.35);
});

test('resolveRayAabbObstruction pulls camera in front of solid buildings and skips open doors', () => {
  const wall: ColliderBox = {
    id: 'test_wall',
    x: 0,
    z: 5,
    halfW: 3,
    halfD: 1,
    height: 8,
  };
  const door: ColliderBox = {
    id: 'test_door',
    x: 0,
    z: 5,
    halfW: 2,
    halfD: 0.5,
    height: 4,
    doorId: 'venue_1',
  };

  const origin = { x: 0, y: 1.7, z: 0 };
  const desired = { x: 0, y: 2.5, z: 8 };

  const blocked = resolveRayAabbObstruction(origin, desired, [wall], new Set());
  assert.ok(blocked.z < 4.0, 'camera should pull inside z < wall front face (4.0)');

  const openDoor = resolveRayAabbObstruction(origin, desired, [door], new Set(['venue_1']));
  assert.equal(openDoor.z, desired.z, 'open door should not obstruct camera');
});

test('TPS ideal framing, camera forward vector, dynamic FOV, and mode cycle behave consistently', () => {
  const fwd = computeCameraForward(0, 0);
  assert.ok(Math.abs(fwd.x) < 1e-6 && Math.abs(fwd.y) < 1e-6 && fwd.z < -0.99);

  const tpsNormal = computeThirdPersonCameraIdeal({
    px: 0,
    py: 0,
    pz: 0,
    yaw: 0,
    pitch: 0.2,
    distance: 7,
    crouching: false,
    inVehicle: false,
    isFlying: false,
    insideVenue: false,
    aiming: false,
  });
  const tpsAim = computeThirdPersonCameraIdeal({
    px: 0,
    py: 0,
    pz: 0,
    yaw: 0,
    pitch: 0.2,
    distance: 7,
    crouching: false,
    inVehicle: false,
    isFlying: false,
    insideVenue: false,
    aiming: true,
  });
  assert.ok(tpsAim.idealPos.z < tpsNormal.idealPos.z, 'aiming pulls TPS camera closer');

  assert.equal(cycleCameraMode('third_person'), 'first_person');
  assert.equal(cycleCameraMode('first_person'), 'third_person');

  const fpsFov = computeDynamicCameraFov({
    mode: 'first_person',
    inVehicle: false,
    speedAbs: 0,
    sprinting: false,
    aiming: false,
  });
  const adsFov = computeDynamicCameraFov({
    mode: 'first_person',
    inVehicle: false,
    speedAbs: 0,
    sprinting: false,
    aiming: true,
  });
  assert.ok(adsFov < fpsFov);
});
