export type GamePhase = 'title' | 'cutscene' | 'playing' | 'paused' | 'gameover';

export type VehicleKind = 'rickshaw' | 'interceptor' | 'sedan' | 'police_car';

export type EnemyKind = 'swarmer' | 'sniper' | 'enforcer' | 'police' | 'syndicate_gunship';

export type WeaponId = 'fists' | 'pistol' | 'rifle' | 'shotgun';

export type VenueKind = 'weapon_shop' | 'gym' | 'food_store' | 'safehouse';

export type WeatherKind = 'clear' | 'overcast' | 'rain';
export type TimeMode = 'auto' | 'day' | 'dusk' | 'night';
export type CameraViewMode = 'third_person' | 'first_person';
export type WaterQuality = 'low' | 'medium' | 'high' | 'ultra';

export interface GameSettings {
  timeMode: TimeMode;
  weather: WeatherKind;
  masterVolume: number; // 0..1
  mouseSensitivity: number; // 0.5..2.0
  shadows: boolean;
  trafficDensity: 'low' | 'normal' | 'high';
  waterQuality: WaterQuality;
}

export type PoliceAlertStage =
  | 'none'
  | 'suspicious'
  | 'investigating'
  | 'pursuit'
  | 'searching';

export type PoliceAiState = 'patrol' | 'investigate' | 'pursue' | 'search' | 'roadblock' | 'withdraw';

export type ArrestStage = 'none' | 'warning' | 'cuffing' | 'busted';

export interface StealthStatusSnapshot {
  concealed: boolean;
  reason: string | null;
  detectionMult: number;
  disguised: boolean;
  vehicleSwapped: boolean;
}

export interface PrisonStatusSnapshot {
  detained: boolean;
  facilityName: string;
  sentenceRemainingSec: number;
  bailCost: number;
  gateUnlocked: boolean;
  weaponsConfiscated: boolean;
}

export type CrimeSeverity = 'minor' | 'moderate' | 'severe';

export interface CrimeReportEvent {
  id: string;
  x: number;
  z: number;
  severity: CrimeSeverity;
  timestamp: number;
  witnessed: boolean;
  reported: boolean;
}

export type VehicleFlightMode = 'ground' | 'takeoff' | 'flying' | 'landing';

export interface VehicleHandlingSpec {
  kind: VehicleKind;
  label: string;
  maxSpeed: number;
  accel: number;
  brakeDecel: number;
  turnRate: number;
  maxHull: number;
  flightTopSpeed: number;
  flightAccel: number;
  climbSpeed: number;
  maxAltitude: number;
  weaponCooldown: number;
  weaponDamage: number;
}

export type CutsceneId =
  | 'intro_backstory'
  | 'm1_kiran_briefing'
  | 'm1_complete'
  | 'm2_briefing'
  | 'm2_complete'
  | 'm3_briefing'
  | 'm4_briefing'
  | 'm4_complete'
  | 'm5_briefing'
  | 'm6_briefing'
  | 'm7_briefing'
  | 'campaign_finale';

export interface CutsceneBeat {
  id: string;
  speaker: string;
  speakerRole: string;
  dialogue: string;
  durationSec: number;
  cameraPos: [number, number, number];
  cameraLookAt: [number, number, number];
  actorFocus: 'aarav' | 'kiran' | 'vikram' | 'city';
  mood: 'tense' | 'determined' | 'urgent' | 'triumph';
}

export interface CutsceneScript {
  id: CutsceneId;
  title: string;
  beats: CutsceneBeat[];
}

export type MissionStepAction =
  | 'exit_safehouse'
  | 'reach_contact'
  | 'reach_zone'
  | 'steal_vault_ledger'
  | 'evade_police'
  | 'return_safehouse'
  | 'board_flying_vehicle'
  | 'collect_sky_cores'
  | 'destroy_targets'
  | 'free_roam';

export interface MissionStepDef {
  id: string;
  label: string;
  detail: string;
  action: MissionStepAction;
  targetX: number;
  targetY: number;
  targetZ: number;
  radius: number;
  targetCount: number;
  triggerCutsceneOnComplete?: CutsceneId;
}

export interface CampaignMissionDef {
  id: string;
  code: string;
  title: string;
  storyContext: string;
  rewardCredits: number;
  introCutscene?: CutsceneId;
  steps: MissionStepDef[];
}

export interface ActiveCutsceneSnapshot {
  id: CutsceneId;
  title: string;
  beatIndex: number;
  totalBeats: number;
  speaker: string;
  speakerRole: string;
  dialogue: string;
  progress: number;
}

export interface MissionStateSnapshot {
  missionId: string;
  code: string;
  title: string;
  storyContext: string;
  stepIndex: number;
  totalSteps: number;
  stepLabel: string;
  stepDetail: string;
  stepProgress: number;
  stepTarget: number;
  waypointX: number;
  waypointY: number;
  waypointZ: number;
  waypointIsAirborne: boolean;
  waypointVerticalDelta: number;
  waypointBearingDeg: number;
  waypointScreenX: number | null;
  waypointScreenY: number | null;
  waypointOnScreen: boolean;
  distanceMeters: number;
  isFreeRoam: boolean;
  failReason: string | null;
}

export interface WeaponSpec {
  id: WeaponId;
  slot: 1 | 2 | 3 | 4;
  name: string;
  role: string;
  damage: number;
  cooldown: number;
  range: number;
  projectileSpeed: number;
  pellets: number;
  spreadRad: number;
  accent: string;
  price: number;
}

export interface ColliderBox {
  id: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  height: number;
  label?: string;
  doorId?: string;
  destructibleId?: string;
}

export interface EnterableVenueDef {
  id: string;
  kind: VenueKind;
  name: string;
  tagline: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  accentColor: number;
  signText: string;
  /** Side of the building where the front doorway faces */
  doorSide: 'south' | 'north';
  doorCenterX: number;
  doorCenterZ: number;
  doorWidth: number;
  interactX: number;
  interactZ: number;
  interactLabel: string;
}

export interface ShopUpgradeItem {
  id: string;
  name: string;
  desc: string;
  price: number;
  kind: 'weapon' | 'shield' | 'ammo_damage';
  weaponId?: WeaponId;
}

export interface FoodMenuItem {
  id: string;
  name: string;
  desc: string;
  price: number;
  healHp: number;
  restoreHunger: number;
  restoreStamina: number;
  bonusShield: number;
}

export interface GymExerciseItem {
  id: string;
  name: string;
  desc: string;
  price: number;
  staminaCost: number;
  bonusStrength: number;
  bonusMaxHp: number;
  bonusMaxStamina: number;
  bonusSpeed: number;
}

export interface MissionDef {
  id: string;
  title: string;
  subtitle: string;
  targetType: 'collect_cores' | 'drive_beacon' | 'destroy_drones';
  targetCount: number;
  rewardCredits: number;
  beacon?: { x: number; z: number; label: string };
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind:
    | 'vehicle'
    | 'enemy'
    | 'police'
    | 'police_air'
    | 'core'
    | 'beacon'
    | 'waypoint'
    | 'witness'
    | 'roadblock'
    | 'enemy_vehicle'
    | VenueKind;
  heading?: number;
  altitude?: number;
}

export type InteractableKind =
  | 'gym_dumbbells'
  | 'gym_barbell'
  | 'gym_bench_press'
  | 'gym_treadmill'
  | 'gym_machine'
  | 'food_counter'
  | 'food_kitchen'
  | 'food_table'
  | 'bed'
  | 'sit_chair'
  | 'sit_bench'
  | 'sit_sofa'
  | 'door'
  | 'elevator'
  | 'atm'
  | 'shop_counter'
  | 'garage_equipment'
  | 'vending_machine'
  | 'shower'
  | 'wardrobe'
  | 'computer'
  | 'telephone'
  | 'fuel_pump'
  | 'prison_cot'
  | 'prison_terminal'
  | 'prison_locker'
  | 'prison_bail';

export interface ActiveInteractionSnapshot {
  id: string;
  kind: InteractableKind;
  label: string;
  phase: 'approaching' | 'active' | 'exiting';
  progress: number;
  cancellable: boolean;
}

export interface PromptContext {
  kind: 'door' | 'venue' | 'vault' | 'contact' | 'service_station' | 'interactable';
  id: string;
  label: string;
  isOpen?: boolean;
  venueKind?: VenueKind;
  serviceKind?: 'fuel_station' | 'garage';
  interactKind?: InteractableKind;
  costCredits?: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  outcome: 'none' | 'defeat' | 'mission_failed';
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
  crouching: boolean;
  sprinting: boolean;
  climbing: boolean;
  swimming: boolean;
  rolling: boolean;
  aiming: boolean;
  meleeComboStage: number;
  credits: number;
  score: number;
  wantedStars: number;
  wantedHeat: number;
  suspicionLevel: number; // 0..100 before star 1 or witness report
  policeStage: PoliceAlertStage;
  policeActiveCount: number;
  activeWitnessCount: number;
  searchCenterX: number | null;
  searchCenterZ: number | null;
  searchRadius: number;
  searchRemainingSec: number;
  searchIntensity: number;
  policeWithdrawing: boolean;
  stealthStatus: StealthStatusSnapshot;
  arrestStage: ArrestStage;
  arrestProgress: number;
  canSurrender: boolean;
  prisonState: PrisonStatusSnapshot;
  district: string;
  activeWeapon: WeaponId;
  unlockedWeapons: WeaponId[];
  hitMarker: boolean;
  inVehicle: boolean;
  vehicleName: string;
  vehicleKind: VehicleKind | null;
  vehicleHull: number;
  vehicleMaxHull: number;
  vehicleFlightMode: VehicleFlightMode;
  vehicleAltitude: number;
  hoverLock: boolean;
  vehicleWeaponReady: boolean;
  speedKmh: number;
  boostCharge: number;
  nearbyVehicleName: string | null;
  nearbyPrompt: PromptContext | null;
  activeInteraction: ActiveInteractionSnapshot | null;
  outfitName: string;
  activeVenue: VenueKind | null;
  activeVenueName: string | null;
  insideVenue: VenueKind | null;
  missionTitle: string;
  missionProgress: number;
  missionTarget: number;
  missionsCompleted: number;
  dronesDestroyed: number;
  coresCollected: number;
  relicsCollected: number;
  totalRelics: number;
  highestMissionUnlocked: number;
  missionState: MissionStateSnapshot;
  activeCutscene: ActiveCutsceneSnapshot | null;
  timeOfDayHours: number;
  weather: WeatherKind;
  settings: GameSettings;
  muted: boolean;
  playerX: number;
  playerY: number;
  playerZ: number;
  playerHeading: number;
  cameraMode: CameraViewMode;
  pointerLocked: boolean;
  blips: MinimapBlip[];
  toastMessage: string | null;
}
