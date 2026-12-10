import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceMeleeCombo,
  getWaterSampleAt,
  isOnGangaBridgeOrPier,
  isTrafficIntersectionRed,
  resolveVehicleCollisionImpulse,
  tickMeleeComboState,
  type MeleeComboState,
} from './locomotionSystem';

test('getWaterSampleAt detects Cyber-Ganga and Dal Lake while keeping bridges and piers dry', () => {
  // Plaza & Landmarks are dry
  assert.equal(getWaterSampleAt(0, 0).inWater, false);
  assert.equal(getWaterSampleAt(66, -20).inWater, false);

  // Lakshman-Jhula Suspension Bridge across Ganga (x=89, z=0) is dry
  assert.equal(isOnGangaBridgeOrPier(89, 0), true);
  assert.equal(getWaterSampleAt(89, 0).inWater, false);
  assert.equal(getWaterSampleAt(89, 4.5).inWater, false);

  // Waterfront Viewing Pier at (105, 42) is dry
  assert.equal(isOnGangaBridgeOrPier(104, 42), true);
  assert.equal(getWaterSampleAt(104, 42).inWater, false);

  // Open Ganga river channel off-bridge is deep water
  const gangaMid = getWaterSampleAt(89, 22);
  assert.equal(gangaMid.inWater, true);
  assert.equal(gangaMid.zone, 'ganga');
  assert.equal(gangaMid.surfaceY, -0.35);
  assert.ok(gangaMid.depth > 0.8);

  // Outer Expressway Ganga Bridges at (89, +-83.4) are dry
  assert.equal(getWaterSampleAt(89, -83.4).inWater, false);
  assert.equal(getWaterSampleAt(89, 83.4).inWater, false);

  // Dal Lake Oasis at (-40, 44) is shallow wading water
  const dal = getWaterSampleAt(-40, 44);
  assert.equal(dal.inWater, true);
  assert.equal(dal.zone, 'dal_lake');
  assert.equal(dal.surfaceY, 0.24);

  // Surya Central Park Botanical Lake at (-430, -410)
  const parkLake = getWaterSampleAt(-430, -410);
  assert.equal(parkLake.inWater, true);
  assert.equal(parkLake.zone, 'park_lake');
  assert.equal(parkLake.surfaceY, 0.08);

  // Sangam Deep Harbour Basin at (460, 510) is deep water, while concrete piers stay dry
  const harbourWater = getWaterSampleAt(460, 510);
  assert.equal(harbourWater.inWater, true);
  assert.equal(harbourWater.zone, 'harbour');
  assert.equal(harbourWater.surfaceY, -0.35);

  const harbourPier = getWaterSampleAt(400, 405);
  assert.equal(harbourPier.inWater, false);

  // Mid Ring (420m) & Perimeter Highway (780m) bridges over extended Cyber-Ganga stay dry
  assert.equal(getWaterSampleAt(89, Math.sqrt(420 * 420 - 89 * 89)).inWater, false);
  assert.equal(getWaterSampleAt(89, -Math.sqrt(780 * 780 - 89 * 89)).inWater, false);
});

test('3-hit melee combo progresses Jab -> Cross -> Uppercut within window and resets after expiry', () => {
  let state: MeleeComboState = { stage: 0, windowTimer: 0, activeTimer: 0 };

  const s1 = advanceMeleeCombo(state);
  assert.equal(s1.strike.stage, 1);
  assert.equal(s1.strike.damageMultiplier, 1.0);
  state = s1.next;

  const s2 = advanceMeleeCombo(state);
  assert.equal(s2.strike.stage, 2);
  assert.ok(s2.strike.damageMultiplier > 1.1);
  state = s2.next;

  const s3 = advanceMeleeCombo(state);
  assert.equal(s3.strike.stage, 3);
  assert.ok(s3.strike.damageMultiplier >= 1.5);
  assert.ok(s3.strike.hitstopSec > 0);
  state = s3.next;

  // Looping after 3rd hit restarts at Jab 1
  const s4 = advanceMeleeCombo(state);
  assert.equal(s4.strike.stage, 1);

  // Ticking beyond window resets stage to 0
  const expired = tickMeleeComboState(s4.next, 1.5);
  assert.equal(expired.stage, 0);
  assert.equal(expired.windowTimer, 0);
});

test('resolveVehicleCollisionImpulse separates overlapping cars and transfers momentum', () => {
  const res = resolveVehicleCollisionImpulse(
    { x: 0, z: 0, vx: 0, vz: 14, speed: 14, mass: 1.5 },
    { x: 0, z: 1.8, vx: 0, vz: -6, speed: -6, mass: 1.5 },
  );
  assert.equal(res.collided, true);
  assert.ok(Math.hypot(res.bx - res.ax, res.bz - res.az) >= 2.64);
  assert.ok(res.impactSpeed > 15);
  assert.ok(res.avz < 14);
  assert.ok(res.bvz > -6);

  const apart = resolveVehicleCollisionImpulse(
    { x: 0, z: 0, vx: 0, vz: 10, speed: 10, mass: 1.5 },
    { x: 10, z: 10, vx: 0, vz: 10, speed: 10, mass: 1.5 },
  );
  assert.equal(apart.collided, false);
});

test('isTrafficIntersectionRed alternates North-South and East-West signal phases', () => {
  // Phase t=2s => NS green, EW red
  assert.equal(isTrafficIntersectionRed(0, 22, 0, 2), false);
  assert.equal(isTrafficIntersectionRed(22, 0, Math.PI / 2, 2), true);

  // Phase t=9s => NS red, EW green
  assert.equal(isTrafficIntersectionRed(0, 22, 0, 9), true);
  assert.equal(isTrafficIntersectionRed(22, 0, Math.PI / 2, 9), false);
});
