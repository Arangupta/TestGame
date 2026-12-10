import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyFoodPurchase,
  applyGymTraining,
  applyWeaponShopPurchase,
  calculatePoliceResponse,
  calculateWantedStars,
  CITY_BUILDINGS,
  cycleWeapon,
  ENTERABLE_VENUES,
  findNearbyHidingSpot,
  FOOD_MENU_ITEMS,
  getDistrictAt,
  getVenueAtPosition,
  getWeaponSpec,
  groundHeightAt,
  GYM_EXERCISES,
  HIDING_SPOTS,
  isInsideCityAlley,
  isInsideUndergroundZone,
  MID_HIGHWAY_RADIUS,
  OUTER_HIGHWAY_RADIUS,
  PERIMETER_HIGHWAY_RADIUS,
  PLAYABLE_RADIUS,
  PRISON_COMPOUND,
  resolveCircleAabbCollision,
  resolveCircleBounds,
  shortestAngleDelta,
  STATIC_COLLIDERS,
  UNDERGROUND_ZONES,
  updateWantedHeat,
  WEAPON_SHOP_ITEMS,
  type PurePlayerStats,
} from './worldData';
import { EXPLORATION_RELICS, SERVICE_STATIONS } from './worldExpansion';

const BASE_STATS: PurePlayerStats = {
  hp: 60,
  maxHp: 100,
  shield: 50,
  maxShield: 100,
  stamina: 80,
  maxStamina: 100,
  hunger: 50,
  strengthLevel: 1,
  speedBonus: 0,
  damageMultiplier: 1,
  credits: 600,
  unlockedWeapons: ['fists', 'pistol', 'rifle'],
};

test('groundHeightAt is flat across 2km x 2km expanded city & highways and rises beyond perimeter', () => {
  assert.equal(groundHeightAt(0, 0), 0);
  assert.equal(groundHeightAt(40, -40), 0);
  assert.equal(groundHeightAt(OUTER_HIGHWAY_RADIUS, 0), 0);
  assert.equal(groundHeightAt(MID_HIGHWAY_RADIUS, 0), 0);
  assert.equal(groundHeightAt(PERIMETER_HIGHWAY_RADIUS, 0), 0);
  assert.equal(groundHeightAt(-132, 104), 0);
  assert.ok(PLAYABLE_RADIUS >= 1000);
  assert.ok(groundHeightAt(PLAYABLE_RADIUS + 25, 0) > 2);
  assert.ok(groundHeightAt(0, -(PLAYABLE_RADIUS + 40)) > 5);
});

test('spawn area around Chakra Plaza avenue is open and free of colliders', () => {
  const spawn = resolveCircleAabbCollision(0, 13, 0.7, STATIC_COLLIDERS);
  assert.equal(spawn.collided, false);
  assert.equal(spawn.x, 0);
  assert.equal(spawn.z, 13);
});

test('every building and enterable venue fits inside PLAYABLE_RADIUS and clears main avenue centerlines', () => {
  assert.ok(CITY_BUILDINGS.length > 100, `Expected > 100 buildings in 2km world, got ${CITY_BUILDINGS.length}`);
  for (const b of CITY_BUILDINGS) {
    const cornerRadius = Math.hypot(Math.abs(b.x) + b.w * 0.5, Math.abs(b.z) + b.d * 0.5);
    assert.ok(cornerRadius < PLAYABLE_RADIUS, `${b.id} exceeds PLAYABLE_RADIUS (${cornerRadius})`);
    // Must not block N/S (x=0) or E/W (z=0) avenue lanes
    const overlapsNsCenter = Math.abs(b.x) - b.w * 0.5 < 6 && b.z > -134 && b.z < 175;
    const overlapsEwCenter = Math.abs(b.z) - b.d * 0.5 < 6 && b.x > -175 && b.x < 158;
    assert.equal(overlapsNsCenter, false, `${b.id} overlaps N/S boulevard`);
    assert.equal(overlapsEwCenter, false, `${b.id} overlaps E/W boulevard`);
  }
  for (const v of ENTERABLE_VENUES) {
    const cornerRadius = Math.hypot(Math.abs(v.x) + v.w * 0.5, Math.abs(v.z) + v.d * 0.5);
    assert.ok(cornerRadius < PLAYABLE_RADIUS, `${v.id} exceeds PLAYABLE_RADIUS`);
  }
});

test('enterable building doorway blocks when closed and allows entry when door is open', () => {
  const shop = ENTERABLE_VENUES.find((v) => v.kind === 'weapon_shop')!;
  const closed = resolveCircleAabbCollision(shop.doorCenterX, shop.doorCenterZ, 0.7, STATIC_COLLIDERS);
  assert.equal(closed.collided, true);

  const openSet = new Set<string>([shop.id]);
  const opened = resolveCircleAabbCollision(shop.doorCenterX, shop.doorCenterZ, 0.7, STATIC_COLLIDERS, openSet);
  assert.equal(opened.collided, false);

  const inside = resolveCircleAabbCollision(shop.x, shop.z, 0.7, STATIC_COLLIDERS, openSet);
  assert.equal(inside.collided, false);
  assert.equal(getVenueAtPosition(shop.x, shop.z)?.id, shop.id);
});

test('resolveCircleAabbCollision pushes entity outside building footprint', () => {
  const testBox = [{ id: 'box', x: 10, z: 10, halfW: 2, halfD: 2, height: 5 }];
  const res = resolveCircleAabbCollision(11.5, 10, 1, testBox);
  assert.equal(res.collided, true);
  assert.ok(res.x >= 13 - 1e-6);
});

test('resolveCircleBounds keeps actor inside PLAYABLE_RADIUS', () => {
  const inside = resolveCircleBounds(10, 10, 1);
  assert.equal(inside.clamped, false);

  const outside = resolveCircleBounds(PLAYABLE_RADIUS + 40, 0, 1);
  assert.equal(outside.clamped, true);
  assert.ok(Math.abs(outside.x - (PLAYABLE_RADIUS - 1)) < 1e-6);
});

test('wanted star escalation, police dispatch, and cooldown decay behave deterministically', () => {
  assert.equal(calculateWantedStars(0), 0);
  assert.equal(calculateWantedStars(15), 1);
  assert.equal(calculateWantedStars(55), 3);
  assert.equal(calculateWantedStars(95), 5);

  assert.deepEqual(calculatePoliceResponse(0), { patrolCars: 0, footOfficers: 0 });
  assert.ok(calculatePoliceResponse(1).patrolCars >= 1);
  assert.ok(calculatePoliceResponse(5).patrolCars >= 3);

  const cooled = updateWantedHeat(30, 2, 10);
  assert.ok(cooled < 30);
  const held = updateWantedHeat(30, 2, 2);
  assert.equal(held, 30);
});

test('getDistrictAt maps coordinates to inner sectors, venues, outer 2km districts, and civic landmarks', () => {
  assert.equal(getDistrictAt(0, 0), 'Chakra Plaza');
  assert.equal(getDistrictAt(-35, -35), 'Spice & Chai Bazaar');
  assert.equal(getDistrictAt(35, -35), 'ISRO Orbital Sector');
  assert.equal(getDistrictAt(-35, 35), 'Dal Lake Ghats');
  assert.equal(getDistrictAt(35, 35), 'Lotus Spaceport');
  assert.equal(getDistrictAt(68, 0), 'Ganga Cyber-Ghats');
  assert.equal(getDistrictAt(-24, -24.5), 'Shastra Armory');

  // Inner civic landmarks
  assert.equal(getDistrictAt(48, -84), 'Surya Police Central HQ');
  assert.equal(getDistrictAt(44, 86), 'Prana Trauma Hospital');
  assert.equal(getDistrictAt(-132, 104), 'Kala Pani Correctional Prison');
  assert.equal(getDistrictAt(0, -176), 'Taj-2099 Sanctuary');
  assert.equal(getDistrictAt(-26, -86), 'Downtown Business District');
  assert.equal(getDistrictAt(-146, -26), 'Indira Suburbs');
  assert.equal(getDistrictAt(-44, 88), 'Vishwakarma Industrial Docks');
  assert.equal(getDistrictAt(136, 40), 'Sangam Waterfront Beach');
  assert.equal(getDistrictAt(0, OUTER_HIGHWAY_RADIUS), 'Surya Ring Expressway');

  // Expanded 2 km x 2 km outer districts & landmarks
  assert.equal(getDistrictAt(520, -395), 'Vayu International Airport');
  assert.equal(getDistrictAt(480, 500), 'Sangam Deep Harbour');
  assert.equal(getDistrictAt(-430, -410), 'Surya Central Park');
  assert.equal(getDistrictAt(-60, -560), 'Maya Shopping & Nightlife Mile');
  assert.equal(getDistrictAt(-60, -300), 'Downtown Financial District');
  assert.equal(getDistrictAt(0, MID_HIGHWAY_RADIUS), 'Surya Orbital Flyover Ring');
  assert.equal(getDistrictAt(0, PERIMETER_HIGHWAY_RADIUS), 'Grand Trunk Perimeter Highway');
  assert.equal(getDistrictAt(-300, 320), 'Vishwakarma Heavy Industry');
  assert.equal(getDistrictAt(-320, 620), 'Kala Pani Industrial Slums');
  assert.equal(getDistrictAt(-320, -80), 'Shanti Residential Suburbs');
  assert.equal(getDistrictAt(-146, -310), 'Surya Police North Precinct');
  assert.equal(getDistrictAt(156, -312), 'Surya MedCity Hospital');
  assert.equal(getDistrictAt(-608, 372), 'Kala Pani Max Correctional');
  assert.equal(getDistrictAt(0, 860), 'Surya Outer Suburbs');
});

test('shortestAngleDelta wraps cleanly across PI boundary', () => {
  const delta = shortestAngleDelta(Math.PI - 0.1, -Math.PI + 0.1);
  assert.ok(Math.abs(delta - 0.2) < 1e-6);
});

test('weapon switching cycles seamlessly across unlocked loadout', () => {
  assert.equal(cycleWeapon('fists', 1), 'pistol');
  assert.equal(cycleWeapon('pistol', 1), 'rifle');
  assert.equal(cycleWeapon('rifle', 1), 'fists');
  assert.equal(cycleWeapon('fists', -1), 'rifle');
  assert.equal(cycleWeapon('rifle', 1, ['fists', 'pistol', 'rifle', 'shotgun']), 'shotgun');

  const pistol = getWeaponSpec('pistol');
  const rifle = getWeaponSpec('rifle');
  assert.ok(rifle.damage > pistol.damage);
  assert.equal(getWeaponSpec('fists').projectileSpeed, 0);
});

test('food store, gym training, and weapon shop apply stat and credit transitions cleanly', () => {
  const food = applyFoodPurchase(BASE_STATS, FOOD_MENU_ITEMS[0]);
  assert.equal(food.ok, true);
  assert.ok(food.next.hp > BASE_STATS.hp);
  assert.ok(food.next.hunger > BASE_STATS.hunger);
  assert.equal(food.next.credits, BASE_STATS.credits - FOOD_MENU_ITEMS[0].price);

  const gym = applyGymTraining(food.next, GYM_EXERCISES[0]);
  assert.equal(gym.ok, true);
  assert.equal(gym.next.strengthLevel, 2);

  const armory = applyWeaponShopPurchase(gym.next, WEAPON_SHOP_ITEMS[0]);
  assert.equal(armory.ok, true);
  assert.ok(armory.next.unlockedWeapons.includes('shotgun'));
});

test('all 10 exploration relics and 8 service stations sit inside playable city and stay reachable', () => {
  assert.equal(EXPLORATION_RELICS.length, 10);
  assert.equal(SERVICE_STATIONS.length, 8);

  const ids = new Set<string>();
  for (const relic of EXPLORATION_RELICS) {
    assert.ok(!ids.has(relic.id), `Duplicate relic id ${relic.id}`);
    ids.add(relic.id);
    assert.ok(Math.hypot(relic.x, relic.z) < PLAYABLE_RADIUS - 10, `${relic.id} outside playable radius`);
    assert.equal(groundHeightAt(relic.x, relic.z), 0, `${relic.id} should sit on flat ground`);
    const col = resolveCircleAabbCollision(relic.x, relic.z, 0.7, STATIC_COLLIDERS);
    assert.equal(col.collided, false, `${relic.id} overlaps building collider`);
  }

  for (const station of SERVICE_STATIONS) {
    assert.ok(Math.hypot(station.x, station.z) < PLAYABLE_RADIUS - 10, `${station.id} outside playable radius`);
    assert.ok(station.radius >= 12, `${station.id} interaction radius should cover vehicles`);
    assert.ok(
      station.kind === 'fuel_station' || station.kind === 'garage',
      `Unexpected station kind ${station.kind}`,
    );
  }
});

test('UNDERGROUND_ZONES and HIDING_SPOTS are inside playable city and detectable via helper queries', () => {
  assert.ok(UNDERGROUND_ZONES.length >= 3);
  for (const ug of UNDERGROUND_ZONES) {
    assert.ok(Math.hypot(ug.x, ug.z) < PLAYABLE_RADIUS - 10, `${ug.id} outside playable radius`);
    const col = resolveCircleAabbCollision(ug.x, ug.z, 0.7, STATIC_COLLIDERS);
    assert.equal(col.collided, false, `${ug.id} center should be walkable`);
    assert.equal(isInsideUndergroundZone(ug.x, 0, ug.z)?.id, ug.id);
    assert.equal(isInsideUndergroundZone(ug.x, ug.h + 2, ug.z), null);
  }

  assert.ok(HIDING_SPOTS.length >= 8);
  for (const spot of HIDING_SPOTS) {
    assert.ok(Math.hypot(spot.x, spot.z) < PLAYABLE_RADIUS - 10, `${spot.id} outside playable radius`);
    assert.equal(findNearbyHidingSpot(spot.x, spot.y, spot.z)?.id, spot.id);
  }

  assert.equal(isInsideCityAlley(-36, -24), true);
});

test('PRISON_COMPOUND has walkable courtyard and South gate toggles cleanly with civic_prison_gate', () => {
  const yard = resolveCircleAabbCollision(
    PRISON_COMPOUND.yardSpawnX,
    PRISON_COMPOUND.yardSpawnZ,
    0.7,
    STATIC_COLLIDERS,
  );
  assert.equal(yard.collided, false);

  const closedGate = resolveCircleAabbCollision(
    PRISON_COMPOUND.gateX,
    PRISON_COMPOUND.gateZ,
    0.7,
    STATIC_COLLIDERS,
  );
  assert.equal(closedGate.collided, true);

  const openedGate = resolveCircleAabbCollision(
    PRISON_COMPOUND.gateX,
    PRISON_COMPOUND.gateZ,
    0.7,
    STATIC_COLLIDERS,
    new Set(['civic_prison_gate']),
  );
  assert.equal(openedGate.collided, false);
});

