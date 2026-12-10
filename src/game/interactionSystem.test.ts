import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceClockHours,
  beginInteraction,
  createInitialInteractionState,
  evaluateInteractionPose,
  findClosestInteractable,
  requestCancelActiveInteraction,
  shortestYawDelta,
  stepInteraction,
  yawTowardPoint,
  type WorldInteractable,
} from './interactionSystem';

const SAMPLE_BENCH: WorldInteractable = {
  id: 'bench_test',
  kind: 'sit_bench',
  label: 'Sit on Plaza Bench',
  standX: 10,
  standY: 0,
  standZ: 10.9,
  poseX: 10,
  poseY: 0,
  poseZ: 10.2,
  targetX: 10,
  targetZ: 12,
  facingYaw: 0,
  detectRadius: 2.4,
  durationSec: 6,
  cancellable: true,
};

const SAMPLE_BARBELL: WorldInteractable = {
  id: 'gym_barbell_test',
  kind: 'gym_barbell',
  label: 'Deadlift & Clean Barbell',
  standX: 24,
  standY: 0,
  standZ: -25.2,
  targetX: 24,
  targetZ: -26.5,
  facingYaw: Math.PI,
  detectRadius: 2.2,
  durationSec: 3.4,
  cancellable: false,
  exerciseId: 'barbell_press',
};

test('findClosestInteractable respects elevation & cooldowns', () => {
  const rooftopElev: WorldInteractable = {
    id: 'elev_roof',
    kind: 'elevator',
    label: 'Take Elevator Down',
    standX: 0,
    standY: 42,
    standZ: 0,
    targetX: 0,
    targetZ: -1,
    facingYaw: Math.PI,
    detectRadius: 2.8,
    durationSec: 2.0,
    cancellable: false,
  };
  const groundAtm: WorldInteractable = {
    id: 'atm_1',
    kind: 'atm',
    label: 'Use ATM',
    standX: 0.6,
    standY: 0,
    standZ: 0.6,
    targetX: 0,
    targetZ: 0,
    facingYaw: Math.PI,
    detectRadius: 2.4,
    durationSec: 2.0,
    cancellable: false,
  };

  assert.equal(findClosestInteractable(0, 0, 0, [rooftopElev, groundAtm])?.id, 'atm_1');
  assert.equal(findClosestInteractable(0, 42, 0, [rooftopElev, groundAtm])?.id, 'elev_roof');
  assert.equal(
    findClosestInteractable(0, 0, 0, [groundAtm], { atm_1: 0.5 }),
    null,
  );
});

test('interaction walks smoothly without teleporting and blocks simultaneous triggers', () => {
  let sys = createInitialInteractionState();
  const startRes = beginInteraction(sys, SAMPLE_BARBELL);
  assert.equal(startRes.started, true);
  sys = startRes.state;

  // Attempting a second interaction while active must fail
  const blocked = beginInteraction(sys, SAMPLE_BENCH);
  assert.equal(blocked.started, false);

  let px = 22.8;
  let py = 0;
  let pz = -24.0;
  let heading = 0;
  const collectedEvents: string[] = [];
  let finished: WorldInteractable | null = null;

  // Step 1: verify character walks gradually toward standX/standZ instead of teleporting in 1 frame
  const step1 = stepInteraction(sys, 0.05, px, py, pz, heading);
  sys = step1.state;
  const jumpDist = Math.hypot(step1.px - px, step1.pz - pz);
  assert.ok(jumpDist > 0.05 && jumpDist < 0.35, `Expected smooth step, got ${jumpDist}`);
  assert.equal(step1.isMoving, true);
  px = step1.px;
  py = step1.py;
  pz = step1.pz;
  heading = step1.heading;

  // Run full lifecycle until completion
  for (let i = 0; i < 140; i++) {
    const res = stepInteraction(sys, 0.05, px, py, pz, heading);
    sys = res.state;
    px = res.px;
    py = res.py;
    pz = res.pz;
    heading = res.heading;
    collectedEvents.push(...res.events);
    if (res.finishedTarget) {
      finished = res.finishedTarget;
      break;
    }
  }

  assert.equal(finished?.id, SAMPLE_BARBELL.id);
  assert.equal(sys.active, null);
  assert.ok(collectedEvents.includes('rep'), 'Expected workout rep animation events');
  assert.ok(Math.abs(px - SAMPLE_BARBELL.standX) < 0.02);
  assert.ok(Math.abs(pz - SAMPLE_BARBELL.standZ) < 0.02);
  assert.ok(Math.abs(shortestYawDelta(heading, SAMPLE_BARBELL.facingYaw)) < 0.05);
});

test('cancellable sitting eases onto seat, faces outward, and exits cleanly when cancelled', () => {
  let sys = beginInteraction(createInitialInteractionState(), SAMPLE_BENCH).state;
  let px = SAMPLE_BENCH.standX;
  let py = 0;
  let pz = SAMPLE_BENCH.standZ + 0.5;
  let heading = Math.PI;

  for (let i = 0; i < 30; i++) {
    const res = stepInteraction(sys, 0.05, px, py, pz, heading);
    sys = res.state;
    px = res.px;
    py = res.py;
    pz = res.pz;
    heading = res.heading;
  }

  assert.equal(sys.active?.phase, 'active');
  assert.ok(Math.abs(pz - (SAMPLE_BENCH.poseZ ?? SAMPLE_BENCH.standZ)) < 0.15);
  assert.ok(Math.abs(shortestYawDelta(heading, SAMPLE_BENCH.facingYaw)) < 0.05);

  sys = requestCancelActiveInteraction(sys);
  assert.equal(sys.active?.phase, 'exiting');

  let wasCancelled = false;
  let exitedTarget: WorldInteractable | null = null;
  for (let i = 0; i < 30; i++) {
    const res = stepInteraction(sys, 0.05, px, py, pz, heading);
    sys = res.state;
    px = res.px;
    py = res.py;
    pz = res.pz;
    heading = res.heading;
    if (res.finishedTarget) {
      exitedTarget = res.finishedTarget;
      wasCancelled = res.wasCancelled;
      break;
    }
  }

  assert.equal(exitedTarget?.id, SAMPLE_BENCH.id);
  assert.equal(wasCancelled, true);
  assert.equal(sys.active, null);
  assert.ok(Math.abs(pz - SAMPLE_BENCH.standZ) < 0.05);
});

test('evaluateInteractionPose outputs valid joint coordinates and props for all kinds', () => {
  const kinds = [
    'gym_dumbbells',
    'gym_barbell',
    'gym_bench_press',
    'gym_treadmill',
    'gym_machine',
    'food_counter',
    'food_kitchen',
    'food_table',
    'bed',
    'sit_chair',
    'sit_bench',
    'sit_sofa',
    'door',
    'elevator',
    'atm',
    'shop_counter',
    'garage_equipment',
    'vending_machine',
    'shower',
    'wardrobe',
    'computer',
    'telephone',
    'fuel_pump',
  ] as const;

  for (const kind of kinds) {
    const pose = evaluateInteractionPose(kind, 'active', 1.2, 3.0);
    assert.ok(Number.isFinite(pose.pelvisY), `${kind} pelvisY finite`);
    assert.ok(Number.isFinite(pose.rightArmRot[0]), `${kind} rightArmRot finite`);
    assert.ok(Number.isFinite(pose.leftLegRot[0]), `${kind} leftLegRot finite`);
  }

  assert.equal(evaluateInteractionPose('gym_dumbbells', 'active', 0.8, 3.0).handProp, 'dumbbells');
  assert.equal(evaluateInteractionPose('gym_barbell', 'active', 0.8, 3.0).handProp, 'barbell');
  assert.equal(evaluateInteractionPose('telephone', 'active', 0.8, 3.0).handProp, 'phone');
  assert.equal(evaluateInteractionPose('fuel_pump', 'active', 0.8, 3.0).handProp, 'nozzle');
  assert.equal(evaluateInteractionPose('garage_equipment', 'active', 0.8, 3.0).handProp, 'wrench');
  assert.equal(evaluateInteractionPose('shower', 'active', 0.8, 3.0).showerSprayActive, true);
});

test('yawTowardPoint aligns +Z humanoid facing and sleep clock wraps 24h cleanly', () => {
  // Looking north (-Z)
  assert.ok(Math.abs(shortestYawDelta(yawTowardPoint(0, 0, 0, -5), Math.PI)) < 0.001);
  // Looking south (+Z)
  assert.ok(Math.abs(yawTowardPoint(0, 0, 0, 5)) < 0.001);
  assert.equal(advanceClockHours(21.5, 8), 5.5);
});
