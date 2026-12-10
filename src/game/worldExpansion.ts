import type { ColliderBox } from './types';

export type BuildingStyle =
  | 'megatower'
  | 'bazaar'
  | 'temple_spire'
  | 'spaceport_pylon'
  | 'skyscraper'
  | 'residential'
  | 'industrial'
  | 'police_hq'
  | 'hospital'
  | 'prison'
  | 'airport_tower'
  | 'airport_hangar'
  | 'harbour_crane'
  | 'mall'
  | 'nightclub'
  | 'fuel_station'
  | 'garage'
  | 'park_pavilion';

export interface BuildingFootprint {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  style: BuildingStyle;
  accentColor: number;
  signText?: string;
}

export const EXPANDED_PLAYABLE_RADIUS = 1000;
export const EXPANDED_TERRAIN_RADIUS = 1360;
export const MID_HIGHWAY_RADIUS = 420;
export const PERIMETER_HIGHWAY_RADIUS = 780;

// Dedicated major district zones in the 2km x 2km city
export const AIRPORT_ZONE = {
  minX: 280,
  maxX: 840,
  minZ: -510,
  maxZ: -250,
  runwayCenterZ: -395,
  runwayMinX: 315,
  runwayMaxX: 815,
  runwayHalfW: 22,
} as const;

export const HARBOUR_BASIN = {
  minX: 260,
  maxX: 800,
  minZ: 320,
  maxZ: 740,
} as const;

export const CENTRAL_PARK_ZONE = {
  minX: -580,
  maxX: -280,
  minZ: -560,
  maxZ: -260,
  lakeX: -430,
  lakeZ: -410,
  lakeRadius: 34,
} as const;

export interface FlyoverDef {
  id: string;
  x: number;
  z: number;
  yaw: number;
  length: number;
  width: number;
  deckY: number;
}

export const CITY_FLYOVERS: FlyoverDef[] = [
  { id: 'flyover_north', x: 0, z: -420, yaw: 0, length: 92, width: 14, deckY: 6.4 },
  { id: 'flyover_south', x: 0, z: 420, yaw: 0, length: 92, width: 14, deckY: 6.4 },
  { id: 'flyover_west', x: -420, z: 0, yaw: Math.PI / 2, length: 92, width: 14, deckY: 6.4 },
];

export const HARBOUR_PIERS: { id: string; minX: number; maxX: number; minZ: number; maxZ: number }[] = [
  { id: 'pier_north', minX: 256, maxX: 590, minZ: 386, maxZ: 424 },
  { id: 'pier_south', minX: 256, maxX: 590, minZ: 596, maxZ: 634 },
];

export interface ExplorationRelicDef {
  id: string;
  name: string;
  x: number;
  z: number;
}

export const EXPLORATION_RELICS: ExplorationRelicDef[] = [
  { id: 'relic_taj', name: 'Taj Hologram Key', x: 0, z: -152 },
  { id: 'relic_atc', name: 'Vayu Flight Transponder', x: 472, z: -296 },
  { id: 'relic_runway', name: 'Runway Blackbox', x: 770, z: -395 },
  { id: 'relic_harbour', name: 'Maritime Manifest', x: 555, z: 615 },
  { id: 'relic_park', name: 'Botanical Lotus Seed', x: -430, z: -470 },
  { id: 'relic_maya', name: 'Syndicate VIP Keycard', x: 46, z: -542 },
  { id: 'relic_prison', name: 'Kala Pani Override Chip', x: -580, z: 372 },
  { id: 'relic_ganga', name: 'Ganga Tide Relay', x: 152, z: 42 },
  { id: 'relic_west_overpass', name: 'Orbital Ring Pass', x: -420, z: -24 },
  { id: 'relic_akhada', name: 'Vajra Champion Crest', x: -48, z: 586 },
];

export interface ServiceStationDef {
  id: string;
  name: string;
  kind: 'fuel_station' | 'garage';
  x: number;
  z: number;
  radius: number;
}

export const SERVICE_STATIONS: ServiceStationDef[] = [
  { id: 'exp_airport_fuel', name: 'Aero Fuel Station', kind: 'fuel_station', x: 320, z: -310, radius: 15 },
  { id: 'exp_fuel_north', name: 'HP-2099 North Fuel', kind: 'fuel_station', x: -34, z: -342, radius: 15 },
  { id: 'exp_fuel_west', name: 'Bharat Charge West', kind: 'fuel_station', x: -322, z: -32, radius: 15 },
  { id: 'exp_fuel_south', name: 'Surya Petrol South', kind: 'fuel_station', x: -34, z: 332, radius: 15 },
  { id: 'exp_garage_north', name: 'Vikram Auto Garage', kind: 'garage', x: 38, z: -346, radius: 16 },
  { id: 'exp_garage_west', name: 'Shakti Customs Garage', kind: 'garage', x: -326, z: 36, radius: 16 },
  { id: 'exp_garage_south', name: 'Docks Repair Garage', kind: 'garage', x: -168, z: 326, radius: 16 },
  { id: 'exp_harbour_garage', name: 'Marine Harbour Garage', kind: 'garage', x: 206, z: 668, radius: 16 },
];

/**
 * Deterministic PRNG for procedural city infill blocks across outer districts.
 */
function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function clearsRoadAndWaterCorridors(x: number, z: number, w: number, d: number): boolean {
  const hw = w * 0.5 + 4;
  const hd = d * 0.5 + 4;
  const cornerR = Math.hypot(Math.abs(x) + hw, Math.abs(z) + hd);
  if (cornerR >= EXPANDED_PLAYABLE_RADIUS - 14) return false;
  if (cornerR < 194) return false; // Preserve inner city core intact

  // Main N/S & E/W 4-lane cross-city arterial highways
  if (Math.abs(x) - hw < 14) return false;
  if (Math.abs(z) - hd < 14) return false;

  // Secondary cross-city avenues at ±240 and ±520
  for (const lane of [-520, -240, 240, 520]) {
    if (Math.abs(x - lane) - hw < 12) return false;
    if (Math.abs(z - lane) - hd < 12) return false;
  }

  // Concentric highway rings (420m Mid Ring & 780m Perimeter Highway)
  const r = Math.hypot(x, z);
  const radHalf = Math.hypot(hw, hd);
  if (Math.abs(r - MID_HIGHWAY_RADIUS) - radHalf < 15) return false;
  if (Math.abs(r - PERIMETER_HIGHWAY_RADIUS) - radHalf < 16) return false;

  // Cyber-Ganga River channel + ghat banks (x in 64..116)
  if (x + hw > 64 && x - hw < 116) return false;

  // Sangam Oceanfront Beach promenade (x in 130..208, z in -620..220)
  if (x + hw > 130 && x - hw < 208 && z + hd > -620 && z - hd < 220) return false;

  // Airport Runway & Taxiway apron exclusion
  if (
    x + hw > AIRPORT_ZONE.minX &&
    x - hw < AIRPORT_ZONE.maxX &&
    z + hd > AIRPORT_ZONE.minZ &&
    z - hd < AIRPORT_ZONE.maxZ
  ) {
    return false;
  }

  // Harbour water basin exclusion
  if (
    x + hw > HARBOUR_BASIN.minX - 18 &&
    x - hw < HARBOUR_BASIN.maxX + 18 &&
    z + hd > HARBOUR_BASIN.minZ - 18 &&
    z - hd < HARBOUR_BASIN.maxZ + 18
  ) {
    return false;
  }

  // Central Park exclusion (curated park structures sit explicitly inside)
  if (
    x + hw > CENTRAL_PARK_ZONE.minX &&
    x - hw < CENTRAL_PARK_ZONE.maxX &&
    z + hd > CENTRAL_PARK_ZONE.minZ &&
    z - hd < CENTRAL_PARK_ZONE.maxZ
  ) {
    return false;
  }

  return true;
}

/**
 * Curated outer civic, commercial, transport & recreational landmarks +
 * deterministic district infill across the 2 km x 2 km Surya Nagar metropolis.
 */
export function buildExpandedCityBuildings(existing: readonly BuildingFootprint[]): BuildingFootprint[] {
  const result: BuildingFootprint[] = [];

  // 1. Hand-placed Outer Hero Landmarks (Airport, Harbour, Park, Mall, Nightclubs, Fuel, Garages, Civic)
  const landmarks: BuildingFootprint[] = [
    // --- VAYU INTERNATIONAL AIRPORT (NE Sector: x 280..840, z -510..-250) ---
    { id: 'exp_airport_terminal', x: 390, z: -272, w: 54, d: 22, h: 16, style: 'mall', accentColor: 0x38bdf8, signText: 'VAYU TERMINAL' },
    { id: 'exp_airport_atc', x: 472, z: -276, w: 12, d: 12, h: 38, style: 'airport_tower', accentColor: 0x22d3ee, signText: 'VAYU ATC' },
    { id: 'exp_airport_hangar_1', x: 340, z: -478, w: 32, d: 24, h: 13, style: 'airport_hangar', accentColor: 0xf59e0b, signText: 'HANGAR 01' },
    { id: 'exp_airport_hangar_2', x: 404, z: -478, w: 32, d: 24, h: 13, style: 'airport_hangar', accentColor: 0x38bdf8, signText: 'HANGAR 02' },
    { id: 'exp_airport_hangar_3', x: 468, z: -478, w: 32, d: 24, h: 13, style: 'airport_hangar', accentColor: 0xf43f5e, signText: 'CARGO AIR' },
    { id: 'exp_airport_fuel', x: 320, z: -310, w: 16, d: 12, h: 6.2, style: 'fuel_station', accentColor: 0xf59e0b, signText: 'AERO FUEL' },

    // --- SANGAM DEEP HARBOUR & MARITIME DOCKS (SE Sector) ---
    { id: 'exp_harbour_port_hq', x: 214, z: 405, w: 20, d: 18, h: 13, style: 'industrial', accentColor: 0x06b6d4, signText: 'PORT AUTHORITY' },
    { id: 'exp_harbour_crane_1', x: 390, z: 405, w: 14, d: 24, h: 28, style: 'harbour_crane', accentColor: 0xf59e0b, signText: 'CRANE A1' },
    { id: 'exp_harbour_crane_2', x: 510, z: 405, w: 14, d: 24, h: 28, style: 'harbour_crane', accentColor: 0x22d3ee, signText: 'CRANE A2' },
    { id: 'exp_harbour_crane_3', x: 410, z: 615, w: 14, d: 24, h: 28, style: 'harbour_crane', accentColor: 0xf97316, signText: 'CRANE B1' },
    { id: 'exp_harbour_crane_4', x: 530, z: 615, w: 14, d: 24, h: 28, style: 'harbour_crane', accentColor: 0xf59e0b, signText: 'CRANE B2' },
    { id: 'exp_harbour_warehouse_1', x: 206, z: 468, w: 22, d: 28, h: 11, style: 'industrial', accentColor: 0x38bdf8, signText: 'CUSTOMS BAY' },
    { id: 'exp_harbour_garage', x: 206, z: 668, w: 18, d: 14, h: 7.4, style: 'garage', accentColor: 0x22d3ee, signText: 'MARINE GARAGE' },

    // --- SURYA CENTRAL PARK PAVILIONS (NW Sector around Lake at -430, -410) ---
    { id: 'exp_park_pavilion_n', x: -430, z: -486, w: 16, d: 12, h: 7.5, style: 'park_pavilion', accentColor: 0x10b981, signText: 'BOTANICAL HALL' },
    { id: 'exp_park_pavilion_s', x: -430, z: -334, w: 14, d: 11, h: 6.8, style: 'park_pavilion', accentColor: 0xf59e0b, signText: 'PARK CAFE' },
    { id: 'exp_park_gym', x: -322, z: -410, w: 15, d: 14, h: 7.2, style: 'temple_spire', accentColor: 0x38bdf8, signText: 'OPEN AKHADA' },

    // --- DOWNTOWN EXPANSION, SHOPPING & ENTERTAINMENT MILE (North Corridor) ---
    { id: 'exp_mall_grand', x: -64, z: -568, w: 32, d: 24, h: 19, style: 'mall', accentColor: 0xf59e0b, signText: 'SURYA GRAND MALL' },
    { id: 'exp_club_maya', x: 46, z: -564, w: 22, d: 18, h: 15, style: 'nightclub', accentColor: 0xec4899, signText: 'MAYA CLUB 2099' },
    { id: 'exp_club_neon', x: -168, z: -568, w: 20, d: 16, h: 14, style: 'nightclub', accentColor: 0xa855f7, signText: 'SITAR LOUNGE' },
    { id: 'exp_cineplex', x: 164, z: -574, w: 24, d: 18, h: 16, style: 'mall', accentColor: 0x22d3ee, signText: 'HOLO CINEPLEX' },

    // --- OUTER CIVIC SERVICES (Police Precincts, Hospitals, Prison Annex, Fuel, Garages, Restaurants) ---
    { id: 'exp_police_north', x: -146, z: -310, w: 20, d: 16, h: 12, style: 'police_hq', accentColor: 0x3b82f6, signText: 'NORTH PRECINCT' },
    { id: 'exp_police_south', x: 42, z: 318, w: 20, d: 15, h: 11.5, style: 'police_hq', accentColor: 0x3b82f6, signText: 'SOUTH PRECINCT' },
    { id: 'exp_police_west', x: -610, z: -72, w: 20, d: 16, h: 11.5, style: 'police_hq', accentColor: 0x3b82f6, signText: 'WEST PRECINCT' },
    { id: 'exp_hospital_north', x: 156, z: -312, w: 22, d: 16, h: 13.5, style: 'hospital', accentColor: 0xf43f5e, signText: 'SURYA MEDCITY' },
    { id: 'exp_hospital_west', x: -612, z: 74, w: 22, d: 16, h: 13, style: 'hospital', accentColor: 0xf43f5e, signText: 'INDIRA CLINIC' },
    { id: 'exp_prison_west', x: -608, z: 372, w: 34, d: 28, h: 11, style: 'prison', accentColor: 0xf97316, signText: 'KALA PANI MAX' },

    // Fuel Stations & Auto Garages across Outer Roads
    { id: 'exp_fuel_north', x: -34, z: -342, w: 16, d: 12, h: 6.0, style: 'fuel_station', accentColor: 0xf59e0b, signText: 'HP-2099 FUEL' },
    { id: 'exp_fuel_west', x: -322, z: -32, w: 16, d: 12, h: 6.0, style: 'fuel_station', accentColor: 0x22d3ee, signText: 'BHARAT CHARGE' },
    { id: 'exp_fuel_south', x: -34, z: 332, w: 16, d: 12, h: 6.0, style: 'fuel_station', accentColor: 0xf59e0b, signText: 'SURYA PETROL' },
    { id: 'exp_garage_north', x: 38, z: -346, w: 18, d: 14, h: 7.4, style: 'garage', accentColor: 0x38bdf8, signText: 'VIKRAM GARAGE' },
    { id: 'exp_garage_west', x: -326, z: 36, w: 18, d: 14, h: 7.4, style: 'garage', accentColor: 0xf97316, signText: 'SHAKTI CUSTOMS' },
    { id: 'exp_garage_south', x: -168, z: 326, w: 18, d: 14, h: 7.4, style: 'garage', accentColor: 0x10b981, signText: 'DOCKS REPAIR' },

    // Restaurants / Dhabas & Gyms in outer districts
    { id: 'exp_dhaba_north', x: -158, z: -472, w: 15, d: 13, h: 7.5, style: 'bazaar', accentColor: 0xf59e0b, signText: 'TANDOOR PALACE' },
    { id: 'exp_dhaba_east', x: 164, z: 168, w: 15, d: 13, h: 7.5, style: 'bazaar', accentColor: 0xf97316, signText: 'COASTAL DHABA' },
    { id: 'exp_gym_south', x: -48, z: 604, w: 18, d: 15, h: 9.5, style: 'megatower', accentColor: 0x38bdf8, signText: 'IRON AKHADA' },
  ];

  result.push(...landmarks);

  // 2. Procedural District Infill on regular 56m block grid across [-900..900]
  const rand = seededRand(2099042);
  const accents = [0xf59e0b, 0x22d3ee, 0x38bdf8, 0xf43f5e, 0x10b981, 0xa855f7];
  const signPool: Record<string, string[]> = {
    downtown: ['SURYA FINCORP', 'BHARAT TOWERS', 'INDRA CAPITAL', 'VEDA AI', 'CHOLA DATA'],
    shopping: ['CHANDNI MALL', 'NEON BAZAAR', 'SANGEET CLUB', 'TANDOOR 2099', 'SAREE ARCADE'],
    residential: ['SHANTI ENCLAVE', 'LOTUS APARTMENTS', 'GULMOHAR HOMES', 'NILGIRI RESIDENCY'],
    industrial: ['TATA-2099 FOUNDRY', 'VAYU LOGISTICS', 'DECCAN STEEL', 'SURYA REFINERY'],
    beach: ['KONKAN RESORT', 'MARINA CLUB', 'PALM SUITES', 'ARABIAN VIEW'],
  };

  const occupiedCheck = (bx: number, bz: number, bw: number, bd: number): boolean => {
    for (const o of existing) {
      if (Math.abs(bx - o.x) < (bw + o.w) * 0.5 + 8 && Math.abs(bz - o.z) < (bd + o.d) * 0.5 + 8) {
        return true;
      }
    }
    for (const o of result) {
      if (Math.abs(bx - o.x) < (bw + o.w) * 0.5 + 8 && Math.abs(bz - o.z) < (bd + o.d) * 0.5 + 8) {
        return true;
      }
    }
    return false;
  };

  let idx = 0;
  for (let gx = -860; gx <= 860; gx += 62) {
    for (let gz = -860; gz <= 860; gz += 62) {
      const jitterX = (rand() - 0.5) * 10;
      const jitterZ = (rand() - 0.5) * 10;
      const bx = Math.round(gx + jitterX);
      const bz = Math.round(gz + jitterZ);

      // Skip occasional blocks to create plazas, parking lots, and sightlines
      if (rand() < 0.24) continue;

      const r = Math.hypot(bx, bz);
      let zone: 'downtown' | 'shopping' | 'residential' | 'industrial' | 'beach' = 'residential';
      let style: BuildingStyle = 'residential';
      let w = 14 + Math.round(rand() * 8);
      let d = 14 + Math.round(rand() * 8);
      let h = 8 + Math.round(rand() * 7);

      if (Math.abs(bx) < 230 && bz < -200 && bz > -520) {
        zone = 'downtown';
        style = rand() < 0.65 ? 'skyscraper' : 'megatower';
        w = 16 + Math.round(rand() * 8);
        d = 16 + Math.round(rand() * 8);
        h = 34 + Math.round(rand() * 38);
      } else if (Math.abs(bx) < 250 && bz <= -520 && bz > -760) {
        zone = 'shopping';
        style = rand() < 0.4 ? 'mall' : rand() < 0.65 ? 'nightclub' : 'bazaar';
        w = 16 + Math.round(rand() * 9);
        d = 14 + Math.round(rand() * 8);
        h = 13 + Math.round(rand() * 14);
      } else if (bx < -200 && bz > 190 && bz < 580) {
        zone = 'industrial';
        style = 'industrial';
        w = 18 + Math.round(rand() * 10);
        d = 16 + Math.round(rand() * 10);
        h = 9 + Math.round(rand() * 9);
      } else if (bx < -200 && bz >= 580) {
        zone = 'industrial';
        style = rand() < 0.6 ? 'bazaar' : 'industrial';
        w = 12 + Math.round(rand() * 6);
        d = 12 + Math.round(rand() * 6);
        h = 7 + Math.round(rand() * 7);
      } else if (bx > 205 && bz < -100 && bz > -250) {
        zone = 'downtown';
        style = rand() < 0.5 ? 'megatower' : 'temple_spire';
        h = 22 + Math.round(rand() * 20);
      } else if (bx > 205 && bz >= -100 && bz < 260) {
        zone = 'beach';
        style = rand() < 0.45 ? 'megatower' : rand() < 0.75 ? 'residential' : 'bazaar';
        h = 11 + Math.round(rand() * 14);
      } else if (r > 720) {
        // Outer suburbs near city edge
        zone = 'residential';
        style = rand() < 0.8 ? 'residential' : 'bazaar';
        w = 13 + Math.round(rand() * 5);
        d = 12 + Math.round(rand() * 5);
        h = 6.8 + Math.round(rand() * 5);
      } else {
        zone = 'residential';
        style = rand() < 0.58 ? 'residential' : rand() < 0.85 ? 'bazaar' : 'megatower';
        h = style === 'megatower' ? 18 + Math.round(rand() * 14) : 7.5 + Math.round(rand() * 6);
      }

      if (!clearsRoadAndWaterCorridors(bx, bz, w, d)) continue;
      if (occupiedCheck(bx, bz, w, d)) continue;

      const accentColor = accents[idx % accents.length];
      const pool = signPool[zone];
      const signText = rand() < 0.28 ? pool[idx % pool.length] : undefined;

      result.push({
        id: `exp_blk_${idx++}`,
        x: bx,
        z: bz,
        w,
        d,
        h,
        style,
        accentColor,
        signText,
      });
    }
  }

  return result;
}

export function buildFlyoverColliders(): ColliderBox[] {
  // Support bridge piers beneath flyovers (leaving the underpass roadway center open!)
  const cols: ColliderBox[] = [];
  for (const f of CITY_FLYOVERS) {
    const cosY = Math.cos(f.yaw);
    const sinY = Math.sin(f.yaw);
    for (const endSign of [-1, 1]) {
      for (const sideSign of [-1, 1]) {
        const lx = sideSign * (f.width * 0.5 - 0.8);
        const lz = endSign * 18;
        const wx = f.x + lx * cosY + lz * sinY;
        const wz = f.z - lx * sinY + lz * cosY;
        cols.push({
          id: `${f.id}_pier_${endSign}_${sideSign}`,
          x: wx,
          z: wz,
          halfW: 1.0,
          halfD: 1.0,
          height: f.deckY,
        });
      }
    }
  }
  return cols;
}

export function getOuterDistrictAt(x: number, z: number): string {
  const r = Math.hypot(x, z);

  // Specific outer civic landmarks take precedence
  if (Math.hypot(x - -146, z - -310) <= 22) return 'Surya Police North Precinct';
  if (Math.hypot(x - 42, z - 318) <= 22) return 'Surya Police South Precinct';
  if (Math.hypot(x - -610, z - -72) <= 22) return 'Surya Police West Precinct';
  if (Math.hypot(x - 156, z - -312) <= 24) return 'Surya MedCity Hospital';
  if (Math.hypot(x - -612, z - 74) <= 24) return 'Indira Trauma Clinic';
  if (Math.hypot(x - -608, z - 372) <= 32) return 'Kala Pani Max Correctional';

  // Outer expressway rings
  if (Math.abs(r - PERIMETER_HIGHWAY_RADIUS) <= 13) return 'Grand Trunk Perimeter Highway';
  if (Math.abs(r - MID_HIGHWAY_RADIUS) <= 12) return 'Surya Orbital Flyover Ring';

  // Vayu International Airport
  if (
    x >= AIRPORT_ZONE.minX &&
    x <= AIRPORT_ZONE.maxX &&
    z >= AIRPORT_ZONE.minZ &&
    z <= AIRPORT_ZONE.maxZ
  ) {
    return 'Vayu International Airport';
  }

  // Surya Central Park
  if (
    x >= CENTRAL_PARK_ZONE.minX &&
    x <= CENTRAL_PARK_ZONE.maxX &&
    z >= CENTRAL_PARK_ZONE.minZ &&
    z <= CENTRAL_PARK_ZONE.maxZ
  ) {
    return 'Surya Central Park';
  }

  // Sangam Deep Harbour
  if (
    x >= 210 &&
    x <= 840 &&
    z >= 260 &&
    z <= 770
  ) {
    return 'Sangam Deep Harbour';
  }

  // Cyber-Ganga North/South Extension
  if (x >= 62 && x <= 116) return 'Ganga Cyber-Ghats';

  // Sangam Oceanfront Beach
  if (x > 118 && x <= 240 && z >= -620 && z <= 250) {
    return 'Sangam Waterfront Beach';
  }

  // Shopping & Entertainment Mile
  if (Math.abs(x) <= 250 && z <= -500 && z >= -770) {
    return 'Maya Shopping & Nightlife Mile';
  }

  // Extended Downtown North Financial District
  if (Math.abs(x) <= 240 && z < -180 && z > -500) {
    return 'Downtown Financial District';
  }

  // Poor & Industrial Slums (SW Outer)
  if (x < -190 && z >= 560) {
    return 'Kala Pani Industrial Slums';
  }

  // Heavy Industrial & Refinery Belt (SW Mid)
  if (x < -190 && z >= 180 && z < 560) {
    return 'Vishwakarma Heavy Industry';
  }

  // Outer Suburbs
  if (r > 720) {
    return 'Surya Outer Suburbs';
  }

  // West / NW Residential Estates
  if (x < -180 && z < 180) {
    return 'Shanti Residential Suburbs';
  }

  // East / NE Tech & Aerospace Quarter
  if (x >= 180 && z < -180) {
    return 'ISRO Aerospace Estates';
  }

  return 'Surya Metro South';
}
