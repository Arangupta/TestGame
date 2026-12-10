import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEscalatedPoliceResponse,
  createInitialPoliceState,
  determineUnitAiState,
  hasLineOfSight2D,
  onWitnessReportedCrime,
  registerCrimeOffense,
  shouldSuppressWeaponFireCrime,
  stepProgressivePoliceState,
} from './policeSystem';
import {
  createVehiclePhysicsState,
  getVehicleDamageTier,
  stepVehiclePhysics,
  toggleVehicleFlightMode,
} from './vehiclePhysics';
import { CAMPAIGN_MISSIONS, CUTSCENES, getMissionByIndex } from './storyData';
import { STATIC_COLLIDERS } from './worldData';
import type { ColliderBox } from './types';

test('single minor crime builds suspicion without immediately spawning police', () => {
  const s0 = createInitialPoliceState();
  const s1 = registerCrimeOffense(s0, 'minor', 10, 0, 10, false);
  assert.equal(s1.stars, 0);
  assert.equal(s1.stage, 'suspicious');
  assert.ok(s1.suspicion > 0);
  assert.deepEqual(computeEscalatedPoliceResponse(s1.stars, s1.stage, 0), {
    groundPatrolCars: 0,
    footOfficers: 0,
    airInterceptors: 0,
    roadblocks: 0,
  });
});

test('repeated minor crimes or witness report escalates to police investigation at last known coords', () => {
  let s = createInitialPoliceState();
  s = registerCrimeOffense(s, 'minor', 12, 0, 14, false);
  s = onWitnessReportedCrime(s, 12, 0, 14);
  assert.ok(s.stars >= 1);
  assert.equal(s.stage, 'investigating');
  assert.equal(s.lastKnownX, 12);
  assert.equal(s.lastKnownZ, 14);
});

test('breaking line of sight transitions pursuit to search and allows escape outside radius', () => {
  let s = createInitialPoliceState();
  s = registerCrimeOffense(s, 'severe', 0, 0, 0, true);
  assert.equal(s.stage, 'pursuit');
  assert.ok(s.stars >= 1);

  // Police lose visual contact -> enters searching after > 2.2s
  s = stepProgressivePoliceState(s, 2.5, 40, 0, 40, false, false);
  assert.equal(s.stage, 'searching');
  // Last known stays near crime spot until visual contact re-established!
  assert.equal(s.lastKnownX, 0);

  // Player stays outside searchRadius -> search timer drains to 0 and clears wanted!
  for (let i = 0; i < 15; i++) {
    s = stepProgressivePoliceState(s, 1.5, 65, 0, 65, false, true);
  }
  assert.equal(s.stars, 0);
  assert.equal(s.stage, 'none');
});

test('hasLineOfSight2D blocks vision behind building wall and opens above roofs', () => {
  const wall: ColliderBox[] = [
    { id: 'test_wall', x: 0, z: 0, halfW: 5, halfD: 5, height: 15 },
  ];
  assert.equal(hasLineOfSight2D(-15, 0, 15, 0, wall, 1.6, 1.6), false);
  assert.equal(hasLineOfSight2D(-15, 12, 15, 12, wall, 1.6, 1.6), true);
  assert.equal(hasLineOfSight2D(-15, 0, 15, 0, wall, 28, 28), true);
});

test('escalated police dispatches roadblocks and aerial police interceptors at higher stars or altitude', () => {
  const star1Air = computeEscalatedPoliceResponse(1, 'pursuit', 18);
  assert.equal(star1Air.airInterceptors, 1);

  const star4 = computeEscalatedPoliceResponse(4, 'pursuit', 0);
  assert.ok(star4.roadblocks >= 2);
  assert.ok(star4.airInterceptors >= 2);
  assert.equal(determineUnitAiState('searching', false, true), 'roadblock');
  assert.equal(determineUnitAiState('searching', false, false), 'search');
  assert.equal(determineUnitAiState('pursuit', true, false), 'pursue');
});

test('every vehicle kind toggles into VTOL flight, climbs, hovers, collides with buildings at low alt, and lands', () => {
  const kinds = ['rickshaw', 'interceptor', 'sedan', 'police_car'] as const;
  for (const kind of kinds) {
    let v = createVehiclePhysicsState(kind, 0, 12, 0);
    assert.equal(v.flightMode, 'ground');

    v = toggleVehicleFlightMode(v);
    assert.equal(v.flightMode, 'takeoff');

    for (let i = 0; i < 30; i++) {
      const res = stepVehiclePhysics(
        v,
        { throttle: 0.8, steer: 0, ascend: true, descend: false, boost: false, handbrake: false },
        0.1,
        STATIC_COLLIDERS,
      );
      v = res.next;
    }
    assert.equal(v.flightMode, 'flying');
    assert.ok(v.y > 10, `${kind} should reach flying altitude`);

    // Toggle back to landing
    v = toggleVehicleFlightMode(v);
    assert.equal(v.flightMode, 'landing');
    for (let i = 0; i < 60; i++) {
      const res = stepVehiclePhysics(
        v,
        { throttle: 0, steer: 0, ascend: false, descend: true, boost: false, handbrake: false },
        0.1,
        STATIC_COLLIDERS,
      );
      v = res.next;
    }
    assert.equal(v.flightMode, 'ground');
    assert.equal(v.y, 0);
  }
});

test('vehicle building collision damages hull and transitions damage tiers', () => {
  assert.equal(getVehicleDamageTier(100, 100), 'normal');
  assert.equal(getVehicleDamageTier(50, 100), 'damaged');
  assert.equal(getVehicleDamageTier(20, 100), 'burning');
  assert.equal(getVehicleDamageTier(0, 100), 'wrecked');

  let v = createVehiclePhysicsState('interceptor', 0, 0, 0);
  v.speed = 24;
  const wall: ColliderBox[] = [{ id: 'w', x: 0, z: 3, halfW: 3, halfD: 1.5, height: 12 }];
  const res = stepVehiclePhysics(
    v,
    { throttle: 1, steer: 0, ascend: false, descend: false, boost: false, handbrake: false },
    0.1,
    wall,
  );
  assert.equal(res.collidedBuilding, true);
  assert.ok(res.next.hull < v.hull);
});

test('storyline campaign missions and cutscenes span 7 chapters plus free roam sequentially', () => {
  assert.equal(CAMPAIGN_MISSIONS.length, 8);
  assert.ok(CUTSCENES.intro_backstory.beats.length >= 3);
  const m1 = getMissionByIndex(0);
  assert.equal(m1.id, 'story_m1');
  assert.equal(m1.steps[0].action, 'reach_contact');
  assert.equal(m1.steps[m1.steps.length - 1].action, 'return_safehouse');

  // Verify every mission's cutscene references exist in CUTSCENES
  for (const mission of CAMPAIGN_MISSIONS) {
    if (mission.introCutscene) {
      assert.ok(CUTSCENES[mission.introCutscene], `Missing intro cutscene ${mission.introCutscene}`);
    }
    for (const step of mission.steps) {
      if (step.triggerCutsceneOnComplete) {
        assert.ok(
          CUTSCENES[step.triggerCutsceneOnComplete],
          `Missing completion cutscene ${step.triggerCutsceneOnComplete}`,
        );
      }
    }
  }

  // Verify Missions 4..7 route across outer districts and end with free_roam
  assert.equal(getMissionByIndex(3).id, 'story_m4');
  assert.equal(getMissionByIndex(4).id, 'story_m5');
  assert.equal(getMissionByIndex(5).id, 'story_m6');
  assert.equal(getMissionByIndex(6).id, 'story_m7');
  assert.equal(getMissionByIndex(7).id, 'free_roam');
  const m7Last = getMissionByIndex(6).steps[getMissionByIndex(6).steps.length - 1];
  assert.equal(m7Last.triggerCutsceneOnComplete, 'campaign_finale');
});

test('fighting hostile enemies suppresses police alert while real crimes still trigger police', () => {
  assert.equal(
    shouldSuppressWeaponFireCrime({
      fightingHostileEnemies: true,
      recentEnemyCombat: false,
      aimingAtHostileEnemy: false,
      hittingPoliceOrCivilian: false,
    }),
    true,
  );
  assert.equal(
    shouldSuppressWeaponFireCrime({
      fightingHostileEnemies: false,
      recentEnemyCombat: true,
      aimingAtHostileEnemy: false,
      hittingPoliceOrCivilian: false,
    }),
    true,
  );
  assert.equal(
    shouldSuppressWeaponFireCrime({
      fightingHostileEnemies: false,
      recentEnemyCombat: false,
      aimingAtHostileEnemy: true,
      hittingPoliceOrCivilian: false,
    }),
    true,
  );
  // Real crimes (hitting civilians/police or reckless public gunfire with no enemies) still trigger police
  assert.equal(
    shouldSuppressWeaponFireCrime({
      fightingHostileEnemies: true,
      recentEnemyCombat: true,
      aimingAtHostileEnemy: true,
      hittingPoliceOrCivilian: true,
    }),
    false,
  );
  assert.equal(
    shouldSuppressWeaponFireCrime({
      fightingHostileEnemies: false,
      recentEnemyCombat: false,
      aimingAtHostileEnemy: false,
      hittingPoliceOrCivilian: false,
    }),
    false,
  );
});
