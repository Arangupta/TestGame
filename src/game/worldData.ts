import type {
  ColliderBox,
  EnterableVenueDef,
  FoodMenuItem,
  GymExerciseItem,
  MissionDef,
  ShopUpgradeItem,
  WeaponId,
  WeaponSpec,
} from './types';
import { SpatialHashGrid } from './spatialIndex';
import {
  buildExpandedCityBuildings,
  buildFlyoverColliders,
  CITY_FLYOVERS,
  EXPANDED_PLAYABLE_RADIUS,
  EXPANDED_TERRAIN_RADIUS,
  getOuterDistrictAt,
  MID_HIGHWAY_RADIUS,
  PERIMETER_HIGHWAY_RADIUS,
  type BuildingFootprint,
  type BuildingStyle,
} from './worldExpansion';

export const WEAPONS: WeaponSpec[] = [
  {
    id: 'fists',
    slot: 1,
    name: 'Vajra Fists',
    role: 'Melee Combo',
    damage: 38,
    cooldown: 0.26,
    range: 3.4,
    projectileSpeed: 0,
    pellets: 1,
    spreadRad: 0,
    accent: '#f59e0b',
    price: 0,
  },
  {
    id: 'pistol',
    slot: 2,
    name: 'Agni Pistol',
    role: 'Rapid Sidearm',
    damage: 25,
    cooldown: 0.19,
    range: 44,
    projectileSpeed: 50,
    pellets: 1,
    spreadRad: 0,
    accent: '#22d3ee',
    price: 0,
  },
  {
    id: 'rifle',
    slot: 3,
    name: 'Trishul Rifle',
    role: 'Heavy Plasma',
    damage: 56,
    cooldown: 0.4,
    range: 58,
    projectileSpeed: 64,
    pellets: 1,
    spreadRad: 0,
    accent: '#fb7185',
    price: 0,
  },
  {
    id: 'shotgun',
    slot: 4,
    name: 'Vajra Scattergun',
    role: 'Triple Plasma Spread',
    damage: 28,
    cooldown: 0.56,
    range: 30,
    projectileSpeed: 54,
    pellets: 3,
    spreadRad: 0.12,
    accent: '#a855f7',
    price: 450,
  },
];

export function getWeaponSpec(id: WeaponId): WeaponSpec {
  return WEAPONS.find((w) => w.id === id) || WEAPONS[0];
}

export function cycleWeapon(
  current: WeaponId,
  direction: 1 | -1,
  unlocked: WeaponId[] = ['fists', 'pistol', 'rifle'],
): WeaponId {
  const pool = WEAPONS.filter((w) => unlocked.includes(w.id));
  if (pool.length === 0) return current;
  const idx = pool.findIndex((w) => w.id === current);
  const safeIdx = idx === -1 ? 0 : idx;
  const nextIdx = (safeIdx + direction + pool.length) % pool.length;
  return pool[nextIdx].id;
}

export const WEAPON_SHOP_ITEMS: ShopUpgradeItem[] = [
  {
    id: 'buy_shotgun',
    name: 'Vajra Scattergun',
    desc: 'Triple-pellet close-quarters plasma blaster (Slot 4)',
    price: 450,
    kind: 'weapon',
    weaponId: 'shotgun',
  },
  {
    id: 'buy_kavach_vest',
    name: 'Kavach Nanoweave Vest',
    desc: 'Refills Energy Shield to full + upgrades Max Shield by +25',
    price: 240,
    kind: 'shield',
  },
  {
    id: 'buy_plasma_overclock',
    name: 'Agni Core Overclock',
    desc: 'Permanently boosts all firearm damage by +20%',
    price: 380,
    kind: 'ammo_damage',
  },
];

export const FOOD_MENU_ITEMS: FoodMenuItem[] = [
  {
    id: 'masala_chai',
    name: 'Cutting Masala Chai',
    desc: 'Hot spiced tea · +22 HP, +25 Hunger, +35 Stamina',
    price: 40,
    healHp: 22,
    restoreHunger: 25,
    restoreStamina: 35,
    bonusShield: 0,
  },
  {
    id: 'samosa_platter',
    name: 'Samosa & Chutney Plate',
    desc: 'Crispy street snack · +38 HP, +42 Hunger, +55 Stamina',
    price: 85,
    healHp: 38,
    restoreHunger: 42,
    restoreStamina: 55,
    bonusShield: 10,
  },
  {
    id: 'royal_biryani',
    name: 'Nizami Cyber-Biryani',
    desc: 'Full feast · +75 HP, +70 Hunger, +90 Stamina, +25 Shield',
    price: 160,
    healHp: 75,
    restoreHunger: 70,
    restoreStamina: 90,
    bonusShield: 25,
  },
  {
    id: 'mango_lassi',
    name: 'Alphonso Bio-Lassi',
    desc: 'Cooling recovery shake · +45 HP, +30 Hunger, Full Stamina',
    price: 110,
    healHp: 45,
    restoreHunger: 30,
    restoreStamina: 120,
    bonusShield: 15,
  },
];

export const GYM_EXERCISES: GymExerciseItem[] = [
  {
    id: 'heavy_bag',
    name: 'Akhada Heavy Bag Sparring',
    desc: 'Permanently +1 Strength & +15% Melee Punch Damage',
    price: 75,
    staminaCost: 22,
    bonusStrength: 1,
    bonusMaxHp: 0,
    bonusMaxStamina: 6,
    bonusSpeed: 0,
  },
  {
    id: 'iron_bench',
    name: 'Gada & Bench Press',
    desc: 'Permanently +1 Strength & +15 Max HP',
    price: 120,
    staminaCost: 28,
    bonusStrength: 1,
    bonusMaxHp: 15,
    bonusMaxStamina: 4,
    bonusSpeed: 0,
  },
  {
    id: 'sprint_treadmill',
    name: 'Vayu Sprint Conditioning',
    desc: 'Permanently +16 Max Stamina & +0.7 m/s Top Run Speed',
    price: 100,
    staminaCost: 25,
    bonusStrength: 0,
    bonusMaxHp: 5,
    bonusMaxStamina: 16,
    bonusSpeed: 0.7,
  },
  {
    id: 'dumbbells_curls',
    name: 'Dumbbell Hypertrophy Curls',
    desc: 'Permanently +1 Strength & +10 Max Stamina',
    price: 60,
    staminaCost: 18,
    bonusStrength: 1,
    bonusMaxHp: 4,
    bonusMaxStamina: 10,
    bonusSpeed: 0.1,
  },
  {
    id: 'barbell_deadlift',
    name: 'Barbell Power Deadlift',
    desc: 'Permanently +2 Strength & +12 Max HP',
    price: 110,
    staminaCost: 28,
    bonusStrength: 2,
    bonusMaxHp: 12,
    bonusMaxStamina: 6,
    bonusSpeed: 0,
  },
  {
    id: 'cable_pulldown',
    name: 'Cyber-Cable Lat Pulldown',
    desc: 'Permanently +1 Strength, +10 Max HP & +8 Max Stamina',
    price: 90,
    staminaCost: 22,
    bonusStrength: 1,
    bonusMaxHp: 10,
    bonusMaxStamina: 8,
    bonusSpeed: 0.15,
  },
];

export interface RooftopElevatorSpec {
  id: string;
  buildingId: string;
  label: string;
  /** Center of the exterior glass elevator shaft */
  shaftX: number;
  shaftZ: number;
  /** Direction the elevator door opens (+1 = south +Z, -1 = north -Z) */
  doorDirZ: 1 | -1;
  groundY: number;
  roofY: number;
  /** Walkable roof pad bounds (main roof + access skybridge) */
  roofMinX: number;
  roofMaxX: number;
  roofMinZ: number;
  roofMaxZ: number;
}

export const ROOFTOP_ELEVATOR_SPECS: RooftopElevatorSpec[] = [
  {
    id: 'elev_surya_corp',
    buildingId: 'dt_nw_1',
    label: 'Surya Corp Sky-Elevator',
    shaftX: -26,
    shaftZ: -77.6,
    doorDirZ: 1,
    groundY: 0,
    roofY: 42,
    roofMinX: -30.5,
    roofMaxX: -21.5,
    roofMinZ: -90.5,
    roofMaxZ: -76.4,
  },
  {
    id: 'elev_vikram_tower',
    buildingId: 'dt_ne_1',
    label: 'Vikram Tower Sky-Elevator',
    shaftX: 24,
    shaftZ: -77.6,
    doorDirZ: 1,
    groundY: 0,
    roofY: 46,
    roofMinX: 19.5,
    roofMaxX: 28.5,
    roofMinZ: -90.5,
    roofMaxZ: -76.4,
  },
  {
    id: 'elev_prana_hospital',
    buildingId: 'civic_hospital',
    label: 'Prana Helipad Elevator',
    shaftX: 44,
    shaftZ: 77.6,
    doorDirZ: -1,
    groundY: 0,
    roofY: 12.66,
    roofMinX: 38.0,
    roofMaxX: 50.0,
    roofMinZ: 76.4,
    roofMaxZ: 91.5,
  },
  {
    id: 'elev_vayu_atc',
    buildingId: 'exp_airport_atc',
    label: 'Vayu ATC Tower Lift',
    shaftX: 472,
    shaftZ: -268.6,
    doorDirZ: 1,
    groundY: 0,
    roofY: 33.1,
    roofMinX: 466.5,
    roofMaxX: 477.5,
    roofMinZ: -281.5,
    roofMaxZ: -267.4,
  },
];

export function getWalkableRoofHeightAt(x: number, z: number, currentY: number): number {
  let highest = 0;
  for (let i = 0; i < ROOFTOP_ELEVATOR_SPECS.length; i++) {
    const e = ROOFTOP_ELEVATOR_SPECS[i];
    if (
      currentY >= e.roofY - 2.0 &&
      x >= e.roofMinX &&
      x <= e.roofMaxX &&
      z >= e.roofMinZ &&
      z <= e.roofMaxZ
    ) {
      if (e.roofY > highest) highest = e.roofY;
    }
  }
  return highest;
}

export const PLAYABLE_RADIUS = EXPANDED_PLAYABLE_RADIUS;
export const WORLD_TERRAIN_RADIUS = EXPANDED_TERRAIN_RADIUS;
export { MID_HIGHWAY_RADIUS, PERIMETER_HIGHWAY_RADIUS };

/**
 * 4 Enterable Buildings positioned right along the main avenues around Chakra Plaza
 * so the player can open doors ([E]), walk directly inside furnished interiors, and interact.
 */
export const ENTERABLE_VENUES: EnterableVenueDef[] = [
  {
    id: 'venue_weapon_shop',
    kind: 'weapon_shop',
    name: 'Shastra Armory',
    tagline: 'Tactical Plasma & Kavach Armor',
    x: -24,
    z: -24.5,
    w: 11.5,
    d: 9.5,
    h: 7.4,
    accentColor: 0xf43f5e,
    signText: 'WEAPON SHOP',
    doorSide: 'south',
    doorCenterX: -24,
    doorCenterZ: -19.75,
    doorWidth: 3.2,
    interactX: -24,
    interactZ: -26.2,
    interactLabel: 'Browse Shastra Armory',
  },
  {
    id: 'venue_gym',
    kind: 'gym',
    name: 'Akhada Cyber-Gym',
    tagline: 'Strength, Endurance & Speed Training',
    x: 24,
    z: -24.5,
    w: 11.5,
    d: 9.5,
    h: 7.2,
    accentColor: 0x38bdf8,
    signText: 'CYBER GYM',
    doorSide: 'south',
    doorCenterX: 24,
    doorCenterZ: -19.75,
    doorWidth: 3.2,
    interactX: 24,
    interactZ: -25.8,
    interactLabel: 'Train at Akhada Gym',
  },
  {
    id: 'venue_food_store',
    kind: 'food_store',
    name: 'Annapurna Dhaba',
    tagline: 'Hot Chai, Samosas & Biryani',
    x: -24,
    z: 24.5,
    w: 11.5,
    d: 9.5,
    h: 6.8,
    accentColor: 0xf59e0b,
    signText: 'DHABA FOODS',
    doorSide: 'north',
    doorCenterX: -24,
    doorCenterZ: 19.75,
    doorWidth: 3.2,
    interactX: -24,
    interactZ: 26.2,
    interactLabel: 'Order at Annapurna Dhaba',
  },
  {
    id: 'venue_safehouse',
    kind: 'safehouse',
    name: 'Surya Niwas House',
    tagline: 'Safe House · Rest & Lay Low',
    x: 24,
    z: 24.5,
    w: 11.5,
    d: 9.5,
    h: 7.0,
    accentColor: 0x10b981,
    signText: 'SURYA HOUSE',
    doorSide: 'north',
    doorCenterX: 24,
    doorCenterZ: 19.75,
    doorWidth: 3.2,
    interactX: 24,
    interactZ: 25.8,
    interactLabel: 'Rest inside Surya Niwas',
  },
];

export function buildVenueWallColliders(v: EnterableVenueDef): ColliderBox[] {
  const wallT = 0.55;
  const halfW = v.w * 0.5;
  const halfD = v.d * 0.5;
  const halfDoor = v.doorWidth * 0.5;
  const wingLen = Math.max(1.2, (v.w - v.doorWidth) * 0.5);
  const leftCenter = v.x - halfDoor - wingLen * 0.5;
  const rightCenter = v.x + halfDoor + wingLen * 0.5;

  const frontZ = v.doorSide === 'south' ? v.z + halfD - wallT * 0.5 : v.z - halfD + wallT * 0.5;
  const backZ = v.doorSide === 'south' ? v.z - halfD + wallT * 0.5 : v.z + halfD - wallT * 0.5;

  return [
    // Back wall
    {
      id: `${v.id}_back`,
      x: v.x,
      z: backZ,
      halfW,
      halfD: wallT * 0.5,
      height: v.h,
    },
    // Left side wall
    {
      id: `${v.id}_left`,
      x: v.x - halfW + wallT * 0.5,
      z: v.z,
      halfW: wallT * 0.5,
      halfD,
      height: v.h,
    },
    // Right side wall
    {
      id: `${v.id}_right`,
      x: v.x + halfW - wallT * 0.5,
      z: v.z,
      halfW: wallT * 0.5,
      halfD,
      height: v.h,
    },
    // Front-left jamb wall
    {
      id: `${v.id}_front_l`,
      x: leftCenter,
      z: frontZ,
      halfW: wingLen * 0.5,
      halfD: wallT * 0.5,
      height: v.h,
    },
    // Front-right jamb wall
    {
      id: `${v.id}_front_r`,
      x: rightCenter,
      z: frontZ,
      halfW: wingLen * 0.5,
      halfD: wallT * 0.5,
      height: v.h,
    },
    // Interactive door leaf collider (active only while door is closed)
    {
      id: `${v.id}_door`,
      x: v.doorCenterX,
      z: v.doorCenterZ,
      halfW: halfDoor,
      halfD: 0.35,
      height: 3.4,
      doorId: v.id,
    },
  ];
}

export type { BuildingFootprint, BuildingStyle };

export const CORE_BUILDINGS: BuildingFootprint[] = [
  // North-West Quadrant — Spice & Chai Bazaar (venue_weapon_shop occupies -24, -24.5)
  { id: 'bazaar_nw_2', x: -46, z: -26, w: 13, d: 11, h: 14, style: 'megatower', accentColor: 0x06b6d4, signText: 'BHARAT-NET' },
  { id: 'bazaar_nw_3', x: -28, z: -48, w: 11, d: 12, h: 11, style: 'bazaar', accentColor: 0xf43f5e, signText: 'चाय BAZAAR' },
  { id: 'bazaar_nw_4', x: -50, z: -48, w: 14, d: 14, h: 24, style: 'temple_spire', accentColor: 0xf59e0b, signText: 'ताज-ORBIT' },

  // North-East Quadrant — ISRO Orbital & Ganga North (venue_gym occupies 24, -24.5)
  { id: 'isro_ne_2', x: 48, z: -26, w: 13, d: 10, h: 12, style: 'bazaar', accentColor: 0xff9933, signText: 'ॐ-DRONE' },
  { id: 'isro_ne_3', x: 30, z: -50, w: 15, d: 15, h: 34, style: 'temple_spire', accentColor: 0x22d3ee, signText: 'ISRO SPIRE' },
  { id: 'isro_ne_4', x: 52, z: -50, w: 12, d: 12, h: 20, style: 'megatower', accentColor: 0xf59e0b, signText: 'काशी घाट' },

  // South-West Quadrant — Dal Lake Ghats & Kashmiri Arcade (venue_food_store occupies -24, 24.5; Dal Lake at -40, 44)
  { id: 'ghat_sw_2', x: -55, z: 26, w: 12, d: 11, h: 16, style: 'temple_spire', accentColor: 0xf59e0b, signText: 'DAL SHIKARA' },
  { id: 'ghat_sw_4', x: -57, z: 54, w: 11, d: 11, h: 12, style: 'bazaar', accentColor: 0xf43f5e, signText: 'SPICE-AI' },

  // South-East Quadrant — Lotus Spaceport & Ganga South (venue_safehouse occupies 24, 24.5)
  { id: 'lotus_se_2', x: 48, z: 28, w: 13, d: 12, h: 20, style: 'megatower', accentColor: 0x38bdf8, signText: 'गंगा TOWER' },
  { id: 'lotus_se_3', x: 30, z: 50, w: 13, d: 13, h: 16, style: 'temple_spire', accentColor: 0xff9933 },
  { id: 'lotus_se_4', x: 52, z: 50, w: 13, d: 13, h: 24, style: 'megatower', accentColor: 0x22d3ee },

  // Lotus Gate Pylons
  { id: 'gate_west', x: -9.5, z: -64, w: 4.5, d: 5, h: 18, style: 'spaceport_pylon', accentColor: 0xf59e0b },
  { id: 'gate_east', x: 9.5, z: -64, w: 4.5, d: 5, h: 18, style: 'spaceport_pylon', accentColor: 0xf59e0b },

  // South Ghat Gate Pylons
  { id: 'sgate_west', x: -9.5, z: 64, w: 4.5, d: 5, h: 14, style: 'spaceport_pylon', accentColor: 0x06b6d4 },
  { id: 'sgate_east', x: 9.5, z: 64, w: 4.5, d: 5, h: 14, style: 'spaceport_pylon', accentColor: 0x06b6d4 },

  // Downtown Business District (North Corridor between r=65..114 & Taj Vista flanks)
  { id: 'dt_nw_1', x: -26, z: -86, w: 14, d: 14, h: 42, style: 'skyscraper', accentColor: 0x38bdf8, signText: 'SURYA CORP' },
  { id: 'dt_ne_1', x: 24, z: -86, w: 14, d: 14, h: 46, style: 'skyscraper', accentColor: 0xf59e0b, signText: 'VIKRAM TOWER' },
  { id: 'dt_nw_2', x: -54, z: -82, w: 13, d: 13, h: 34, style: 'skyscraper', accentColor: 0x22d3ee, signText: 'NEXUS INDIA' },
  { id: 'dt_n_3', x: -22, z: -104, w: 11, d: 10, h: 30, style: 'skyscraper', accentColor: 0x06b6d4 },
  { id: 'dt_n_4', x: 22, z: -104, w: 11, d: 10, h: 32, style: 'skyscraper', accentColor: 0xfbbf24 },
  { id: 'dt_flank_w', x: -44, z: -152, w: 14, d: 14, h: 38, style: 'skyscraper', accentColor: 0x38bdf8, signText: 'AGNI FINANCE' },
  { id: 'dt_flank_e', x: 44, z: -152, w: 14, d: 14, h: 38, style: 'skyscraper', accentColor: 0xf59e0b, signText: 'BHARAT SKY' },

  // Civic Landmarks (Police HQ, Trauma Hospital, Correctional Prison)
  { id: 'civic_police_hq', x: 48, z: -84, w: 18, d: 14, h: 11.5, style: 'police_hq', accentColor: 0x3b82f6, signText: 'POLICE HQ' },
  { id: 'civic_hospital', x: 44, z: 86, w: 18, d: 14, h: 12, style: 'hospital', accentColor: 0xf43f5e, signText: 'PRANA HOSPITAL' },
  { id: 'civic_prison', x: -132, z: 104, w: 24, d: 20, h: 9.5, style: 'prison', accentColor: 0xf97316, signText: 'KALA PANI' },

  // Vishwakarma Industrial & Freight Yard (South / South-West)
  { id: 'ind_wh_1', x: -44, z: 88, w: 18, d: 14, h: 10, style: 'industrial', accentColor: 0xf59e0b, signText: 'VISHWAKARMA' },
  { id: 'ind_wh_2', x: -68, z: 74, w: 14, d: 12, h: 9, style: 'industrial', accentColor: 0xf97316, signText: 'FREIGHT YARD' },
  { id: 'ind_wh_3', x: -48, z: 146, w: 20, d: 15, h: 11, style: 'industrial', accentColor: 0xeab308, signText: 'SURYA DOCKS' },
  { id: 'ind_wh_4', x: -82, z: 140, w: 16, d: 14, h: 13, style: 'industrial', accentColor: 0x38bdf8 },
  { id: 'se_outer_1', x: 34, z: 148, w: 15, d: 14, h: 24, style: 'megatower', accentColor: 0x22d3ee, signText: 'ORBIT TECH' },

  // Indira Suburbs & Residential Villas (West / North-West outer ring)
  { id: 'sub_1', x: -146, z: -26, w: 11, d: 10, h: 6.8, style: 'residential', accentColor: 0x10b981 },
  { id: 'sub_2', x: -146, z: -48, w: 11, d: 10, h: 7.0, style: 'residential', accentColor: 0xf59e0b },
  { id: 'sub_3', x: -146, z: 26, w: 11, d: 10, h: 6.8, style: 'residential', accentColor: 0x38bdf8 },
  { id: 'sub_4', x: -146, z: 48, w: 11, d: 10, h: 7.2, style: 'residential', accentColor: 0x10b981 },
  { id: 'sub_5', x: -116, z: -98, w: 12, d: 10, h: 7.2, style: 'residential', accentColor: 0xfbbf24, signText: 'INDIRA VILLAS' },
  { id: 'sub_6', x: -94, z: -120, w: 12, d: 10, h: 7.0, style: 'residential', accentColor: 0x22d3ee },

  // Sangam Waterfront & Beach Promenade (East Shore beyond Cyber-Ganga Bridges & Boardwalk)
  { id: 'beach_1', x: 158, z: -26, w: 12, d: 14, h: 12, style: 'bazaar', accentColor: 0x06b6d4, signText: 'SANGAM PIER' },
  { id: 'beach_2', x: 158, z: 28, w: 12, d: 14, h: 14, style: 'megatower', accentColor: 0xf59e0b, signText: 'GOA-2099' },
  { id: 'beach_3', x: 152, z: 72, w: 13, d: 12, h: 10, style: 'residential', accentColor: 0x38bdf8, signText: 'BEACH CLUB' },
];

export const OUTER_BUILDINGS: BuildingFootprint[] = buildExpandedCityBuildings(CORE_BUILDINGS);

export const CITY_BUILDINGS: BuildingFootprint[] = [...CORE_BUILDINGS, ...OUTER_BUILDINGS];

export interface UndergroundZoneDef {
  id: string;
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  axis: 'ns' | 'ew';
}

export const UNDERGROUND_ZONES: UndergroundZoneDef[] = [
  {
    id: 'ug_central_metro',
    name: 'Surya Metro Underpass',
    x: -38,
    z: -66,
    w: 10,
    d: 14,
    h: 4.5,
    axis: 'ns',
  },
  {
    id: 'ug_dock_culvert',
    name: 'Vishwakarma Dock Tunnel',
    x: -24,
    z: 112,
    w: 16,
    d: 10,
    h: 4.5,
    axis: 'ew',
  },
  {
    id: 'ug_downtown_garage',
    name: 'Vikram Sub-Parking Bay',
    x: 22,
    z: -138,
    w: 12,
    d: 14,
    h: 4.5,
    axis: 'ns',
  },
];

export interface HidingSpotDef {
  id: string;
  name: string;
  kind: 'alley' | 'foliage' | 'alcove' | 'rooftop_cover';
  x: number;
  y: number;
  z: number;
  radius: number;
}

export const HIDING_SPOTS: HidingSpotDef[] = [
  { id: 'hide_bazaar_alley', name: 'Bazaar Shadow Alcove', kind: 'alley', x: -36, y: 0, z: -24, radius: 3.8 },
  { id: 'hide_armory_nook', name: 'Armory Service Alcove', kind: 'alcove', x: -32, y: 0, z: -24.5, radius: 3.4 },
  { id: 'hide_ghat_foliage', name: 'Dal Lake Banyan Thicket', kind: 'foliage', x: -38, y: 0, z: 30, radius: 4.2 },
  { id: 'hide_isro_alley', name: 'ISRO Conduit Alley', kind: 'alley', x: 38, y: 0, z: -26, radius: 3.8 },
  { id: 'hide_lotus_garden', name: 'Lotus Garden Grove', kind: 'foliage', x: 20, y: 0, z: 38, radius: 4.0 },
  { id: 'hide_dock_crates', name: 'Freight Container Bay', kind: 'alcove', x: -56, y: 0, z: 78, radius: 4.4 },
  { id: 'hide_park_thicket', name: 'Central Park Bamboo Grove', kind: 'foliage', x: -452, y: 0, z: -408, radius: 5.2 },
  { id: 'hide_harbour_stacks', name: 'Harbour Cargo Shelter', kind: 'alcove', x: 230, y: 0, z: 468, radius: 4.5 },
  { id: 'hide_surya_roof', name: 'Surya Corp Rooftop HVAC', kind: 'rooftop_cover', x: -26, y: 42, z: -86, radius: 4.5 },
  { id: 'hide_vikram_roof', name: 'Vikram Tower Roof Tank', kind: 'rooftop_cover', x: 24, y: 46, z: -86, radius: 4.5 },
];

export const PRISON_COMPOUND = {
  id: 'civic_prison',
  name: 'Kala Pani Correctional',
  x: -132,
  z: 104,
  w: 24,
  d: 20,
  h: 9.5,
  gateX: -132,
  gateZ: 113.6,
  yardSpawnX: -132,
  yardSpawnZ: 106,
  releaseSpawnX: -132,
  releaseSpawnZ: 117.5,
} as const;

export function buildPrisonCompoundColliders(b: BuildingFootprint): ColliderBox[] {
  const hw = b.w * 0.5;
  const hd = b.d * 0.5;
  const wallT = 0.8;
  const wallH = 5.8;
  const gateHalfW = 2.1;
  const southWingW = Math.max(2.0, hw - gateHalfW);
  const southLeftX = b.x - gateHalfW - southWingW * 0.5;
  const southRightX = b.x + gateHalfW + southWingW * 0.5;
  const frontZ = b.z + hd - wallT * 0.5;
  const backZ = b.z - hd + wallT * 0.5;

  return [
    { id: `${b.id}_north`, x: b.x, z: backZ, halfW: hw, halfD: wallT * 0.5, height: wallH, label: b.signText },
    { id: `${b.id}_west`, x: b.x - hw + wallT * 0.5, z: b.z, halfW: wallT * 0.5, halfD: hd, height: wallH },
    { id: `${b.id}_east`, x: b.x + hw - wallT * 0.5, z: b.z, halfW: wallT * 0.5, halfD: hd, height: wallH },
    { id: `${b.id}_south_l`, x: southLeftX, z: frontZ, halfW: southWingW * 0.5, halfD: wallT * 0.5, height: wallH },
    { id: `${b.id}_south_r`, x: southRightX, z: frontZ, halfW: southWingW * 0.5, halfD: wallT * 0.5, height: wallH },
    {
      id: `${b.id}_gate`,
      x: b.x,
      z: frontZ,
      halfW: gateHalfW,
      halfD: wallT * 0.5,
      height: 5.2,
      doorId: 'civic_prison_gate',
    },
    // Interior Warden Desk & Cell Partition (leaves ample courtyard around -132, 106)
    { id: `${b.id}_cell_block`, x: b.x - 6.5, z: b.z - 5.2, halfW: 3.4, halfD: 2.2, height: 4.0 },
  ];
}

export function buildUndergroundWallColliders(u: UndergroundZoneDef): ColliderBox[] {
  const wallT = 0.75;
  if (u.axis === 'ns') {
    return [
      { id: `${u.id}_w`, x: u.x - u.w * 0.5 + wallT * 0.5, z: u.z, halfW: wallT * 0.5, halfD: u.d * 0.5, height: u.h },
      { id: `${u.id}_e`, x: u.x + u.w * 0.5 - wallT * 0.5, z: u.z, halfW: wallT * 0.5, halfD: u.d * 0.5, height: u.h },
    ];
  }
  return [
    { id: `${u.id}_n`, x: u.x, z: u.z - u.d * 0.5 + wallT * 0.5, halfW: u.w * 0.5, halfD: wallT * 0.5, height: u.h },
    { id: `${u.id}_s`, x: u.x, z: u.z + u.d * 0.5 - wallT * 0.5, halfW: u.w * 0.5, halfD: wallT * 0.5, height: u.h },
  ];
}

export function isInsideUndergroundZone(x: number, y: number, z: number): UndergroundZoneDef | null {
  for (let i = 0; i < UNDERGROUND_ZONES.length; i++) {
    const u = UNDERGROUND_ZONES[i];
    if (
      y < u.h - 0.3 &&
      Math.abs(x - u.x) <= u.w * 0.46 &&
      Math.abs(z - u.z) <= u.d * 0.48
    ) {
      return u;
    }
  }
  return null;
}

export function isUnderCityFlyover(x: number, y: number, z: number): boolean {
  for (let i = 0; i < CITY_FLYOVERS.length; i++) {
    const f = CITY_FLYOVERS[i];
    if (y >= f.deckY - 0.5) continue;
    const cosY = Math.cos(f.yaw);
    const sinY = Math.sin(f.yaw);
    const dx = x - f.x;
    const dz = z - f.z;
    const localX = dx * cosY - dz * sinY;
    const localZ = dx * sinY + dz * cosY;
    if (Math.abs(localX) <= f.width * 0.48 && Math.abs(localZ) <= f.length * 0.42) {
      return true;
    }
  }
  return false;
}

export function findNearbyHidingSpot(x: number, y: number, z: number): HidingSpotDef | null {
  for (let i = 0; i < HIDING_SPOTS.length; i++) {
    const s = HIDING_SPOTS[i];
    if (Math.abs(y - s.y) > 2.4) continue;
    if (Math.hypot(x - s.x, z - s.z) <= s.radius) {
      return s;
    }
  }
  return null;
}

export function isInsideCityAlley(
  x: number,
  z: number,
  grid: SpatialHashGrid = STATIC_COLLIDER_GRID,
): boolean {
  const nearby = grid.queryCircle(x, z, 8.5, _gridScratch);
  let leftBlock = false;
  let rightBlock = false;
  let frontBlock = false;
  let backBlock = false;
  for (let i = 0; i < nearby.length; i++) {
    const b = nearby[i];
    if (b.height < 4.5) continue;
    const dx = b.x - x;
    const dz = b.z - z;
    if (Math.abs(dz) < b.halfD + 3.5) {
      if (dx < -b.halfW && dx > -(b.halfW + 6.5)) leftBlock = true;
      if (dx > b.halfW && dx < b.halfW + 6.5) rightBlock = true;
    }
    if (Math.abs(dx) < b.halfW + 3.5) {
      if (dz < -b.halfD && dz > -(b.halfD + 6.5)) frontBlock = true;
      if (dz > b.halfD && dz < b.halfD + 6.5) backBlock = true;
    }
  }
  return (leftBlock && rightBlock) || (frontBlock && backBlock);
}

export const STATIC_COLLIDERS: ColliderBox[] = [
  ...CITY_BUILDINGS.flatMap((b) =>
    b.id === 'civic_prison'
      ? buildPrisonCompoundColliders(b)
      : [
          {
            id: b.id,
            x: b.x,
            z: b.z,
            halfW: b.w * 0.5,
            halfD: b.d * 0.5,
            height: b.h,
            label: b.signText,
          },
        ],
  ),
  ...UNDERGROUND_ZONES.flatMap(buildUndergroundWallColliders),
  ...ENTERABLE_VENUES.flatMap(buildVenueWallColliders),
  ...buildFlyoverColliders(),
  // Central Chakra Plaza central pedestal collider
  {
    id: 'chakra_pedestal',
    x: 0,
    z: 0,
    halfW: 2.8,
    halfD: 2.8,
    height: 6,
    label: 'Chakra Monument',
  },
  // Taj-2099 Marble Plinth collider on North horizon
  {
    id: 'taj_monument_plinth',
    x: 0,
    z: -176,
    halfW: 18,
    halfD: 14,
    height: 28,
    label: 'Taj-2099 Mausoleum',
  },
];

export const MISSIONS: MissionDef[] = [
  {
    id: 'm1_cores',
    title: 'Harvest Solar Data Cores',
    subtitle: 'Collect 3 floating saffron energy cores around Surya Nagar',
    targetType: 'collect_cores',
    targetCount: 3,
    rewardCredits: 1200,
  },
  {
    id: 'm2_lotus_run',
    title: 'Lotus Gate Express',
    subtitle: 'Board any vehicle (F) and reach the North Lotus Gate',
    targetType: 'drive_beacon',
    targetCount: 1,
    rewardCredits: 1800,
    beacon: { x: 0, z: -56, label: 'Lotus Spaceport Gate' },
  },
  {
    id: 'm3_drones',
    title: 'Neutralize Rogue Enforcers',
    subtitle: 'Take down 3 patrolling Garuda enforcers',
    targetType: 'destroy_drones',
    targetCount: 3,
    rewardCredits: 2400,
  },
  {
    id: 'm4_isro_drop',
    title: 'ISRO Spire Courier Drop',
    subtitle: 'Deliver encrypted uplink to the ISRO Spire plaza beacon',
    targetType: 'drive_beacon',
    targetCount: 1,
    rewardCredits: 3000,
    beacon: { x: 38, z: -38, label: 'ISRO Spire Beacon' },
  },
];

export const OUTER_HIGHWAY_RADIUS = 122;

export function groundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  const flatBoundary = PLAYABLE_RADIUS - 14;
  if (dist <= flatBoundary) return 0;
  const excess = dist - flatBoundary;
  const ridge = Math.min(44, excess * 0.24);
  const wave =
    Math.sin(x * 0.045) * Math.cos(z * 0.045) * 3.1 +
    Math.sin((x + z) * 0.025) * 2.1;
  const blend = Math.min(1, excess / 18);
  return Math.max(0, ridge + wave * blend);
}

export function getDistrictAt(x: number, z: number): string {
  for (const v of ENTERABLE_VENUES) {
    if (
      Math.abs(x - v.x) <= v.w * 0.48 &&
      Math.abs(z - v.z) <= v.d * 0.48
    ) {
      return v.name;
    }
  }
  if (Math.abs(x - 48) <= 16 && Math.abs(z + 84) <= 13) return 'Surya Police Central HQ';
  if (Math.abs(x - 44) <= 16 && Math.abs(z - 86) <= 13) return 'Prana Trauma Hospital';
  if (Math.abs(x + 132) <= 22 && Math.abs(z - 104) <= 18) return 'Kala Pani Correctional Prison';
  if (Math.abs(x) <= 26 && z <= -132 && z >= -196) return 'Taj-2099 Sanctuary';

  const r = Math.hypot(x, z);
  if (r > 192) {
    return getOuterDistrictAt(x, z);
  }

  if (r < 19) return 'Chakra Plaza';
  if (x > 107) return 'Sangam Waterfront Beach';
  if (x > 62 && x <= 107 && Math.abs(z) < 74) return 'Ganga Cyber-Ghats';
  if (r <= 74) {
    if (x < 0 && z < 0) return 'Spice & Chai Bazaar';
    if (x >= 0 && z < 0) return 'ISRO Orbital Sector';
    if (x < 0 && z >= 0) return 'Dal Lake Ghats';
    return 'Lotus Spaceport';
  }
  if (Math.abs(r - OUTER_HIGHWAY_RADIUS) <= 9) return 'Surya Ring Expressway';
  if (x >= -72 && x <= 70 && z < -68) return 'Downtown Business District';
  if (x < -72 && z < 68) return 'Indira Suburbs';
  if (x < 12 && z >= 68) return 'Vishwakarma Industrial Docks';
  return 'Lotus Spaceport';
}

export function getVenueAtPosition(x: number, z: number): EnterableVenueDef | null {
  for (const v of ENTERABLE_VENUES) {
    if (
      Math.abs(x - v.x) <= v.w * 0.48 &&
      Math.abs(z - v.z) <= v.d * 0.48
    ) {
      return v;
    }
  }
  return null;
}

export const STATIC_COLLIDER_GRID = new SpatialHashGrid(32);
STATIC_COLLIDER_GRID.insertAll(STATIC_COLLIDERS);

const _gridScratch: ColliderBox[] = [];

export function resolveCircleAabbCollisionGrid(
  x: number,
  z: number,
  radius: number,
  grid: SpatialHashGrid = STATIC_COLLIDER_GRID,
  extraColliders?: readonly ColliderBox[],
  openDoors?: Set<string>,
  playerY?: number,
): { x: number; z: number; collided: boolean } {
  const candidates = grid.queryCircle(x, z, radius + 2, _gridScratch);
  if (extraColliders && extraColliders.length > 0) {
    for (let i = 0; i < extraColliders.length; i++) {
      candidates.push(extraColliders[i]);
    }
  }
  return resolveCircleAabbCollision(x, z, radius, candidates, openDoors, playerY);
}

export function resolveCircleAabbCollision(
  x: number,
  z: number,
  radius: number,
  colliders: ColliderBox[],
  openDoors?: Set<string>,
  playerY?: number,
): { x: number; z: number; collided: boolean } {
  let outX = x;
  let outZ = z;
  let collided = false;

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.doorId && openDoors?.has(c.doorId)) {
      continue;
    }
    if (playerY !== undefined && c.height > 0 && playerY >= c.height - 0.55) {
      continue;
    }
    const minX = c.x - c.halfW;
    const maxX = c.x + c.halfW;
    const minZ = c.z - c.halfD;
    const maxZ = c.z + c.halfD;

    const closestX = Math.max(minX, Math.min(outX, maxX));
    const closestZ = Math.max(minZ, Math.min(outZ, maxZ));

    const dx = outX - closestX;
    const dz = outZ - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      collided = true;
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const overlap = radius - dist;
        outX += (dx / dist) * overlap;
        outZ += (dz / dist) * overlap;
      } else {
        const penLeft = Math.abs(outX - minX);
        const penRight = Math.abs(maxX - outX);
        const penTop = Math.abs(outZ - minZ);
        const penBottom = Math.abs(maxZ - outZ);
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);
        if (minPen === penLeft) outX = minX - radius;
        else if (minPen === penRight) outX = maxX + radius;
        else if (minPen === penTop) outZ = minZ - radius;
        else outZ = maxZ + radius;
      }
    }
  }

  return { x: outX, z: outZ, collided };
}

export function resolveCircleBounds(
  x: number,
  z: number,
  radius: number,
  maxRadius = PLAYABLE_RADIUS,
): { x: number; z: number; clamped: boolean } {
  const limit = Math.max(1, maxRadius - radius);
  const dist = Math.hypot(x, z);
  if (dist <= limit) return { x, z, clamped: false };
  const scale = limit / dist;
  return { x: x * scale, z: z * scale, clamped: true };
}

export function calculateWantedStars(heat: number): number {
  if (heat <= 0.1) return 0;
  if (heat < 20) return 1;
  if (heat < 45) return 2;
  if (heat < 70) return 3;
  if (heat < 90) return 4;
  return 5;
}

export function calculatePoliceResponse(stars: number): {
  patrolCars: number;
  footOfficers: number;
} {
  if (stars <= 0) return { patrolCars: 0, footOfficers: 0 };
  if (stars === 1) return { patrolCars: 1, footOfficers: 2 };
  if (stars === 2) return { patrolCars: 2, footOfficers: 3 };
  if (stars <= 4) return { patrolCars: 2, footOfficers: 5 };
  return { patrolCars: 3, footOfficers: 6 };
}

export function updateWantedHeat(
  currentHeat: number,
  dt: number,
  secondsSinceOffense: number,
): number {
  if (currentHeat <= 0) return 0;
  if (secondsSinceOffense > 8) {
    return Math.max(0, currentHeat - dt * 4.2);
  }
  return Math.min(100, currentHeat);
}

export function shortestAngleDelta(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export interface PurePlayerStats {
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  stamina: number;
  maxStamina: number;
  hunger: number;
  strengthLevel: number;
  speedBonus: number;
  damageMultiplier: number;
  credits: number;
  unlockedWeapons: WeaponId[];
}

export function applyFoodPurchase(
  stats: PurePlayerStats,
  item: FoodMenuItem,
): { ok: boolean; reason?: string; next: PurePlayerStats } {
  if (stats.credits < item.price) {
    return { ok: false, reason: 'Not enough credits', next: stats };
  }
  return {
    ok: true,
    next: {
      ...stats,
      credits: stats.credits - item.price,
      hp: Math.min(stats.maxHp, stats.hp + item.healHp),
      hunger: Math.min(100, stats.hunger + item.restoreHunger),
      stamina: Math.min(stats.maxStamina, stats.stamina + item.restoreStamina),
      shield: Math.min(stats.maxShield, stats.shield + item.bonusShield),
    },
  };
}

export function applyGymTraining(
  stats: PurePlayerStats,
  exercise: GymExerciseItem,
): { ok: boolean; reason?: string; next: PurePlayerStats } {
  if (stats.credits < exercise.price) {
    return { ok: false, reason: 'Not enough credits', next: stats };
  }
  if (stats.stamina < exercise.staminaCost) {
    return { ok: false, reason: 'Too tired! Eat at Dhaba or rest', next: stats };
  }
  const nextMaxHp = stats.maxHp + exercise.bonusMaxHp;
  const nextMaxStamina = stats.maxStamina + exercise.bonusMaxStamina;
  return {
    ok: true,
    next: {
      ...stats,
      credits: stats.credits - exercise.price,
      stamina: Math.max(0, stats.stamina - exercise.staminaCost),
      hunger: Math.max(0, stats.hunger - 8),
      strengthLevel: stats.strengthLevel + exercise.bonusStrength,
      maxHp: nextMaxHp,
      hp: Math.min(nextMaxHp, stats.hp + exercise.bonusMaxHp),
      maxStamina: nextMaxStamina,
      speedBonus: Number((stats.speedBonus + exercise.bonusSpeed).toFixed(2)),
    },
  };
}

export function applyWeaponShopPurchase(
  stats: PurePlayerStats,
  item: ShopUpgradeItem,
): { ok: boolean; reason?: string; next: PurePlayerStats } {
  if (stats.credits < item.price) {
    return { ok: false, reason: 'Not enough credits', next: stats };
  }
  if (item.kind === 'weapon' && item.weaponId) {
    if (stats.unlockedWeapons.includes(item.weaponId)) {
      return { ok: false, reason: 'Already owned', next: stats };
    }
    return {
      ok: true,
      next: {
        ...stats,
        credits: stats.credits - item.price,
        unlockedWeapons: [...stats.unlockedWeapons, item.weaponId],
      },
    };
  }
  if (item.kind === 'shield') {
    const nextMaxShield = stats.maxShield + 25;
    return {
      ok: true,
      next: {
        ...stats,
        credits: stats.credits - item.price,
        maxShield: nextMaxShield,
        shield: nextMaxShield,
      },
    };
  }
  return {
    ok: true,
    next: {
      ...stats,
      credits: stats.credits - item.price,
      damageMultiplier: Number((stats.damageMultiplier + 0.2).toFixed(2)),
    },
  };
}
