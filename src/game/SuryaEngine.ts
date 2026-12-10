import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { AssetRegistry } from './assetRegistry';
import { SoundEngine } from './audio';
import {
  applyMouseLookDelta,
  computeCameraRelativeMove,
  computeDynamicCameraFov,
  computeFirstPersonCameraPose,
  computeThirdPersonCameraIdeal,
  cycleCameraMode,
  normalizeAngleRad,
  resolveRayAabbObstruction,
} from './cameraSystem';
import { InputManager } from './inputManager';
import {
  advanceMeleeCombo,
  getWaterSampleAt,
  isTrafficIntersectionRed,
  resolveVehicleCollisionImpulse,
  tickMeleeComboState,
  type MeleeComboState,
} from './locomotionSystem';
import {
  PLAYER_OUTFITS,
  advanceClockHours,
  beginInteraction,
  createInitialInteractionState,
  evaluateInteractionPose,
  findClosestInteractable,
  requestCancelActiveInteraction,
  stepInteraction,
  yawTowardPoint,
  type InteractionSystemState,
  type WorldInteractable,
} from './interactionSystem';
import {
  applyPlayerOutfit,
  createAtmKioskProp,
  createBeachChairProp,
  createBuildingGroup,
  createCentralParkStage,
  createChakraMonument,
  createCivilianModel,
  createCorePickup,
  createDalLakeOasis,
  createDestructibleProp,
  createExplorationRelicPickup,
  createEnterableVenueGroup,
  createFlyoverOverpass,
  createFuelDispenserProp,
  createGangaRiverAndGhats,
  createGarageWelderProp,
  createHidingCoverProp,
  createHighwayGantryProp,
  createNpcEnemyModel,
  createParkBenchProp,
  createPayphoneProp,
  createPlayerModel,
  createPrisonGateProp,
  createRoadblockProp,
  createRooftopElevatorProp,
  createSangamBeachStage,
  createSangamHarbourStage,
  createStoryNpcModel,
  createStreetLampProp,
  createSyndicateGunshipModel,
  createSyndicateVaultProp,
  createTajMahalMonument,
  createToranaAndChaiProps,
  createTrafficLightProp,
  createUndergroundTunnelProp,
  createVayuAirportStage,
  createVehicleModel,
  createVendingMachineProp,
  setPlayerRigWeapon,
  setRigInteractionProp,
  type EnterableVenueInstance,
  type HumanoidRig,
  type NpcEnemyRig,
  type PlayerRig,
  type VehicleRig,
} from './models';
import {
  computeArrestBailCost,
  computeEscalatedPoliceResponse,
  computePrisonSentenceSec,
  createInitialPoliceState,
  determineUnitAiState,
  evaluatePlayerStealth,
  hasLineOfSight2DGrid,
  notifyVehicleOrOutfitSwitch,
  onWitnessReportedCrime,
  registerCrimeOffense,
  shouldSuppressWeaponFireCrime,
  stepArrestProgress,
  stepProgressivePoliceState,
  type ProgressivePoliceState,
} from './policeSystem';
import {
  CAMPAIGN_MISSIONS,
  CUTSCENES,
  DEFAULT_GAME_SETTINGS,
  distance3D,
  getMissionByIndex,
  PROGRESS_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  STORY_NPCS,
  VAULT_LOCATION,
} from './storyData';
import {
  createAsphaltRoughnessTexture,
  createAsphaltTexture,
  createContactShadowTexture,
  createFacadeTexture,
  createMarbleTexture,
  createRoadStripTexture,
  createSidewalkTexture,
  createStoneBumpTexture,
  createWaterTexture,
} from './textures';
import type {
  ActiveCutsceneSnapshot,
  ActiveInteractionSnapshot,
  ArrestStage,
  CameraViewMode,
  ColliderBox,
  CrimeSeverity,
  CutsceneId,
  EnemyKind,
  GamePhase,
  GameSettings,
  HudSnapshot,
  MinimapBlip,
  MissionStateSnapshot,
  MissionStepDef,
  PrisonStatusSnapshot,
  PromptContext,
  StealthStatusSnapshot,
  VehicleKind,
  VenueKind,
  WeaponId,
} from './types';
import {
  createVehiclePhysicsState,
  getVehicleDamageTier,
  stepVehiclePhysics,
  toggleVehicleFlightMode,
  VEHICLE_SPECS,
  type VehiclePhysicsState,
} from './vehiclePhysics';
import {
  applyFoodPurchase,
  applyGymTraining,
  applyWeaponShopPurchase,
  CITY_BUILDINGS,
  CORE_BUILDINGS,
  cycleWeapon,
  ENTERABLE_VENUES,
  findNearbyHidingSpot,
  FOOD_MENU_ITEMS,
  getDistrictAt,
  getVenueAtPosition,
  getWalkableRoofHeightAt,
  getWeaponSpec,
  groundHeightAt,
  GYM_EXERCISES,
  HIDING_SPOTS,
  isInsideCityAlley,
  isInsideUndergroundZone,
  isUnderCityFlyover,
  MID_HIGHWAY_RADIUS,
  OUTER_BUILDINGS,
  OUTER_HIGHWAY_RADIUS,
  PERIMETER_HIGHWAY_RADIUS,
  PLAYABLE_RADIUS,
  PRISON_COMPOUND,
  ROOFTOP_ELEVATOR_SPECS,
  resolveCircleAabbCollision,
  resolveCircleAabbCollisionGrid,
  resolveCircleBounds,
  shortestAngleDelta,
  STATIC_COLLIDER_GRID,
  STATIC_COLLIDERS,
  UNDERGROUND_ZONES,
  WEAPON_SHOP_ITEMS,
  type PurePlayerStats,
  type RooftopElevatorSpec,
} from './worldData';
import {
  CENTRAL_PARK_ZONE,
  CITY_FLYOVERS,
  EXPLORATION_RELICS,
  HARBOUR_BASIN,
  SERVICE_STATIONS,
} from './worldExpansion';
import { WorldStreamer } from './worldStreamer';
import { WaterSystem, type WaterWakeImpulse } from './waterSystem';

interface VehicleEntity {
  id: string;
  name: string;
  kind: VehicleKind;
  rig: VehicleRig;
  phys: VehiclePhysicsState;
  occupiedByPlayer: boolean;
  isPolice?: boolean;
  isPoliceAir?: boolean;
  isRoadblock?: boolean;
  deployedOfficers?: boolean;
  trafficAngle?: number;
  trafficRadius?: number;
  trafficDir?: number;
  airCruiseAlt?: number;
  airTargetAlt?: number;
  airPhaseTimer?: number;
  weaponCooldown: number;
  searchAngle: number;
  smokeTimer: number;
  steerInput?: number;
  visualSteerAngle?: number;
  prevX?: number;
  prevZ?: number;
  withdrawing?: boolean;
  withdrawTimer?: number;
}

interface EnemyEntity {
  id: string;
  kind: EnemyKind;
  rig: NpcEnemyRig;
  gunshipMesh?: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  heading: number;
  hp: number;
  maxHp: number;
  state: 'patrol' | 'windup' | 'recover' | 'ko';
  stateTimer: number;
  hitFlashTimer: number;
  strafeSign: number;
  homeX: number;
  homeZ: number;
  walkDist: number;
  aimBlend: number;
  punchTimer: number;
  punchSide: number;
  searchAngle: number;
  isMissionTarget?: boolean;
  withdrawing?: boolean;
  withdrawTimer?: number;
}

interface CivilianEntity {
  id: string;
  rig: HumanoidRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  heading: number;
  walkDist: number;
  waypointX: number;
  waypointZ: number;
  pauseTimer: number;
  fleeTimer: number;
  witnessTimer: number;
  witnessReported: boolean;
  witnessCrimeX?: number;
  witnessCrimeY?: number;
  witnessCrimeZ?: number;
  hp: number;
  koTimer: number;
  koSeed: number;
}

interface VenueRuntimeEntity {
  instance: EnterableVenueInstance;
  openRatio: number;
  targetOpen: number;
}

interface ProjectileEntity {
  active: boolean;
  fromPlayer: boolean;
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  damage: number;
}

interface CorePickupEntity {
  id: string;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  respawnTimer: number;
  isSkyCore?: boolean;
  isRelic?: boolean;
  relicId?: string;
  relicName?: string;
}

interface DestructibleEntity {
  id: string;
  kind: 'crate' | 'cone' | 'barrier';
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotZ: number;
  knocked: boolean;
  respawnTimer: number;
  collider?: ColliderBox;
}

interface TrafficLightEntity {
  redMat: THREE.MeshStandardMaterial;
  amberMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
  axis: 'ns' | 'ew';
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

// Pre-allocated scratch math objects (zero GC inside tick)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _aimTarget = new THREE.Vector3();
const _ndc2 = new THREE.Vector2();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scaleVec = new THREE.Vector3();
const _euler = new THREE.Euler();
const _skyColor = new THREE.Color();
const _fogColor = new THREE.Color();
const _lerpTargetColor = new THREE.Color();
const _sunDirVec = new THREE.Vector3(0.4, 0.8, 0.3);
const _skyZenithColor = new THREE.Color(0x28568a);
const _skyHorizonColor = new THREE.Color(0x7ca3cb);
const _projBoxScratch: ColliderBox[] = [];
const _airBoxScratch: ColliderBox[] = [];

const PARTICLE_POOL_SIZE = 180;
const PROJECTILE_POOL_SIZE = 44;
const RAIN_COUNT = 260;
const SUN_SHADOW_FRUSTUM_HALF = 75;
const SUN_SHADOW_MAP_SIZE = 1024;

export class SuryaEngine {
  private container: HTMLElement;
  private onHudUpdate: (hud: HudSnapshot) => void;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private audio = new SoundEngine();

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsed = 0;
  private hudSyncTimer = 0;

  // Settings & Atmosphere
  private settings: GameSettings;
  private timeOfDayHours = 17.6; // starts warm Indian golden-hour dusk
  private sky!: Sky;
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private streetLampMats: THREE.MeshStandardMaterial[] = [];
  private trafficLights: TrafficLightEntity[] = [];
  private wetRoadMats: THREE.MeshStandardMaterial[] = [];
  private rainMesh!: THREE.InstancedMesh;
  private rainPositions: Float32Array = new Float32Array(RAIN_COUNT * 3);

  // Game state & RPG stats
  private phase: GamePhase = 'title';
  private outcome: 'none' | 'defeat' | 'mission_failed' = 'none';
  private hp = 100;
  private maxHp = 100;
  private shield = 100;
  private maxShield = 100;
  private stamina = 100;
  private maxStamina = 100;
  private hunger = 85;
  private strengthLevel = 1;
  private speedBonus = 0;
  private damageMultiplier = 1;
  private unlockedWeapons: WeaponId[] = ['fists', 'pistol', 'rifle'];
  private credits = 500;
  private score = 0;
  private dronesDestroyed = 0;
  private coresCollected = 0;
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private activeVenue: VenueKind | null = null;

  // Story Campaign & Cutscenes
  private missionIndex = 0;
  private missionStepIndex = 0;
  private missionStepProgress = 0;
  private missionsCompleted = 0;
  private highestMissionUnlocked = 0;
  private collectedRelicIds = new Set<string>();
  private webglContextLost = false;
  private missionFailReason: string | null = null;
  private vaultAlarmDelay = 0;
  private activeCutsceneId: CutsceneId | null = null;
  private cutsceneBeatIndex = 0;
  private cutsceneBeatTimer = 0;
  private kiranRig!: HumanoidRig;
  private vikramRig!: HumanoidRig;
  private vaultProp!: THREE.Group;

  // Progressive Police, Stealth, Arrest & Prison System
  private policeState: ProgressivePoliceState = createInitialPoliceState();
  private lastEnemyCombatAt = -999;
  private roadblockProps: { group: THREE.Group; x: number; z: number }[] = [];
  private prisonGateProp: {
    group: THREE.Group;
    gateLeaf: THREE.Group;
    beaconMat: THREE.MeshStandardMaterial;
  } | null = null;
  private prisonGateOpenRatio = 0;
  private stealthStatus: StealthStatusSnapshot = {
    concealed: false,
    reason: null,
    detectionMult: 1,
    disguised: false,
    vehicleSwapped: false,
  };
  private arrestStage: ArrestStage = 'none';
  private arrestProgress = 0;
  private arrestHoldTimer = 0;
  private surrendering = false;
  private prisonState: PrisonStatusSnapshot = {
    detained: false,
    facilityName: PRISON_COMPOUND.name,
    sentenceRemainingSec: 0,
    bailCost: 0,
    gateUnlocked: false,
    weaponsConfiscated: false,
  };
  private confiscatedWeapons: WeaponId[] = [];

  // Juice / timing
  private hitstopTimer = 0;
  private trauma = 0;
  private defeatDelayTimer = 0;
  private blinkTimer = 3.2;

  // Player kinematic state
  private playerRig!: PlayerRig;
  private px = 0;
  private py = 0;
  private pz = 14;
  private pvx = 0;
  private pvy = 0;
  private pvz = 0;
  private pHeading = Math.PI;
  private pGrounded = true;
  private crouching = false;
  private sprinting = false;
  private climbing = false;
  private climbTimer = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private walkDist = 0;
  private lastStrideSign = 1;
  private dashCooldown = 0;
  private dashTimer = 0;
  private fireCooldown = 0;
  private activeWeapon: WeaponId = 'pistol';
  private punchTimer = 0;
  private punchSide = 1;
  private meleeCombo: MeleeComboState = { stage: 0, windowTimer: 0, activeTimer: 0 };
  private rollTimer = 0;
  private rollCooldown = 0;
  private rollDuration = 0.42;
  private inWater = false;
  private waterSplashTimer = 0;
  private weaponRecoil = 0;
  private aimPoseTimer = 0;
  private aimBlend = 0;
  private muzzleFlashTimer = 0;
  private squashX = 1;
  private squashY = 1;
  private activeVehicle: VehicleEntity | null = null;

  // Camera & Input Hub
  private input!: InputManager;
  private cameraMode: CameraViewMode = 'third_person';
  private externalModalOpen = false;
  private camYaw = 0;
  private camPitch = 0.25;
  private camDistance = 7.2;
  private camTarget = new THREE.Vector3(0, 1.7, 14);
  private camCurrentPos = new THREE.Vector3(0, 4.1, 21.2);
  private aimRaycaster = new THREE.Raycaster();
  private hitMarkerTimer = 0;

  // World entities & subsystems
  private assetRegistry = new AssetRegistry();
  private waterSystem!: WaterSystem;
  private worldStreamer!: WorldStreamer;
  private waterWakes: WaterWakeImpulse[] = [
    { x: 0, z: 0, intensity: 0, radius: 1.5 },
    { x: 0, z: 0, intensity: 0, radius: 2.2 },
    { x: -40, z: 44, intensity: 0.25, radius: 1.4 },
    { x: -40, z: 44, intensity: 0.25, radius: 1.4 },
  ];
  private prevPlayerInWater = false;
  private shadowTex!: THREE.CanvasTexture;
  private waterTex!: THREE.CanvasTexture;
  private chakraRing!: THREE.Group;
  private tajHalo!: THREE.Mesh;
  private gangaDiyas: THREE.Group[] = [];
  private dalBoats: THREE.Group[] = [];
  private beaconGroup!: THREE.Group;
  private beaconBeam!: THREE.Mesh;
  private beaconAirArrow!: THREE.Group;
  private beaconArrowMat!: THREE.MeshBasicMaterial;
  private beaconTargetIsAirborne = false;
  private venues: VenueRuntimeEntity[] = [];
  private openDoorIds = new Set<string>();
  private interactionState: InteractionSystemState = createInitialInteractionState();
  private worldInteractables: WorldInteractable[] = [];
  private elevatorRuntimes: {
    spec: RooftopElevatorSpec;
    cabinGroup: THREE.Group;
    currentY: number;
    atTop: boolean;
  }[] = [];
  private currentOutfitIndex = 0;
  private valetDeliveryCount = 0;
  private vehicles: VehicleEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private civilians: CivilianEntity[] = [];
  private pickups: CorePickupEntity[] = [];
  private destructibles: DestructibleEntity[] = [];
  private dynamicColliders: ColliderBox[] = [];
  private projectiles: ProjectileEntity[] = [];
  private particles: ParticleSlot[] = [];
  private particleMesh!: THREE.InstancedMesh;
  private raycastCoreObstacles: THREE.Object3D[] = [];
  private raycastObstacles: THREE.Object3D[] = [];
  private cameraRaycaster = new THREE.Raycaster();
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    onHudUpdate: (hud: HudSnapshot) => void,
    autostart: boolean,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.settings = this.loadSettings();
    this.loadProgress();

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: this.isSoftwareGl,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = 0x241d29;
    this.scene.background = new THREE.Color(skyColor);
    this.scene.fog = new THREE.FogExp2(skyColor, 0.0028);

    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.25, 1500);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.setupLighting();
    this.buildWorld();
    this.buildPools();
    this.resetWorldEntities();
    this.applySettingsEffects();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.input = new InputManager(this.renderer.domElement, {
      canPlay: () => this.phase === 'playing',
      isModalOpen: () => Boolean(this.activeVenue) || this.externalModalOpen,
      isFirstPerson: () => this.cameraMode === 'first_person',
      onPointerLockChange: () => {
        if (!this.disposed) this.emitHud();
      },
      onFireDown: () => {
        if (this.phase === 'playing' && !this.activeVenue && !this.externalModalOpen) {
          this.firePlayerPulse();
        }
      },
    });

    this.bindEvents();

    if (autostart) {
      this.startGame({ skipCutscene: true });
      this.updatePlaying(0.016);
    } else {
      this.setPhase('title');
      this.updateTitleTour(0.016);
    }

    this.renderer.render(this.scene, this.camera);
    this.lastTime = performance.now();
    this.scheduleNextFrame(false);
  }

  private loadSettings(): GameSettings {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_GAME_SETTINGS, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage failure
    }
    return { ...DEFAULT_GAME_SETTINGS };
  }

  private loadProgress(): void {
    try {
      const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        highestMissionUnlocked?: number;
        collectedRelicIds?: string[];
      };
      if (typeof parsed.highestMissionUnlocked === 'number') {
        this.highestMissionUnlocked = Math.max(
          0,
          Math.min(CAMPAIGN_MISSIONS.length - 1, parsed.highestMissionUnlocked),
        );
      }
      if (Array.isArray(parsed.collectedRelicIds)) {
        this.collectedRelicIds = new Set(
          parsed.collectedRelicIds.filter((id) => typeof id === 'string'),
        );
      }
    } catch {
      // ignore storage failure
    }
  }

  private saveProgress(): void {
    try {
      localStorage.setItem(
        PROGRESS_STORAGE_KEY,
        JSON.stringify({
          highestMissionUnlocked: this.highestMissionUnlocked,
          collectedRelicIds: Array.from(this.collectedRelicIds),
        }),
      );
    } catch {
      // ignore storage failure
    }
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    const prevTraffic = this.settings.trafficDensity;
    this.settings = { ...this.settings, ...partial };
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // ignore storage failure
    }
    this.applySettingsEffects();
    if (partial.trafficDensity && partial.trafficDensity !== prevTraffic) {
      this.syncTrafficDensity();
    }
    this.emitHud();
  }

  private applySettingsEffects(): void {
    this.audio.setVolume(this.settings.masterVolume);
    this.audio.updateRainAmbience(
      this.phase === 'playing' && this.settings.weather === 'rain',
    );
    if (this.sunLight) {
      this.sunLight.castShadow = !this.isSoftwareGl && this.settings.shadows;
    }
    this.waterSystem?.setQuality(this.settings.waterQuality ?? 'high', this.isSoftwareGl);
    if (this.settings.timeMode === 'day') this.timeOfDayHours = 13.5;
    else if (this.settings.timeMode === 'dusk') this.timeOfDayHours = 17.8;
    else if (this.settings.timeMode === 'night') this.timeOfDayHours = 22.5;
    this.updateSkyAndWeather(0);
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x26150e, 0.5);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffcf96, 1.55);
    this.sunLight.position.set(45, 72, 32);
    this.sunLight.castShadow = !this.isSoftwareGl && this.settings.shadows;
    this.sunLight.shadow.mapSize.width = SUN_SHADOW_MAP_SIZE;
    this.sunLight.shadow.mapSize.height = SUN_SHADOW_MAP_SIZE;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 210;
    const d = SUN_SHADOW_FRUSTUM_HALF;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    this.rimLight.position.set(-40, 28, -65);
    this.scene.add(this.rimLight);
  }

  private buildWorld(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.shadowTex = this.assetRegistry.track(createContactShadowTexture());
    this.waterTex = this.assetRegistry.track(createWaterTexture(maxAniso));
    const marbleTex = this.assetRegistry.track(createMarbleTexture(maxAniso));
    const asphaltTex = this.assetRegistry.track(createAsphaltTexture(maxAniso));
    const asphaltRough = this.assetRegistry.track(createAsphaltRoughnessTexture(maxAniso));
    const roadTex = this.assetRegistry.track(createRoadStripTexture(maxAniso));
    const sidewalkTex = this.assetRegistry.track(createSidewalkTexture(maxAniso));
    const stoneBump = this.assetRegistry.track(createStoneBumpTexture());

    this.sky = new Sky();
    this.sky.scale.setScalar(450000);
    const skyUniforms = this.sky.material.uniforms;
    skyUniforms.turbidity.value = 10;
    skyUniforms.rayleigh.value = 2.6;
    skyUniforms.mieCoefficient.value = 0.005;
    skyUniforms.mieDirectionalG.value = 0.84;
    this.scene.add(this.sky);

    const terrainGeo = new THREE.PlaneGeometry(2720, 2720, 112, 112);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      let vy = groundHeightAt(vx, vz);
      if (Math.abs(vx) < 30 && vz < -70 && vz > -196) vy = 0;
      if (vx > 70 && vx < 107 && Math.abs(vz) < 920) vy = -1.8;
      if (
        vx > HARBOUR_BASIN.minX &&
        vx < HARBOUR_BASIN.maxX &&
        vz > HARBOUR_BASIN.minZ &&
        vz < HARBOUR_BASIN.maxZ
      ) {
        vy = -2.2;
      }
      pos.setY(i, vy);
    }
    terrainGeo.computeVertexNormals();
    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0x15121d,
      roughness: 0.94,
      metalness: 0.04,
      envMapIntensity: 0.22,
      bumpMap: stoneBump,
      bumpScale: 0.35,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    // Non-overlapping 2 km x 2 km Asphalt City Deck leaving Cyber-Ganga & Sangam Harbour basins depressed
    const cityFloorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: asphaltTex,
      roughness: 0.78,
      roughnessMap: asphaltRough,
      metalness: 0.12,
      envMapIntensity: 0.35,
    });
    this.wetRoadMats.push(cityFloorMat);

    const deckSegments: [number, number, number, number][] = [
      [-460, 0, 1060, 1980],     // West city (-990..70, -990..990)
      [549, -335, 882, 1310],    // East North/Central (108..990, -990..320)
      [184, 655, 152, 670],      // East Harbour-West strip (108..260, 320..990)
      [625, 865, 730, 250],      // East Harbour-South (260..990, 740..990)
      [895, 530, 190, 420],      // East Harbour-East strip (800..990, 320..740)
    ];
    for (const [dx, dz, dw, dd] of deckSegments) {
      const geo = new THREE.PlaneGeometry(dw, dd);
      geo.rotateX(-Math.PI / 2);
      const deckMesh = new THREE.Mesh(geo, cityFloorMat);
      deckMesh.position.set(dx, 0.015, dz);
      deckMesh.receiveShadow = true;
      this.scene.add(deckMesh);
    }

    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: sidewalkTex,
      roughness: 0.82,
      metalness: 0.06,
      envMapIntensity: 0.2,
    });
    const quadPads: [number, number, number, number][] = [
      [-43, -43, 70, 70],
      [36, -43, 56, 70],
      [-43, 43, 70, 70],
      [36, 43, 56, 70],
    ];
    for (const [qx, qz, qw, qd] of quadPads) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(qw, 0.11, qd), sidewalkMat);
      pad.position.set(qx, 0.025, qz);
      pad.receiveShadow = true;
      this.scene.add(pad);
    }

    const nsRoadTex = this.assetRegistry.track(roadTex.clone());
    nsRoadTex.repeat.set(1, 36);
    nsRoadTex.needsUpdate = true;
    const nsRoadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: nsRoadTex,
      roughness: 0.65,
      roughnessMap: asphaltRough,
      metalness: 0.14,
      envMapIntensity: 0.35,
    });
    this.wetRoadMats.push(nsRoadMat);

    // North-South Main Arterial Boulevard (-134..+940 & North Taj-Bypass -940..-215)
    const nsRoadMain = new THREE.Mesh(new THREE.PlaneGeometry(14, 1074), nsRoadMat);
    nsRoadMain.rotation.x = -Math.PI / 2;
    nsRoadMain.position.set(0, 0.04, 403);
    nsRoadMain.receiveShadow = true;
    this.scene.add(nsRoadMain);

    const nsRoadNorth = new THREE.Mesh(new THREE.PlaneGeometry(14, 725), nsRoadMat);
    nsRoadNorth.rotation.x = -Math.PI / 2;
    nsRoadNorth.position.set(0, 0.04, -577.5);
    nsRoadNorth.receiveShadow = true;
    this.scene.add(nsRoadNorth);

    // East-West Main Arterial Boulevard West (-940..68) + East (112..940)
    const ewRoadWest = new THREE.Mesh(new THREE.PlaneGeometry(14, 1008), nsRoadMat);
    ewRoadWest.rotation.x = -Math.PI / 2;
    ewRoadWest.rotation.z = Math.PI / 2;
    ewRoadWest.position.set(-436, 0.045, 0);
    ewRoadWest.receiveShadow = true;
    this.scene.add(ewRoadWest);

    const ewRoadEast = new THREE.Mesh(new THREE.PlaneGeometry(14, 828), nsRoadMat);
    ewRoadEast.rotation.x = -Math.PI / 2;
    ewRoadEast.rotation.z = Math.PI / 2;
    ewRoadEast.position.set(526, 0.045, 0);
    ewRoadEast.receiveShadow = true;
    this.scene.add(ewRoadEast);

    // Secondary Interconnected District Avenues (x = +-240, +-520 and z = +-240, +-520)
    for (const lane of [-520, -240, 240, 520]) {
      const nsSec = new THREE.Mesh(new THREE.PlaneGeometry(12, 1760), nsRoadMat);
      nsSec.rotation.x = -Math.PI / 2;
      nsSec.position.set(lane, 0.036, 0);
      nsSec.receiveShadow = true;
      this.scene.add(nsSec);

      const ewSecW = new THREE.Mesh(new THREE.PlaneGeometry(12, 990), nsRoadMat);
      ewSecW.rotation.x = -Math.PI / 2;
      ewSecW.rotation.z = Math.PI / 2;
      ewSecW.position.set(-427, 0.038, lane);
      ewSecW.receiveShadow = true;
      this.scene.add(ewSecW);

      if (lane !== 520) {
        const ewSecE = new THREE.Mesh(new THREE.PlaneGeometry(12, 810), nsRoadMat);
        ewSecE.rotation.x = -Math.PI / 2;
        ewSecE.rotation.z = Math.PI / 2;
        ewSecE.position.set(517, 0.038, lane);
        ewSecE.receiveShadow = true;
        this.scene.add(ewSecE);
      }
    }

    const stripeMat = new THREE.MeshBasicMaterial({ color: 0x8b95a5 });
    const stripeGeo = new THREE.PlaneGeometry(0.9, 2.4);
    stripeGeo.rotateX(-Math.PI / 2);
    for (let s = -4; s <= 4; s += 2) {
      const nBar = new THREE.Mesh(stripeGeo, stripeMat);
      nBar.position.set(s, 0.062, -18.5);
      const sBar = new THREE.Mesh(stripeGeo, stripeMat);
      sBar.position.set(s, 0.062, 18.5);
      this.scene.add(nBar, sBar);
    }

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x0d121d,
      roughness: 0.68,
      roughnessMap: asphaltRough,
      metalness: 0.14,
      envMapIntensity: 0.3,
    });
    this.wetRoadMats.push(ringMat);
    const plazaPad = new THREE.Mesh(new THREE.CircleGeometry(17, 36), ringMat);
    plazaPad.rotation.x = -Math.PI / 2;
    plazaPad.position.y = 0.05;
    plazaPad.receiveShadow = true;
    this.scene.add(plazaPad);

    const plazaRingLine = new THREE.Mesh(
      new THREE.RingGeometry(16.6, 17.1, 48),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide }),
    );
    plazaRingLine.rotation.x = -Math.PI / 2;
    plazaRingLine.position.y = 0.06;
    this.scene.add(plazaRingLine);

    // Inner City Ring Road (r = 61)
    const innerRing = new THREE.Mesh(new THREE.RingGeometry(57, 65, 56), ringMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.05;
    innerRing.receiveShadow = true;
    this.scene.add(innerRing);

    // Concentric Ring Highways: 122m Inner Surya, 420m Mid Orbital, 780m Grand Trunk Perimeter
    const ringConfigs: [number, number, number][] = [
      [OUTER_HIGHWAY_RADIUS, 7, 0xf59e0b],
      [MID_HIGHWAY_RADIUS, 9, 0x22d3ee],
      [PERIMETER_HIGHWAY_RADIUS, 10, 0xf59e0b],
    ];
    for (const [rad, halfW, lineHex] of ringConfigs) {
      const segs = rad > 300 ? 128 : 72;
      const roadRing = new THREE.Mesh(
        new THREE.RingGeometry(rad - halfW, rad + halfW, segs),
        ringMat,
      );
      roadRing.rotation.x = -Math.PI / 2;
      roadRing.position.y = 0.045;
      roadRing.receiveShadow = true;
      this.scene.add(roadRing);

      const lineRing = new THREE.Mesh(
        new THREE.RingGeometry(rad - 0.28, rad + 0.28, segs),
        new THREE.MeshBasicMaterial({ color: lineHex, side: THREE.DoubleSide }),
      );
      lineRing.rotation.x = -Math.PI / 2;
      lineRing.position.y = 0.065;
      this.scene.add(lineRing);
    }

    const gantries: [number, number, number, string, number][] = [
      [0, -OUTER_HIGHWAY_RADIUS, 0, 'TAJ SANCTUARY', 0xf59e0b],
      [0, OUTER_HIGHWAY_RADIUS, 0, 'SURYA DOCKS', 0x22d3ee],
      [-OUTER_HIGHWAY_RADIUS, 0, Math.PI / 2, 'INDIRA SUBURBS', 0x10b981],
      [OUTER_HIGHWAY_RADIUS, 0, Math.PI / 2, 'SANGAM BEACH', 0x38bdf8],
      [0, -MID_HIGHWAY_RADIUS - 30, 0, 'MAYA ENTERTAINMENT', 0xec4899],
      [340, -240, Math.PI / 2, 'VAYU AIRPORT', 0x38bdf8],
      [-340, -240, Math.PI / 2, 'CENTRAL PARK', 0x10b981],
      [240, 405, Math.PI / 2, 'SANGAM HARBOUR', 0xf59e0b],
    ];
    for (const [gx, gz, rot, label, accent] of gantries) {
      const gantry = createHighwayGantryProp(label, maxAniso, accent);
      gantry.position.set(gx, 0.04, gz);
      gantry.rotation.y = rot;
      this.scene.add(gantry);
    }

    // Elevated City Flyovers
    for (const flyover of CITY_FLYOVERS) {
      this.scene.add(createFlyoverOverpass(flyover));
    }

    const chakra = createChakraMonument();
    this.chakraRing = chakra.ring;
    this.scene.add(chakra.group);

    const taj = createTajMahalMonument(marbleTex, this.waterTex, false);
    taj.group.position.set(0, 0, -176);
    this.tajHalo = taj.halo;
    this.scene.add(taj.group);

    const ganga = createGangaRiverAndGhats(this.waterTex, false);
    this.gangaDiyas = ganga.floatingDiyas;
    this.scene.add(ganga.group);

    this.scene.add(createSangamBeachStage());
    this.scene.add(createVayuAirportStage());
    this.scene.add(createSangamHarbourStage());
    this.scene.add(createCentralParkStage());

    const dal = createDalLakeOasis(this.waterTex, false);
    dal.group.position.set(-40, 0.08, 44);
    this.dalBoats = dal.boats;
    this.scene.add(dal.group);

    this.waterSystem = new WaterSystem(
      this.scene,
      this.settings.waterQuality ?? 'high',
      this.isSoftwareGl,
    );

    this.scene.add(createToranaAndChaiProps());

    // Overhead Lotus Spaceport Gate Arch
    const archGroup = new THREE.Group();
    archGroup.position.set(0, 15.5, -64);
    const archBeam = new THREE.Mesh(
      new THREE.BoxGeometry(22, 1.8, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.8 }),
    );
    archGroup.add(archBeam);
    const archGlow = new THREE.Mesh(
      new THREE.BoxGeometry(19, 0.45, 3.4),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.5,
      }),
    );
    archGlow.position.y = -0.9;
    archGroup.add(archGlow);
    const lotusCrest = new THREE.Mesh(
      new THREE.TorusGeometry(2.4, 0.2, 10, 24),
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.6,
      }),
    );
    lotusCrest.position.y = 2.6;
    archGroup.add(lotusCrest);
    this.scene.add(archGroup);

    const facadeSaffron = this.assetRegistry.track(
      createFacadeTexture('#1a1f2e', '#f59e0b', maxAniso),
    );
    const facadeCyan = this.assetRegistry.track(
      createFacadeTexture('#141c2b', '#22d3ee', maxAniso),
    );

    // Core inner buildings always stay active
    for (let i = 0; i < CORE_BUILDINGS.length; i++) {
      const b = CORE_BUILDINGS[i];
      const tex = i % 2 === 0 ? facadeSaffron : facadeCyan;
      const bGroup = createBuildingGroup(b, maxAniso, tex);
      this.scene.add(bGroup);
      if (bGroup.children[0]) {
        this.raycastCoreObstacles.push(bGroup.children[0]);
      }
    }

    for (let i = 0; i < ENTERABLE_VENUES.length; i++) {
      const v = ENTERABLE_VENUES[i];
      const tex = i % 2 === 0 ? facadeSaffron : facadeCyan;
      const instance = createEnterableVenueGroup(v, maxAniso, tex, this.shadowTex);
      this.scene.add(instance.group);
      this.raycastCoreObstacles.push(...instance.wallMeshes);
      this.venues.push({
        instance,
        openRatio: 0,
        targetOpen: 0,
      });
    }

    // Covered Underground Tunnels, Sub-Parking Bays, Hiding Alcoves & Kala Pani Prison Gate
    for (const ug of UNDERGROUND_ZONES) {
      const ugMesh = createUndergroundTunnelProp(ug);
      this.scene.add(ugMesh);
      this.raycastCoreObstacles.push(ugMesh);
    }
    for (const spot of HIDING_SPOTS) {
      this.scene.add(createHidingCoverProp(spot));
    }
    this.prisonGateProp = createPrisonGateProp();
    this.prisonGateProp.group.position.set(PRISON_COMPOUND.gateX, 0, PRISON_COMPOUND.gateZ);
    this.scene.add(this.prisonGateProp.group);

    this.buildPhase7Interactables();

    // Stream outer 2 km x 2 km district buildings by 160m spatial chunks + 1-draw-call skyline LOD
    this.worldStreamer = new WorldStreamer(
      this.scene,
      OUTER_BUILDINGS,
      maxAniso,
      facadeSaffron,
      facadeCyan,
    );
    this.worldStreamer.update(0, 14, 64);
    this.syncRaycastObstacles();

    // Living Streetlamps & Cycling Traffic Lights (Inner avenues + Outer Boulevards)
    const lampSpots: [number, number, number][] = [
      [-8.2, -18, 0],
      [8.2, -18, Math.PI],
      [-8.2, 18, 0],
      [8.2, 18, Math.PI],
      [-18, -8.2, -Math.PI / 2],
      [18, 8.2, Math.PI / 2],
      [-8.2, -88, 0],
      [8.2, -88, Math.PI],
      [-8.2, 92, 0],
      [8.2, 92, Math.PI],
      [-136, -8.2, -Math.PI / 2],
      [126, -8.2, -Math.PI / 2],
      [-8.2, -260, 0],
      [8.2, -260, Math.PI],
      [-8.2, -520, 0],
      [8.2, 260, Math.PI],
      [-260, -8.2, -Math.PI / 2],
      [260, 8.2, Math.PI / 2],
      [-520, -8.2, -Math.PI / 2],
      [520, 8.2, Math.PI / 2],
    ];
    for (const [lx, lz, rot] of lampSpots) {
      const lamp = createStreetLampProp();
      lamp.group.position.set(lx, 0.04, lz);
      lamp.group.rotation.y = rot;
      this.streetLampMats.push(lamp.lampMat);
      this.scene.add(lamp.group);
    }

    const tlSpots: [number, number, number, 'ns' | 'ew'][] = [
      [-7.8, -16.8, 0, 'ns'],
      [7.8, 16.8, Math.PI, 'ns'],
      [-16.8, 7.8, Math.PI / 2, 'ew'],
      [16.8, -7.8, -Math.PI / 2, 'ew'],
    ];
    for (const [tx, tz, rot, axis] of tlSpots) {
      const tl = createTrafficLightProp();
      tl.group.position.set(tx, 0.04, tz);
      tl.group.rotation.y = rot;
      this.trafficLights.push({
        redMat: tl.redMat,
        amberMat: tl.amberMat,
        greenMat: tl.greenMat,
        axis,
      });
      this.scene.add(tl.group);
    }

    // Story NPCs & Syndicate Courier Vault
    this.kiranRig = createStoryNpcModel('kiran', this.shadowTex);
    this.kiranRig.root.position.set(STORY_NPCS.kiran.x, 0, STORY_NPCS.kiran.z);
    this.kiranRig.root.rotation.y = STORY_NPCS.kiran.yaw;
    this.scene.add(this.kiranRig.root);

    this.vikramRig = createStoryNpcModel('vikram', this.shadowTex);
    this.vikramRig.root.position.set(STORY_NPCS.vikram.x, 0, STORY_NPCS.vikram.z);
    this.vikramRig.root.rotation.y = STORY_NPCS.vikram.yaw;
    this.vikramRig.root.visible = false;
    this.scene.add(this.vikramRig.root);

    this.vaultProp = createSyndicateVaultProp();
    this.vaultProp.position.set(VAULT_LOCATION.x, 0, VAULT_LOCATION.z);
    this.scene.add(this.vaultProp);

    this.buildInstancedFoliageAndLights();

    // Rain InstancedMesh
    const rainGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.35, 4);
    const rainMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, RAIN_COUNT);
    this.rainMesh.frustumCulled = false;
    this.rainMesh.visible = false;
    this.rainMesh.renderOrder = 4;
    for (let i = 0; i < RAIN_COUNT; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 65;
      this.rainPositions[i * 3 + 1] = Math.random() * 28;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 65;
    }
    this.scene.add(this.rainMesh);

    this.playerRig = createPlayerModel(this.shadowTex);
    this.scene.add(this.playerRig.root);

    // Mission Beacon Holographic Pillar
    this.beaconGroup = new THREE.Group();
    const beaconRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.2, 28),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      }),
    );
    beaconRing.rotation.x = -Math.PI / 2;
    beaconRing.position.y = 0.09;
    this.beaconGroup.add(beaconRing);

    this.beaconBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.9, 36, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.beaconBeam.position.y = 18;
    this.beaconGroup.add(this.beaconBeam);

    // Floating 3D directional arrow above target (highlights airborne & rooftop targets)
    this.beaconAirArrow = new THREE.Group();
    this.beaconArrowMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.95,
    });
    const arrowCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 1.45, 6),
      this.beaconArrowMat,
    );
    arrowCone.rotation.x = Math.PI; // points down toward the target
    arrowCone.position.y = 0;
    const arrowStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 1.15, 6),
      this.beaconArrowMat,
    );
    arrowStem.position.y = 1.1;
    this.beaconAirArrow.add(arrowCone, arrowStem);
    this.beaconAirArrow.position.y = 3.2;
    this.beaconGroup.add(this.beaconAirArrow);

    this.beaconGroup.visible = false;
    this.scene.add(this.beaconGroup);
  }

  private syncRaycastObstacles(): void {
    this.raycastObstacles.length = 0;
    for (let i = 0; i < this.raycastCoreObstacles.length; i++) {
      this.raycastObstacles.push(this.raycastCoreObstacles[i]);
    }
    const streamed = this.worldStreamer?.getActiveObstacleMeshes();
    if (streamed) {
      for (let i = 0; i < streamed.length; i++) {
        this.raycastObstacles.push(streamed[i]);
      }
    }
  }

  private buildInstancedFoliageAndLights(): void {
    const treePositions: [number, number][] = [
      [-12, -16], [12, -16], [-12, 16], [12, 16],
      [-12, -40], [12, -40], [-12, 40], [12, 40],
      [-40, -12], [40, -12], [-40, 12], [40, 12],
      // Downtown & Suburban Avenue Trees
      [-12, -88], [12, -88], [-12, -106], [12, -106],
      [-134, -22], [-134, -44], [-134, 22], [-134, 44],
      [-158, -36], [-158, 36], [-104, -106],
      // Surya Central Park Botanical Trees
      [-500, -500], [-470, -490], [-380, -495], [-340, -480],
      [-510, -410], [-495, -350], [-360, -330], [-340, -445],
      [-480, -320], [-390, -315], [-545, -455], [-540, -360],
      // Outer Suburb & North Boulevard Foliage
      [-16, -260], [16, -260], [-16, -380], [16, -380],
      [-260, -16], [-380, -16], [-560, -16], [-640, -16],
    ];
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      if (Math.abs(Math.cos(ang)) > 0.94 || Math.abs(Math.sin(ang)) > 0.94) continue;
      const px = Math.cos(ang) * 74;
      const pz = Math.sin(ang) * 74;
      if (px > 62) continue;
      treePositions.push([px, pz]);
    }

    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.44, 3.6, 10);
    trunkGeo.translate(0, 1.8, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.92 });
    const canopyGeo = new THREE.IcosahedronGeometry(1.48, 1);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.18,
    });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length * 4);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    const lobeOffsets: [number, number, number, number][] = [
      [0, 4.5, 0, 1.08],
      [-0.95, 3.85, 0.55, 0.82],
      [0.95, 3.9, -0.45, 0.8],
      [0.15, 3.7, -0.95, 0.76],
    ];

    for (let i = 0; i < treePositions.length; i++) {
      const [tx, tz] = treePositions[i];
      const ty = groundHeightAt(tx, tz);
      const s = 0.88 + ((i * 37) % 28) / 100;
      const yaw = (i * 1.7) % (Math.PI * 2);
      dummy.position.set(tx, ty, tz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(s, s * (0.95 + (i % 3) * 0.08), s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      for (let l = 0; l < 4; l++) {
        const [ox, oy, oz, ls] = lobeOffsets[l];
        const rx = ox * Math.cos(yaw) - oz * Math.sin(yaw);
        const rz = ox * Math.sin(yaw) + oz * Math.cos(yaw);
        dummy.position.set(tx + rx * s, ty + oy * s, tz + rz * s);
        dummy.rotation.set(l * 0.4, yaw + l * 0.9, l * 0.25);
        dummy.scale.set(s * ls * 1.08, s * ls * 0.78, s * ls * 1.08);
        dummy.updateMatrix();
        const cIdx = i * 4 + l;
        canopies.setMatrixAt(cIdx, dummy.matrix);
        tint.setHSL(0.32 + ((i + l) % 5) * 0.015, 0.54, 0.12 + ((i + l) % 4) * 0.025);
        canopies.setColorAt(cIdx, tint);
      }
    }
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    this.scene.add(trunks, canopies);

    // Coastal & Heritage Palms (Dal Lake, Ganga Ghats, Sangam Beach Waterfront)
    const palmCoords: [number, number][] = [
      [-26, 36], [-26, 52], [-53, 36], [-53, 52],
      [62, -32], [62, -10], [62, 10], [62, 32],
      [-12, -70], [12, -70],
      [140, -54], [140, -24], [140, 18], [140, 52], [140, 86],
      [148, -40], [148, 34], [148, 68],
    ];
    const palmTrunkGeo = new THREE.CylinderGeometry(0.14, 0.26, 5.2, 8);
    palmTrunkGeo.translate(0, 2.6, 0);
    const palmFrondGeo = new THREE.ConeGeometry(0.42, 2.45, 5);
    palmFrondGeo.scale(1.2, 1, 0.28);
    palmFrondGeo.rotateX(Math.PI * 0.38);
    palmFrondGeo.translate(0, 0, 1.05);
    const palmFrondMat = new THREE.MeshStandardMaterial({ color: 0x1e5c34, roughness: 0.75 });
    const palmTrunks = new THREE.InstancedMesh(palmTrunkGeo, trunkMat, palmCoords.length);
    const palmCrowns = new THREE.InstancedMesh(palmFrondGeo, palmFrondMat, palmCoords.length * 6);
    for (let i = 0; i < palmCoords.length; i++) {
      const [px, pz] = palmCoords[i];
      const ps = 0.9 + (i % 3) * 0.14;
      dummy.position.set(px, 0, pz);
      dummy.rotation.set(0.04, i * 1.3, -0.04);
      dummy.scale.setScalar(ps);
      dummy.updateMatrix();
      palmTrunks.setMatrixAt(i, dummy.matrix);

      for (let f = 0; f < 6; f++) {
        dummy.position.set(px, 5.15 * ps, pz);
        dummy.rotation.set(0.18, i * 1.3 + (f / 6) * Math.PI * 2, 0);
        dummy.scale.setScalar(ps);
        dummy.updateMatrix();
        palmCrowns.setMatrixAt(i * 6 + f, dummy.matrix);
      }
    }
    palmTrunks.instanceMatrix.needsUpdate = true;
    palmCrowns.instanceMatrix.needsUpdate = true;
    this.scene.add(palmTrunks, palmCrowns);

    // Instanced Beach Umbrellas along Sangam Waterfront Sand (x = 144)
    const umbCoords: [number, number][] = [
      [144, -34], [144, -14], [144, 14], [144, 36], [144, 60], [144, 82],
    ];
    const umbPoleGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6);
    umbPoleGeo.translate(0, 1.2, 0);
    const umbCapGeo = new THREE.ConeGeometry(1.55, 0.65, 8);
    const umbPoleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });
    const umbCapMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
    const umbPoles = new THREE.InstancedMesh(umbPoleGeo, umbPoleMat, umbCoords.length);
    const umbCaps = new THREE.InstancedMesh(umbCapGeo, umbCapMat, umbCoords.length);
    for (let i = 0; i < umbCoords.length; i++) {
      const [ux, uz] = umbCoords[i];
      dummy.position.set(ux, 0.03, uz);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      umbPoles.setMatrixAt(i, dummy.matrix);
      dummy.position.set(ux, 2.4, uz);
      dummy.updateMatrix();
      umbCaps.setMatrixAt(i, dummy.matrix);
      tint.setHex(i % 3 === 0 ? 0xf43f5e : i % 3 === 1 ? 0x0ea5e9 : 0xf59e0b);
      umbCaps.setColorAt(i, tint);
    }
    umbPoles.instanceMatrix.needsUpdate = true;
    umbCaps.instanceMatrix.needsUpdate = true;
    if (umbCaps.instanceColor) umbCaps.instanceColor.needsUpdate = true;
    this.scene.add(umbPoles, umbCaps);

    // Instanced Cargo Shipping Containers in Vishwakarma Industrial Dockyard
    const containerCoords: [number, number, number, number][] = [
      [-34, 146, 0, 0], [-34, 152, 0, 0], [-34, 149, 2.6, 0],
      [-64, 152, 0, Math.PI / 2], [-72, 152, 0, Math.PI / 2],
      [-28, 92, 0, 0], [-28, 97, 0, 0],
      [-66, 92, 0, 0.2],
    ];
    const contGeo = new THREE.BoxGeometry(2.5, 2.6, 5.8);
    const contMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.38 });
    const containers = new THREE.InstancedMesh(contGeo, contMat, containerCoords.length);
    for (let i = 0; i < containerCoords.length; i++) {
      const [cx, cz, cy, rot] = containerCoords[i];
      dummy.position.set(cx, 1.3 + cy, cz);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      containers.setMatrixAt(i, dummy.matrix);
      tint.setHex(i % 3 === 0 ? 0xb45309 : i % 3 === 1 ? 0x0e7490 : 0x334155);
      containers.setColorAt(i, tint);
    }
    containers.instanceMatrix.needsUpdate = true;
    if (containers.instanceColor) containers.instanceColor.needsUpdate = true;
    this.scene.add(containers);

    // Outer Mountain Foothill Boulders beyond PLAYABLE_RADIUS (r > 1005)
    const rockCoords: [number, number][] = [];
    for (let i = 0; i < 56; i++) {
      const ang = (i / 56) * Math.PI * 2;
      const rad = PLAYABLE_RADIUS + 18 + (i % 5) * 26;
      const rx = Math.cos(ang) * rad;
      const rz = Math.sin(ang) * rad;
      if (rx > 68 && rx < 114) continue;
      rockCoords.push([rx, rz]);
    }
    const rockGeo = new THREE.DodecahedronGeometry(6.8, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.08,
    });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCoords.length);
    for (let i = 0; i < rockCoords.length; i++) {
      const [rx, rz] = rockCoords[i];
      const ry = groundHeightAt(rx, rz);
      dummy.position.set(rx, ry - 0.8, rz);
      dummy.rotation.set(i * 0.4, i * 1.1, 0);
      dummy.scale.set(1.5 + (i % 3) * 0.55, 1.1 + (i % 4) * 0.45, 1.4);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
      tint.setHSL(0.72, 0.14, 0.14 + (i % 3) * 0.03);
      rocks.setColorAt(i, tint);
    }
    rocks.instanceMatrix.needsUpdate = true;
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
    this.scene.add(rocks);
  }

  private buildPools(): void {
    const pGeo = new THREE.OctahedronGeometry(0.18, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_POOL_SIZE);
    this.particleMesh.frustumCulled = false;
    this.scene.add(this.particleMesh);

    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 1,
        color: new THREE.Color(0xfbbf24),
      });
      this.particleMesh.setMatrixAt(i, zeroMat);
      this.particleMesh.setColorAt(i, this.particles[i].color);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;

    const projGeo = new THREE.SphereGeometry(0.22, 8, 8);
    for (let i = 0; i < PROJECTILE_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      const mesh = new THREE.Mesh(projGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        active: false,
        fromPlayer: true,
        mesh,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        damage: 25,
      });
    }
  }

  private getActiveColliders(): ColliderBox[] {
    if (this.dynamicColliders.length === 0) return STATIC_COLLIDERS;
    return STATIC_COLLIDERS.concat(this.dynamicColliders);
  }

  private rebuildDynamicColliders(): void {
    this.dynamicColliders = [];
    for (const d of this.destructibles) {
      if (!d.knocked && d.collider) {
        this.dynamicColliders.push(d.collider);
      }
    }
    for (const rb of this.roadblockProps) {
      this.dynamicColliders.push({
        id: `rb_${rb.x}_${rb.z}`,
        x: rb.x,
        z: rb.z,
        halfW: 2.2,
        halfD: 0.45,
        height: 1.1,
      });
    }
  }

  private clearDynamicEntities(): void {
    for (const v of this.vehicles) this.scene.remove(v.rig.root);
    this.vehicles = [];
    for (const e of this.enemies) this.scene.remove(e.rig.root);
    this.enemies = [];
    for (const c of this.civilians) this.scene.remove(c.rig.root);
    this.civilians = [];
    for (const p of this.pickups) this.scene.remove(p.mesh);
    this.pickups = [];
    for (const d of this.destructibles) this.scene.remove(d.mesh);
    this.destructibles = [];
    for (const rb of this.roadblockProps) this.scene.remove(rb.group);
    this.roadblockProps = [];
    this.dynamicColliders = [];
    for (const proj of this.projectiles) {
      proj.active = false;
      proj.mesh.visible = false;
    }
    for (const pt of this.particles) pt.active = false;
  }

  private resetWorldEntities(): void {
    this.clearDynamicEntities();

    this.openDoorIds.clear();
    this.interactionState = createInitialInteractionState();
    this.currentOutfitIndex = 0;
    this.valetDeliveryCount = 0;
    for (const elev of this.elevatorRuntimes) {
      elev.currentY = elev.spec.groundY;
      elev.atTop = false;
      elev.cabinGroup.position.y = elev.spec.groundY;
    }
    for (const vr of this.venues) {
      vr.openRatio = 0;
      vr.targetOpen = 0;
      vr.instance.doorPivot.rotation.y = 0;
      if (vr.instance.showerSprayGroup) vr.instance.showerSprayGroup.visible = false;
      if (vr.instance.wardrobeLeftDoor) vr.instance.wardrobeLeftDoor.rotation.y = 0;
      if (vr.instance.wardrobeRightDoor) vr.instance.wardrobeRightDoor.rotation.y = 0;
      if (vr.instance.benchBarGroup) vr.instance.benchBarGroup.position.y = 1.18;
      if (vr.instance.cableBarGroup) vr.instance.cableBarGroup.position.y = 2.1;
      if (vr.instance.cableStackGroup) vr.instance.cableStackGroup.position.y = 0.65;
    }

    this.px = 0;
    this.py = 0;
    this.pz = 14;
    this.pvx = 0;
    this.pvz = 0;
    this.pvy = 0;
    this.pHeading = Math.PI;
    this.pGrounded = true;
    this.crouching = false;
    this.sprinting = false;
    this.climbing = false;
    this.climbTimer = 0;
    this.activeVehicle = null;
    this.activeVenue = null;
    this.unlockedWeapons = ['fists', 'pistol', 'rifle'];
    this.activeWeapon = 'pistol';
    this.punchTimer = 0;
    this.meleeCombo = { stage: 0, windowTimer: 0, activeTimer: 0 };
    this.rollTimer = 0;
    this.rollCooldown = 0;
    this.inWater = false;
    this.prevPlayerInWater = false;
    this.waterSplashTimer = 0;
    this.weaponRecoil = 0;
    this.aimPoseTimer = 0;
    this.aimBlend = 0;
    this.muzzleFlashTimer = 0;
    this.cameraMode = 'third_person';
    this.input?.clearHeldInputs();
    applyPlayerOutfit(this.playerRig, PLAYER_OUTFITS[0]);
    setPlayerRigWeapon(this.playerRig, this.activeWeapon);
    setRigInteractionProp(this.playerRig, 'none', this.activeWeapon);
    this.playerRig.muzzleFlash.visible = false;
    this.playerRig.root.visible = true;
    this.playerRig.headPivot.visible = true;
    this.playerRig.root.position.set(this.px, 0, this.pz);
    this.playerRig.root.rotation.y = this.pHeading;
    this.playerRig.pelvisGroup.rotation.set(0, 0, 0);
    this.playerRig.pelvisGroup.position.y = 0.91;

    this.camYaw = 0;
    this.camPitch = 0.25;
    this.camTarget.set(this.px, 1.7, this.pz);
    this.camCurrentPos.set(0, 4.1, 21.2);

    this.hp = 100;
    this.maxHp = 100;
    this.shield = 100;
    this.maxShield = 100;
    this.stamina = 100;
    this.maxStamina = 100;
    this.hunger = 85;
    this.strengthLevel = 1;
    this.speedBonus = 0;
    this.damageMultiplier = 1;
    this.credits = 500;
    this.score = 0;
    this.dronesDestroyed = 0;
    this.coresCollected = 0;
    this.outcome = 'none';
    this.defeatDelayTimer = 0;

    // Campaign & Cutscene reset
    this.missionIndex = 0;
    this.missionStepIndex = 0;
    this.missionStepProgress = 0;
    this.missionsCompleted = 0;
    this.missionFailReason = null;
    this.vaultAlarmDelay = 0;
    this.activeCutsceneId = null;
    this.cutsceneBeatIndex = 0;
    this.cutsceneBeatTimer = 0;
    this.kiranRig.root.visible = true;
    this.vikramRig.root.visible = false;

    // Progressive Police, Stealth, Arrest & Prison reset
    this.policeState = createInitialPoliceState();
    this.lastEnemyCombatAt = -999;
    this.prisonGateOpenRatio = 0;
    if (this.prisonGateProp) {
      this.prisonGateProp.gateLeaf.position.x = 0;
      this.prisonGateProp.beaconMat.color.setHex(0xf97316);
      this.prisonGateProp.beaconMat.emissive.setHex(0xea580c);
    }
    this.stealthStatus = {
      concealed: false,
      reason: null,
      detectionMult: 1,
      disguised: false,
      vehicleSwapped: false,
    };
    this.arrestStage = 'none';
    this.arrestProgress = 0;
    this.arrestHoldTimer = 0;
    this.surrendering = false;
    this.prisonState = {
      detained: false,
      facilityName: PRISON_COMPOUND.name,
      sentenceRemainingSec: 0,
      bailCost: 0,
      gateUnlocked: false,
      weaponsConfiscated: false,
    };
    this.confiscatedWeapons = [];

    // Hero parked vehicles in Chakra Plaza + outer Civic/Airport/Harbour/Park hubs
    this.spawnVehicle('v1', 'Surya Auto-Hover', 'rickshaw', 4.4, 8.2, Math.PI * 0.88);
    this.spawnVehicle('v2', 'Garuda GT-2099', 'interceptor', -4.8, 8.2, Math.PI * 1.12);
    this.spawnVehicle('v3', 'Indra Taxi Cruiser', 'sedan', -13.5, -4, Math.PI * 0.5);
    this.spawnVehicle('v4', 'Surya Police Interceptor', 'police_car', 14.5, -4, -Math.PI * 0.5);
    this.spawnVehicle('v5', 'Precinct Patrol-09', 'police_car', 34, -84, Math.PI);
    this.spawnVehicle('v6', 'Prana Rescue Cruiser', 'sedan', 30, 86, 0);
    this.spawnVehicle('v7', 'Sangam Beach Interceptor', 'interceptor', 124, 14, -Math.PI * 0.5);
    this.spawnVehicle('v8', 'Suburban Auto-Hover', 'rickshaw', -134, -36, 0);
    // Expanded 2 km outer sector vehicles
    this.spawnVehicle('v9', 'Vayu Runway Interceptor', 'interceptor', 340, -340, Math.PI * 0.5);
    this.spawnVehicle('v10', 'Harbour Dock Cruiser', 'sedan', 282, 405, Math.PI * 0.5);
    this.spawnVehicle('v11', 'Central Park Tourer', 'rickshaw', -430, -310, 0);
    this.spawnVehicle('v12', 'Maya Club GT', 'interceptor', 26, -540, Math.PI);
    this.spawnVehicle('v13', 'West Precinct Cruiser', 'police_car', -588, -72, Math.PI * 0.5);

    this.syncTrafficDensity();

    // Living City Pedestrians across Inner City, Downtown, Suburbs, Airport, Park & Harbour
    const pedSpots: [number, number][] = [
      [-12, 14], [12, 14], [-15, -15], [15, -15],
      [-22, -16], [22, -16], [-22, 16], [22, 16],
      [-35, -14], [35, -14], [-35, 14], [35, 14],
      [63, -15], [63, 15],
      [-14, -88], [14, -88], [-134, -18], [-134, 18],
      [-38, 112], [38, 102], [116, -24], [116, 28],
      // Outer District Pedestrians
      [-50, -540], [32, -540], [-420, -356], [-442, -356],
      [390, -296], [295, 398], [-322, 18],
    ];
    pedSpots.forEach(([cx, cz], idx) => {
      const rig = createCivilianModel(idx, this.shadowTex);
      rig.root.position.set(cx, 0, cz);
      this.scene.add(rig.root);
      this.civilians.push({
        id: `civ_${idx}`,
        rig,
        x: cx,
        z: cz,
        vx: 0,
        vz: 0,
        heading: (idx * 1.2) % (Math.PI * 2),
        walkDist: idx * 0.8,
        waypointX: cx + (idx % 2 === 0 ? 10 : -10),
        waypointZ: cz + (idx % 3 === 0 ? 8 : -8),
        pauseTimer: 0,
        fleeTimer: 0,
        witnessTimer: 0,
        witnessReported: false,
        hp: 40,
        koTimer: 0,
        koSeed: (idx % 2 === 0 ? 1 : -1) * (0.4 + (idx % 3) * 0.15),
      });
    });

    // Destructible Crates, Traffic Cones & Road Barriers (plus climb/vault targets!)
    const propPlacements: ['crate' | 'cone' | 'barrier', number, number][] = [
      ['crate', -10.5, 4.5],
      ['crate', -10.5, 6.2],
      ['barrier', 11.5, 12],
      ['cone', -8.8, -11.5],
      ['cone', 8.8, -11.5],
      ['cone', -8.8, 11.5],
      ['cone', 8.8, 11.5],
      ['crate', -32, -29],
      ['crate', -36, -34],
      ['barrier', -18, -32],
      ['crate', 32, -29],
      ['barrier', 28, -32],
      ['cone', -28, 16],
      ['cone', 28, 16],
      ['crate', 17.5, 22],
      ['barrier', -17.5, 22],
    ];
    propPlacements.forEach(([kind, dx, dz], idx) => {
      const mesh = createDestructibleProp(kind);
      const y = groundHeightAt(dx, dz);
      mesh.position.set(dx, y, dz);
      this.scene.add(mesh);
      const collider: ColliderBox | undefined =
        kind === 'cone'
          ? undefined
          : {
              id: `prop_col_${idx}`,
              x: dx,
              z: dz,
              halfW: kind === 'barrier' ? 0.9 : 0.55,
              halfD: kind === 'barrier' ? 0.35 : 0.55,
              height: 1.05,
              destructibleId: `prop_${idx}`,
            };
      this.destructibles.push({
        id: `prop_${idx}`,
        kind,
        mesh,
        x: dx,
        y,
        z: dz,
        vx: 0,
        vy: 0,
        vz: 0,
        rotX: 0,
        rotZ: 0,
        knocked: false,
        respawnTimer: 0,
        collider,
      });
    });
    this.rebuildDynamicColliders();

    // Ground Data Core Pickups & Exploration Rewards across Inner Plaza + Outer 2km Districts
    const coreLocations: [number, number][] = [
      [0, -14],
      [-22, -12],
      [22, -12],
      [-22, 20],
      [22, 20],
      [0, -44],
      [0, -96],
      [116, 0],
      [-136, 0],
      [-48, 112],
      // Exploration Cores in Outer Landmarks
      [560, -395], // Vayu Runway Center
      [550, 405],  // Sangam Harbour Pier North
      [-430, -468], // Central Park Botanical Pavilion
      [46, -540],  // Maya Nightclub Plaza
      [-600, 460], // Kala Pani Outer Watch
    ];
    coreLocations.forEach(([cx, cz], idx) => {
      const mesh = createCorePickup();
      mesh.position.set(cx, 0, cz);
      this.scene.add(mesh);
      this.pickups.push({
        id: `core_${idx}`,
        mesh,
        x: cx,
        y: 0,
        z: cz,
        collected: false,
        respawnTimer: 0,
      });
    });

    // 10 Surya Exploration Relics across major 2km x 2km landmarks
    EXPLORATION_RELICS.forEach((relic) => {
      const alreadyFound = this.collectedRelicIds.has(relic.id);
      const mesh = createExplorationRelicPickup();
      mesh.position.set(relic.x, 0, relic.z);
      mesh.visible = !alreadyFound;
      this.scene.add(mesh);
      this.pickups.push({
        id: relic.id,
        mesh,
        x: relic.x,
        y: 0,
        z: relic.z,
        collected: alreadyFound,
        respawnTimer: 999999,
        isRelic: true,
        relicId: relic.id,
        relicName: relic.name,
      });
    });

    // Initial patrolling syndicate thugs in inner + outer sectors
    this.spawnEnemy('swarmer', -34, -38);
    this.spawnEnemy('sniper', 36, -38);
    this.spawnEnemy('enforcer', 36, 36);
    this.spawnEnemy('enforcer', 410, 412);
    this.spawnEnemy('sniper', -588, 366);

    this.updateBeaconVisual();
  }

  private syncTrafficDensity(): void {
    const desired =
      this.settings.trafficDensity === 'low'
        ? 4
        : this.settings.trafficDensity === 'high'
          ? 16
          : 10;
    const current = this.vehicles.filter((v) => v.trafficRadius !== undefined && !v.occupiedByPlayer);
    for (let i = current.length - 1; i >= desired; i--) {
      const idx = this.vehicles.indexOf(current[i]);
      if (idx !== -1) {
        this.scene.remove(current[i].rig.root);
        this.vehicles.splice(idx, 1);
      }
    }
    const defs: [string, string, VehicleKind, number, number, number][] = [
      ['t1', 'Auto-Vayu Transit', 'rickshaw', 0, 1, 61],
      ['t5', 'Expressway GT', 'interceptor', 0.4, 1, OUTER_HIGHWAY_RADIUS],
      ['t9', 'Orbital Metro Cruiser', 'sedan', 0.25, 1, MID_HIGHWAY_RADIUS],
      ['t2', 'Indra Sky-Cruiser', 'sedan', Math.PI, 1, 61],
      ['t10', 'Grand Trunk Interceptor', 'interceptor', 1.1, -1, PERIMETER_HIGHWAY_RADIUS],
      ['t6', 'Ganga Express Sedan', 'sedan', Math.PI * 1.25, -1, OUTER_HIGHWAY_RADIUS],
      ['t11', 'Airport Express GT', 'interceptor', -0.7, -1, MID_HIGHWAY_RADIUS],
      ['t3', 'Garuda Courier', 'interceptor', Math.PI * 0.5, -1, 61],
      ['t12', 'Perimeter Freight Auto', 'rickshaw', 2.4, 1, PERIMETER_HIGHWAY_RADIUS],
      ['t7', 'Suburb Metro Auto', 'rickshaw', Math.PI * 0.75, 1, OUTER_HIGHWAY_RADIUS],
      ['t13', 'Parkside Cruiser', 'sedan', 3.7, 1, MID_HIGHWAY_RADIUS],
      ['t4', 'Surya Metro Auto', 'rickshaw', Math.PI * 1.5, -1, 61],
      ['t14', 'Harbour Bypass GT', 'interceptor', 4.3, -1, PERIMETER_HIGHWAY_RADIUS],
      ['t8', 'Patrol Expressway', 'interceptor', Math.PI * 1.75, -1, OUTER_HIGHWAY_RADIUS],
      ['t15', 'Maya Nightlife Taxi', 'sedan', 5.0, -1, MID_HIGHWAY_RADIUS],
      ['t16', 'Outer Ring Courier', 'sedan', 5.7, 1, PERIMETER_HIGHWAY_RADIUS],
    ];
    for (let i = current.length; i < desired; i++) {
      const [id, name, kind, ang, dir, rad] = defs[i % defs.length];
      const v = this.spawnVehicle(
        id,
        name,
        kind,
        Math.cos(ang) * rad,
        Math.sin(ang) * rad,
        ang,
        ang,
        rad,
        dir,
      );
      if (i % 3 === 2) {
        v.airCruiseAlt = 19;
        v.airTargetAlt = 19;
        v.airPhaseTimer = 10;
      }
    }
  }

  private spawnVehicle(
    id: string,
    name: string,
    kind: VehicleKind,
    x: number,
    z: number,
    heading: number,
    trafficAngle?: number,
    trafficRadius?: number,
    trafficDir?: number,
    isPolice = false,
    isPoliceAir = false,
  ): VehicleEntity {
    const rig = createVehicleModel(kind, this.shadowTex);
    const phys = createVehiclePhysicsState(kind, x, z, heading);
    if (isPoliceAir) {
      phys.y = 20;
      phys.flightMode = 'flying';
    }
    rig.root.position.set(x, phys.y, z);
    rig.root.rotation.y = heading;
    const isTraffic = trafficRadius !== undefined;
    rig.driverGroup.visible = isTraffic || isPolice;
    this.scene.add(rig.root);
    const entity: VehicleEntity = {
      id,
      name,
      kind,
      rig,
      phys,
      occupiedByPlayer: false,
      isPolice,
      isPoliceAir,
      deployedOfficers: false,
      trafficAngle,
      trafficRadius,
      trafficDir,
      airCruiseAlt: 0,
      airTargetAlt: 0,
      airPhaseTimer: 6 + Math.random() * 6,
      weaponCooldown: 0,
      searchAngle: Math.random() * Math.PI * 2,
      smokeTimer: 0,
    };
    this.vehicles.push(entity);
    return entity;
  }

  private spawnEnemy(
    kind: EnemyKind,
    x: number,
    z: number,
    y?: number,
    isMissionTarget = false,
  ): EnemyEntity {
    const rig = createNpcEnemyModel(kind, this.shadowTex);
    let gunshipMesh: THREE.Group | undefined;
    const sy = y ?? (kind === 'syndicate_gunship' ? 14 : groundHeightAt(x, z));

    if (kind === 'syndicate_gunship') {
      rig.pelvisGroup.visible = false;
      gunshipMesh = createSyndicateGunshipModel();
      rig.root.add(gunshipMesh);
    }

    rig.root.position.set(x, sy, z);
    this.scene.add(rig.root);
    const maxHp =
      kind === 'syndicate_gunship'
        ? 140
        : kind === 'enforcer'
          ? 110
          : kind === 'police'
            ? 72
            : kind === 'sniper'
              ? 55
              : 45;
    const entity: EnemyEntity = {
      id: `npc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind,
      rig,
      gunshipMesh,
      x,
      y: sy,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      heading: 0,
      hp: maxHp,
      maxHp,
      state: 'patrol',
      stateTimer: 0.9 + Math.random() * 0.6,
      hitFlashTimer: 0,
      strafeSign: Math.random() > 0.5 ? 1 : -1,
      homeX: x,
      homeZ: z,
      walkDist: Math.random() * 6,
      aimBlend: 0,
      punchTimer: 0,
      punchSide: 1,
      searchAngle: Math.random() * Math.PI * 2,
      isMissionTarget,
    };
    this.enemies.push(entity);
    return entity;
  }

  public startGame(opts?: { skipCutscene?: boolean }): void {
    if (this.phase === 'gameover') {
      this.resetWorldEntities();
    }
    this.input.clearHeldInputs();
    this.audio.startAmbientTanpura();
    this.audio.updateRainAmbience(this.settings.weather === 'rain');

    if (opts?.skipCutscene) {
      this.activeCutsceneId = null;
      this.setPhase('playing');
      this.showToast('MISSION 01 · Meet Kiran Rao behind Spice Bazaar');
      this.emitHud();
    } else {
      this.startCutscene('intro_backstory');
    }
  }

  public startMissionByIndex(idx: number, opts?: { skipCutscene?: boolean }): void {
    const safeIdx = Math.max(0, Math.min(CAMPAIGN_MISSIONS.length - 1, idx));
    const stagingSpots: Record<number, [number, number, number]> = {
      3: [265, 405, -Math.PI * 0.5], // Harbour staging
      4: [-520, 340, 0.7], // Kala Pani staging
      5: [18, -510, 0], // Maya Club staging
      6: [310, -350, -Math.PI * 0.5], // Vayu Airport staging
    };

    if (this.phase === 'title' || this.phase === 'gameover') {
      this.resetWorldEntities();
    }
    this.input.clearHeldInputs();
    this.audio.startAmbientTanpura();
    this.audio.updateRainAmbience(this.settings.weather === 'rain');

    this.missionIndex = safeIdx;
    this.missionStepIndex = 0;
    this.missionStepProgress = 0;
    this.missionFailReason = null;

    const stage = stagingSpots[safeIdx];
    if (stage) {
      if (this.activeVehicle) this.toggleVehicleBoarding();
      this.px = stage[0];
      this.pz = stage[1];
      this.py = groundHeightAt(this.px, this.pz);
      this.pHeading = stage[2];
      this.camYaw = stage[2] + Math.PI;
      this.playerRig.root.position.set(this.px, this.py, this.pz);
      this.playerRig.root.rotation.y = this.pHeading;
      if (this.credits < 800) this.credits = 800;
    }

    const m = getMissionByIndex(safeIdx);
    this.onMissionStepActivated();
    this.updateBeaconVisual();

    if (!opts?.skipCutscene && m.introCutscene) {
      this.startCutscene(m.introCutscene);
    } else {
      this.activeCutsceneId = null;
      this.setPhase('playing');
      this.showToast(`${m.code} · ${m.title}`);
      this.emitHud();
    }
  }

  public startFreeRoam(): void {
    this.resetWorldEntities();
    this.input.clearHeldInputs();
    this.audio.startAmbientTanpura();
    this.audio.updateRainAmbience(this.settings.weather === 'rain');
    this.missionIndex = CAMPAIGN_MISSIONS.length - 1;
    this.missionStepIndex = 0;
    this.missionStepProgress = 0;
    this.credits = Math.max(this.credits, 1200);
    this.activeCutsceneId = null;
    this.updateBeaconVisual();
    this.setPhase('playing');
    this.showToast('Free Roam · Explore Airport, Harbour, Park & 2 km City!');
    this.emitHud();
  }

  public restartGame(): void {
    this.input.clearHeldInputs();
    this.resetWorldEntities();
    this.audio.startAmbientTanpura();
    this.audio.updateRainAmbience(this.settings.weather === 'rain');
    this.setPhase('playing');
    this.showToast('Surya Nagar 2099 · Mission 01 Active');
    this.emitHud();
  }

  public returnToTitle(): void {
    this.input.clearHeldInputs();
    this.input.releasePointerLock();
    this.audio.updateEngine(false, 0, false);
    this.audio.updatePoliceSiren(false, 0, false);
    this.audio.updateRainAmbience(false);
    this.resetWorldEntities();
    this.setPhase('title');
    this.emitHud();
  }

  public togglePause(): void {
    if (this.activeVenue) {
      this.activeVenue = null;
      this.emitHud();
      return;
    }
    if (this.phase === 'playing') {
      this.input.clearHeldInputs();
      this.input.releasePointerLock();
      this.audio.updateEngine(false, 0, false);
      this.audio.updatePoliceSiren(false, 0, false);
      this.setPhase('paused');
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.input.clearHeldInputs();
      this.setPhase('playing');
      this.emitHud();
    }
  }

  public toggleMute(): void {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    this.audio.updateRainAmbience(
      !next && this.phase === 'playing' && this.settings.weather === 'rain',
    );
    this.emitHud();
  }

  public toggleCameraMode(forced?: CameraViewMode): void {
    const next = forced ?? cycleCameraMode(this.cameraMode);
    if (next === this.cameraMode) return;
    this.cameraMode = next;
    this.playerRig.headPivot.visible = next !== 'first_person';
    if (next === 'first_person') {
      if (this.activeVehicle) {
        this.camYaw = normalizeAngleRad(this.activeVehicle.phys.heading + Math.PI);
        this.camPitch = 0.04;
      } else {
        this.camPitch = Math.max(-0.55, Math.min(0.55, this.camPitch * 0.6));
      }
      this.showToast(
        this.activeVehicle
          ? 'First-Person Cockpit View · [V] Exit'
          : 'First-Person Mode · [V] Third-Person',
      );
    } else {
      this.camPitch = Math.max(-0.15, Math.min(0.75, Math.max(0.2, this.camPitch)));
      this.showToast('Third-Person Camera · [V] First-Person');
    }
    this.updateCamera(0.05);
    this.renderer.render(this.scene, this.camera);
    this.emitHud();
  }

  public setExternalModalOpen(open: boolean): void {
    this.externalModalOpen = open;
    if (open) {
      this.input.clearHeldInputs();
      this.input.releasePointerLock();
    }
  }

  // --- CUTSCENE CONTROLLER ---
  public startCutscene(id: CutsceneId): void {
    const script = CUTSCENES[id];
    if (!script || script.beats.length === 0) return;
    this.input.clearHeldInputs();
    this.input.releasePointerLock();
    this.activeVenue = null;
    this.activeCutsceneId = id;
    this.cutsceneBeatIndex = 0;
    this.cutsceneBeatTimer = 0;
    this.audio.updateEngine(false, 0, false);
    this.audio.playCutsceneBeatCue();

    if (id === 'm2_complete' || id === 'm3_briefing') {
      this.vikramRig.root.visible = true;
    }

    const first = script.beats[0];
    this.camera.position.set(...first.cameraPos);
    this.camTarget.set(...first.cameraLookAt);
    this.camera.lookAt(this.camTarget);
    this.setPhase('cutscene');
    this.emitHud();
  }

  public advanceCutsceneBeat(): void {
    if (!this.activeCutsceneId) return;
    const script = CUTSCENES[this.activeCutsceneId];
    if (this.cutsceneBeatIndex + 1 < script.beats.length) {
      this.cutsceneBeatIndex += 1;
      this.cutsceneBeatTimer = 0;
      this.audio.playCutsceneBeatCue();
      this.emitHud();
    } else {
      this.skipCutscene();
    }
  }

  public skipCutscene(): void {
    const finishedId = this.activeCutsceneId;
    this.activeCutsceneId = null;
    this.cutsceneBeatIndex = 0;
    this.cutsceneBeatTimer = 0;
    this.playerRig.mouthMesh.scale.y = 1;
    this.kiranRig.mouthMesh.scale.y = 1;
    this.vikramRig.mouthMesh.scale.y = 1;
    this.setPhase('playing');
    this.camCurrentPos.copy(this.camera.position);

    if (finishedId === 'intro_backstory') {
      this.showToast('MISSION 01 · Meet Kiran Rao behind Spice Bazaar');
    } else if (finishedId === 'm1_kiran_briefing') {
      this.showToast('Crack Syndicate Courier Vault behind NW Bazaar [E]');
    } else if (finishedId === 'm2_briefing') {
      this.showToast('Board ANY Vehicle [F] & Press [G] to Fly!');
    } else if (finishedId === 'm3_briefing') {
      this.showToast('Advance to ISRO Orbital Plaza (NE)');
    } else if (finishedId === 'm4_briefing') {
      this.showToast('MISSION 04 · Head SE to Sangam Deep Harbour Pier A');
    } else if (finishedId === 'm4_complete') {
      this.showToast('MISSION 05 · Breach Kala Pani Max Correctional (SW)');
    } else if (finishedId === 'm5_briefing') {
      this.showToast('Infiltrate Kala Pani Max & Neutralize Wardens');
    } else if (finishedId === 'm6_briefing') {
      this.showToast('MISSION 06 · Strike Maya Club 2099 (North)');
    } else if (finishedId === 'm7_briefing') {
      this.showToast('FINALE · Storm Vayu International Runway 09/27!');
    } else if (finishedId === 'campaign_finale') {
      this.showToast('Campaign Complete! Free Roam Unlocked');
    }
    this.emitHud();
  }

  private updateCutscene(dt: number): void {
    if (!this.activeCutsceneId) return;
    const script = CUTSCENES[this.activeCutsceneId];
    const beat = script.beats[this.cutsceneBeatIndex];
    if (!beat) {
      this.skipCutscene();
      return;
    }

    this.chakraRing.rotation.z += dt * 0.4;
    this.updateWaterAndLandmarks(dt);
    this.updateSkyAndWeather(dt);

    // Smooth camera pan & lookAt
    _v1.set(...beat.cameraPos);
    _v2.set(...beat.cameraLookAt);
    this.camera.position.lerp(_v1, 1 - Math.exp(-3.5 * dt));
    this.camTarget.lerp(_v2, 1 - Math.exp(-4.5 * dt));
    this.camera.lookAt(this.camTarget);

    // Animate speaking actor mouth & subtle conversational gestures
    const talkAmp = 1 + (Math.sin(this.elapsed * 18) * 0.5 + 0.5) * 2.5;
    this.playerRig.mouthMesh.scale.y = beat.actorFocus === 'aarav' ? talkAmp : 1;
    this.kiranRig.mouthMesh.scale.y = beat.actorFocus === 'kiran' ? talkAmp : 1;
    this.vikramRig.mouthMesh.scale.y = beat.actorFocus === 'vikram' ? talkAmp : 1;

    if (beat.actorFocus === 'aarav') {
      this.playerRig.headPivot.rotation.y = Math.sin(this.elapsed * 2.2) * 0.14;
      this.playerRig.leftArm.rotation.x = -0.35 + Math.sin(this.elapsed * 3.4) * 0.12;
    } else if (beat.actorFocus === 'kiran') {
      this.kiranRig.headPivot.rotation.y = Math.sin(this.elapsed * 2.5) * 0.16;
      this.kiranRig.rightArm.rotation.x = -0.5 + Math.sin(this.elapsed * 3.6) * 0.15;
    } else if (beat.actorFocus === 'vikram') {
      this.vikramRig.headPivot.rotation.y = Math.sin(this.elapsed * 2.0) * 0.12;
    }

    this.cutsceneBeatTimer += dt;
    if (this.cutsceneBeatTimer >= beat.durationSec) {
      this.advanceCutsceneBeat();
    } else {
      this.hudSyncTimer += dt;
      if (this.hudSyncTimer >= 0.12) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }
    }
  }

  public triggerBoardAction(): void {
    if (this.phase !== 'playing') return;
    this.toggleVehicleBoarding();
  }

  public triggerFlightToggleAction(): void {
    if (this.phase !== 'playing' || !this.activeVehicle) return;
    this.activeVehicle.phys = toggleVehicleFlightMode(this.activeVehicle.phys);
    const fm = this.activeVehicle.phys.flightMode;
    this.audio.playDash();
    this.showToast(
      fm === 'takeoff' || fm === 'flying'
        ? `${this.activeVehicle.name} · VTOL Flight Engaged (Space/C Alt)`
        : `${this.activeVehicle.name} · Landing Sequence`,
    );
    this.emitHud();
  }

  public triggerHoverToggleAction(): void {
    if (this.phase !== 'playing' || !this.activeVehicle) return;
    this.activeVehicle.phys.hoverLock = !this.activeVehicle.phys.hoverLock;
    this.showToast(
      this.activeVehicle.phys.hoverLock ? 'Hover Assist Locked' : 'Hover Assist Off (Free Sink)',
    );
    this.emitHud();
  }

  public triggerSurrenderAction(): void {
    if (
      this.phase !== 'playing' ||
      this.policeState.stars <= 0 ||
      this.prisonState.detained ||
      this.arrestStage === 'busted'
    ) {
      return;
    }
    this.surrendering = true;
    this.crouching = false;
    this.sprinting = false;
    this.input.setVirtualFire(false);
    this.showToast('Hands Up · Surrendering to Surya Police');
    this.emitHud();
  }

  public payPrisonBailAction(): void {
    if (!this.prisonState.detained || this.prisonState.gateUnlocked) return;
    const cost = this.prisonState.bailCost;
    if (this.credits < cost) {
      this.showToast(`Need ₹${cost} to Pay Bail`);
      this.emitHud();
      return;
    }
    this.credits -= cost;
    this.prisonState = {
      ...this.prisonState,
      sentenceRemainingSec: 0,
      gateUnlocked: true,
    };
    this.unlockPrisonGate();
    this.restoreConfiscatedWeapons();
    this.audio.playPurchase();
    this.spawnBurst(this.px, this.py + 1.3, this.pz, 12, 0x10b981, 4.2);
    this.showToast(`Bail Paid (₹${cost}) · Gate Unlocked & Gear Returned`);
    this.emitHud();
  }

  private restoreConfiscatedWeapons(): void {
    if (this.confiscatedWeapons.length > 0) {
      for (const w of this.confiscatedWeapons) {
        if (!this.unlockedWeapons.includes(w)) {
          this.unlockedWeapons.push(w);
        }
      }
      this.confiscatedWeapons = [];
      if (this.activeWeapon === 'fists') {
        const best = (['rifle', 'shotgun', 'pistol'] as WeaponId[]).find((w) =>
          this.unlockedWeapons.includes(w),
        );
        if (best) {
          this.activeWeapon = best;
          setPlayerRigWeapon(this.playerRig, best);
        }
      }
    }
    this.prisonState = {
      ...this.prisonState,
      weaponsConfiscated: false,
    };
  }

  private unlockPrisonGate(): void {
    this.prisonState = {
      ...this.prisonState,
      gateUnlocked: true,
    };
    this.openDoorIds.add('civic_prison_gate');
    if (this.prisonGateProp) {
      this.prisonGateProp.beaconMat.color.setHex(0x10b981);
      this.prisonGateProp.beaconMat.emissive.setHex(0x059669);
    }
    this.audio.playDoor();
  }

  private lockPrisonGate(): void {
    this.prisonState = {
      ...this.prisonState,
      gateUnlocked: false,
    };
    this.openDoorIds.delete('civic_prison_gate');
    if (this.prisonGateProp) {
      this.prisonGateProp.beaconMat.color.setHex(0xf97316);
      this.prisonGateProp.beaconMat.emissive.setHex(0xea580c);
    }
  }

  private bookPlayerIntoPrison(): void {
    if (this.activeVehicle) {
      this.toggleVehicleBoarding();
    }
    this.interactionState = createInitialInteractionState();
    setRigInteractionProp(this.playerRig, 'none', this.activeWeapon);
    this.playerRig.pelvisGroup.rotation.set(0, 0, 0);
    this.playerRig.pelvisGroup.position.y = 0.91;

    const confiscated = this.unlockedWeapons.filter((w) => w !== 'fists');
    for (const w of confiscated) {
      if (!this.confiscatedWeapons.includes(w)) {
        this.confiscatedWeapons.push(w);
      }
    }
    this.unlockedWeapons = ['fists'];
    this.activeWeapon = 'fists';
    setPlayerRigWeapon(this.playerRig, 'fists');

    const stars = Math.max(1, this.policeState.stars);
    const bailCost = computeArrestBailCost(stars);
    const sentenceSec = computePrisonSentenceSec(stars);

    this.prisonState = {
      detained: true,
      facilityName: PRISON_COMPOUND.name,
      sentenceRemainingSec: sentenceSec,
      bailCost,
      gateUnlocked: false,
      weaponsConfiscated: this.confiscatedWeapons.length > 0,
    };
    this.lockPrisonGate();

    this.arrestStage = 'none';
    this.arrestProgress = 0;
    this.arrestHoldTimer = 0;
    this.surrendering = false;

    this.policeState = createInitialPoliceState();
    this.clearPolicePursuit();

    this.px = PRISON_COMPOUND.yardSpawnX;
    this.pz = PRISON_COMPOUND.yardSpawnZ;
    this.py = 0;
    this.pvx = 0;
    this.pvy = 0;
    this.pvz = 0;
    this.pHeading = 0;
    this.pGrounded = true;
    this.crouching = false;
    this.sprinting = false;
    this.rollTimer = 0;
    this.hp = Math.max(this.hp, Math.round(this.maxHp * 0.65));
    this.stamina = this.maxStamina;
    this.shield = Math.max(this.shield, Math.round(this.maxShield * 0.5));
    this.input.clearHeldInputs();

    this.playerRig.root.visible = true;
    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.playerRig.root.rotation.y = this.pHeading;
    this.camTarget.set(this.px, this.py + 1.7, this.pz);
    this.camCurrentPos.set(this.px, this.py + 4.2, this.pz + 6.5);
    this.audio.playDoor();
    this.showToast(`Booked into Kala Pani Correctional · Sentence ${sentenceSec}s or Bail ₹${bailCost}`);
    this.emitHud();
  }

  private releaseFromPrison(escapedEarly: boolean): void {
    this.prisonState = {
      ...this.prisonState,
      detained: false,
      sentenceRemainingSec: 0,
    };
    if (!escapedEarly) {
      this.restoreConfiscatedWeapons();
      this.audio.playPickup(2);
      this.showToast('Released from Kala Pani · Gear Restored');
    } else {
      let nextPolice = registerCrimeOffense(
        this.policeState,
        'severe',
        this.px,
        this.py,
        this.pz,
        true,
      );
      if (nextPolice.stars < 2) {
        nextPolice = { ...nextPolice, heat: Math.max(36, nextPolice.heat), stars: 2, stage: 'pursuit' };
      }
      this.policeState = nextPolice;
      this.managePoliceDispatch();
      this.audio.playAlert();
      this.showToast('PRISON BREAK! Surya Police Alerted — Hide or Lose Sight!');
    }
    this.emitHud();
  }

  private beginPoliceWithdrawal(): void {
    let anyMarked = false;
    for (const v of this.vehicles) {
      if (v.isPolice && !v.occupiedByPlayer && !v.withdrawing) {
        v.withdrawing = true;
        v.withdrawTimer = 11;
        v.isRoadblock = false;
        anyMarked = true;
      }
    }
    for (const e of this.enemies) {
      if (e.kind === 'police' && e.state !== 'ko' && !e.withdrawing) {
        e.withdrawing = true;
        e.withdrawTimer = 9;
        e.state = 'patrol';
        anyMarked = true;
      }
    }
    if (this.roadblockProps.length > 0) {
      for (const rb of this.roadblockProps) {
        this.scene.remove(rb.group);
      }
      this.roadblockProps = [];
      this.rebuildDynamicColliders();
    }
    if (anyMarked) {
      this.emitHud();
    }
  }

  private computeCurrentStealthStatus() {
    const insideBuilding = !this.activeVehicle && getVenueAtPosition(this.px, this.pz) !== null;
    const inUgZone = isInsideUndergroundZone(this.px, this.py, this.pz) !== null;
    const underFlyover = isUnderCityFlyover(this.px, this.py, this.pz);
    const inUndergroundArea = inUgZone || underFlyover;
    const inHidingSpot = findNearbyHidingSpot(this.px, this.py, this.pz) !== null;
    const inAlley = !this.activeVehicle && isInsideCityAlley(this.px, this.pz, STATIC_COLLIDER_GRID);
    const onRooftop =
      this.py >= 8.0 && (!this.activeVehicle || this.activeVehicle.phys.flightMode === 'ground');
    const discreetParking = Boolean(
      this.activeVehicle &&
        this.activeVehicle.phys.flightMode === 'ground' &&
        Math.abs(this.activeVehicle.phys.speed) < 2.5 &&
        (inUndergroundArea || inHidingSpot || isInsideCityAlley(this.px, this.pz, STATIC_COLLIDER_GRID)),
    );

    const evaluated = evaluatePlayerStealth({
      insideBuilding,
      inUndergroundArea,
      inHidingSpot,
      inAlley,
      onRooftop,
      discreetParking,
      isCrouching: this.crouching && !this.activeVehicle,
      vehicleSwapped: this.policeState.vehicleSwapUsed,
      outfitDisguised: this.policeState.disguiseUsed,
    });
    this.stealthStatus = {
      concealed: evaluated.concealed,
      reason: evaluated.reason,
      detectionMult: evaluated.detectionMult,
      disguised: evaluated.disguised,
      vehicleSwapped: evaluated.vehicleSwapped,
    };
    return evaluated;
  }

  private updateArrestAndPrison(dt: number): void {
    if (this.prisonState.detained) {
      if (this.prisonState.sentenceRemainingSec > 0) {
        const nextSec = Math.max(0, this.prisonState.sentenceRemainingSec - dt);
        this.prisonState = {
          ...this.prisonState,
          sentenceRemainingSec: nextSec,
        };
        if (nextSec <= 0 && !this.prisonState.gateUnlocked) {
          this.unlockPrisonGate();
          this.restoreConfiscatedWeapons();
          this.audio.playPickup(2);
          this.showToast('Sentence Complete · Walk Out South Gate');
        }
      }
      const outsideCompound =
        Math.abs(this.px - PRISON_COMPOUND.x) > PRISON_COMPOUND.w * 0.5 + 1.5 ||
        Math.abs(this.pz - PRISON_COMPOUND.z) > PRISON_COMPOUND.d * 0.5 + 1.5;
      if (outsideCompound) {
        this.releaseFromPrison(this.prisonState.sentenceRemainingSec > 0);
      }
      return;
    }

    if (this.arrestStage === 'busted') {
      this.arrestHoldTimer -= dt;
      if (this.arrestHoldTimer <= 0) {
        this.bookPlayerIntoPrison();
      }
      return;
    }

    if (this.policeState.stars <= 0) {
      this.arrestStage = 'none';
      this.arrestProgress = 0;
      this.surrendering = false;
      return;
    }

    let nearestOfficerDist = Infinity;
    let officerHasLos = false;

    for (const e of this.enemies) {
      if (e.kind !== 'police' || e.state === 'ko' || e.withdrawing) continue;
      const d = distance3D(e.x, e.y, e.z, this.px, this.py, this.pz);
      if (d < nearestOfficerDist) {
        const sees =
          d <= 28 &&
          hasLineOfSight2DGrid(
            e.x,
            e.z,
            this.px,
            this.pz,
            STATIC_COLLIDER_GRID,
            this.dynamicColliders,
            e.y + 1.6,
            this.py + 1.5,
          );
        if (sees || d < 8) {
          nearestOfficerDist = d;
          officerHasLos = sees;
        }
      }
    }

    for (const v of this.vehicles) {
      if (!v.isPolice || v.isPoliceAir || v.occupiedByPlayer || v.phys.wrecked || v.withdrawing) continue;
      const d = distance3D(v.phys.x, v.phys.y, v.phys.z, this.px, this.py, this.pz);
      if (d < nearestOfficerDist) {
        const sees =
          d <= 28 &&
          hasLineOfSight2DGrid(
            v.phys.x,
            v.phys.z,
            this.px,
            this.pz,
            STATIC_COLLIDER_GRID,
            this.dynamicColliders,
            v.phys.y + 1.4,
            this.py + 1.4,
          );
        if (sees) {
          nearestOfficerDist = d;
          officerHasLos = true;
        }
      }
    }

    const playerSpeed = this.activeVehicle
      ? Math.abs(this.activeVehicle.phys.speed)
      : Math.hypot(this.pvx, this.pvz);

    if (this.surrendering && (playerSpeed > 5.0 || this.input.isMouseFiring || this.input.virtualFire)) {
      this.surrendering = false;
      this.showToast('Resisted Arrest!');
    }

    const stepRes = stepArrestProgress(this.arrestProgress, dt, {
      policeStars: this.policeState.stars,
      nearestOfficerDist,
      officerHasLos,
      playerSpeed,
      playerHp: this.hp,
      maxHp: this.maxHp,
      inVehicle: Boolean(this.activeVehicle),
      surrendering: this.surrendering,
    });
    this.arrestProgress = stepRes.progress;
    this.arrestStage = stepRes.stage;

    if (stepRes.busted) {
      this.arrestHoldTimer = 1.35;
      this.interactionState = createInitialInteractionState();
      this.input.clearHeldInputs();
      this.audio.playAlert();
      this.showToast('BUSTED · Hands Up! Apprehended by Surya Police');
      this.emitHud();
    }
  }

  public setTouchAimMode(active: boolean): void {
    this.input?.setTouchAimMode(active);
  }

  public setVirtualMove(x: number, y: number, sprint: boolean): void {
    this.input?.setVirtualMove(x, y, sprint);
  }

  public setVirtualFire(active: boolean): void {
    this.input?.setVirtualFire(active);
  }

  public setVirtualAim(active: boolean): void {
    this.input?.setVirtualAim(active);
    this.emitHud();
  }

  public addTouchLookDelta(dx: number, dy: number): void {
    if (this.phase !== 'playing' || this.activeVenue || this.externalModalOpen) return;
    this.input?.addLookDelta(dx, dy);
  }

  public triggerVirtualJump(): void {
    if (this.phase !== 'playing' || this.activeVenue || this.externalModalOpen) return;
    if (this.interactionState.active) {
      if (this.interactionState.active.target.cancellable) {
        this.interactionState = requestCancelActiveInteraction(this.interactionState);
        this.emitHud();
      }
      return;
    }
    if (!this.activeVehicle) {
      this.jumpBufferTimer = 0.12;
      this.crouching = false;
    }
  }

  public triggerVirtualRoll(): void {
    if (this.phase !== 'playing' || this.activeVenue || this.externalModalOpen || this.interactionState.active) return;
    if (!this.activeVehicle) {
      this.input.justPressed.add('AltLeft');
    }
  }

  public triggerVirtualCrouch(): void {
    if (this.phase !== 'playing' || this.activeVenue || this.externalModalOpen || this.interactionState.active) return;
    if (!this.activeVehicle) {
      this.crouching = !this.crouching;
      this.emitHud();
    }
  }

  public setVirtualVehicleControls(opts: {
    ascend?: boolean;
    descend?: boolean;
    boost?: boolean;
    handbrake?: boolean;
  }): void {
    this.input?.setVirtualVehicleControls(opts);
  }

  private getAllInteractables(): WorldInteractable[] {
    const all: WorldInteractable[] = [...this.worldInteractables];
    for (let i = 0; i < this.venues.length; i++) {
      const items = this.venues[i].instance.venueInteractables;
      for (let j = 0; j < items.length; j++) {
        all.push(items[j]);
      }
    }
    return all;
  }

  private buildPhase7Interactables(): void {
    this.worldInteractables = [];
    this.elevatorRuntimes = [];

    const addStationProp = (
      id: string,
      kind: WorldInteractable['kind'],
      label: string,
      mesh: THREE.Group,
      x: number,
      z: number,
      rotY: number,
      opts?: Partial<WorldInteractable>,
    ) => {
      const gy = groundHeightAt(x, z);
      mesh.position.set(x, gy, z);
      mesh.rotation.y = rotY;
      this.scene.add(mesh);
      const fx = Math.sin(rotY);
      const fz = Math.cos(rotY);
      const isSeat = kind === 'sit_bench' || kind === 'sit_chair';
      const standX = x + fx * (isSeat ? 1.05 : 1.15);
      const standZ = z + fz * (isSeat ? 1.05 : 1.15);
      this.worldInteractables.push({
        id,
        kind,
        label,
        standX,
        standY: gy,
        standZ,
        poseX: isSeat ? x + fx * 0.08 : undefined,
        poseY: isSeat ? gy : undefined,
        poseZ: isSeat ? z + fz * 0.08 : undefined,
        targetX: isSeat ? x + fx * 3.0 : x,
        targetZ: isSeat ? z + fz * 3.0 : z,
        facingYaw: isSeat ? rotY : yawTowardPoint(standX, standZ, x, z),
        detectRadius: opts?.detectRadius ?? 2.4,
        durationSec: opts?.durationSec ?? 3.0,
        cancellable: opts?.cancellable ?? isSeat,
        ...opts,
      });
    };

    // 1. Working Rooftop Sky-Elevators (Surya Corp, Vikram Tower, Prana Hospital, Vayu ATC)
    for (const spec of ROOFTOP_ELEVATOR_SPECS) {
      const { group, cabinGroup } = createRooftopElevatorProp(spec);
      this.scene.add(group);
      this.elevatorRuntimes.push({
        spec,
        cabinGroup,
        currentY: spec.groundY,
        atTop: false,
      });
      const groundStandZ = spec.shaftZ + spec.doorDirZ * 2.05;
      const roofExitZ = spec.shaftZ - spec.doorDirZ * 2.3;
      const dur = Math.max(2.6, Number((spec.roofY * 0.085).toFixed(1)));
      this.worldInteractables.push(
        {
          id: `${spec.id}_up`,
          kind: 'elevator',
          label: `Ride ${spec.label} to Roof (+${Math.round(spec.roofY)}m)`,
          standX: spec.shaftX,
          standY: spec.groundY,
          standZ: groundStandZ,
          poseX: spec.shaftX,
          poseY: spec.groundY,
          poseZ: spec.shaftZ,
          exitX: spec.shaftX,
          exitY: spec.roofY,
          exitZ: roofExitZ,
          targetX: spec.shaftX,
          targetZ: spec.shaftZ,
          facingYaw: yawTowardPoint(spec.shaftX, groundStandZ, spec.shaftX, spec.shaftZ),
          detectRadius: 2.8,
          durationSec: dur,
          cancellable: false,
          elevatorId: spec.id,
          elevatorTargetFloor: 'top',
        },
        {
          id: `${spec.id}_down`,
          kind: 'elevator',
          label: `Ride ${spec.label} to Ground`,
          standX: spec.shaftX,
          standY: spec.roofY,
          standZ: roofExitZ,
          poseX: spec.shaftX,
          poseY: spec.roofY,
          poseZ: spec.shaftZ,
          exitX: spec.shaftX,
          exitY: spec.groundY,
          exitZ: groundStandZ,
          targetX: spec.shaftX,
          targetZ: spec.shaftZ,
          facingYaw: yawTowardPoint(spec.shaftX, roofExitZ, spec.shaftX, spec.shaftZ),
          detectRadius: 2.8,
          durationSec: dur,
          cancellable: false,
          elevatorId: spec.id,
          elevatorTargetFloor: 'bottom',
        },
      );
    }

    // 2. ATMs across Plaza & Outer Districts
    const atmCoords: [string, number, number, number][] = [
      ['atm_plaza_nw', -17.2, -18.2, 0],
      ['atm_plaza_ne', 17.2, -18.2, 0],
      ['atm_downtown', -16, -77, 0],
      ['atm_mall', -48, -554, 0],
    ];
    for (const [id, x, z, rot] of atmCoords) {
      addStationProp(id, 'atm', 'Use Cyber-ATM (+₹125 Cash)', createAtmKioskProp(), x, z, rot, {
        durationSec: 2.6,
      });
    }

    // 3. Vending Machines
    const vendCoords: [string, number, number, number][] = [
      ['vend_safehouse', 17.2, 18.2, Math.PI],
      ['vend_dhaba', -17.2, 18.2, Math.PI],
      ['vend_airport', 362, -264, 0],
      ['vend_park', -422, -342, 0],
    ];
    for (const [id, x, z, rot] of vendCoords) {
      addStationProp(
        id,
        'vending_machine',
        'Buy Cold Bio-Nimbu Drink (₹25 · +15 HP/+25 STA)',
        createVendingMachineProp(),
        x,
        z,
        rot,
        { durationSec: 3.2, costCredits: 25 },
      );
    }

    // 4. Street Payphones (Kiran Intel / Valet Vehicle Delivery)
    const phoneCoords: [string, number, number, number][] = [
      ['phone_plaza_sw', -14.5, 16.5, Math.PI / 2],
      ['phone_plaza_ne', 14.5, -16.5, -Math.PI / 2],
      ['phone_park_akhada', -312, -402, -Math.PI / 2],
    ];
    for (const [id, x, z, rot] of phoneCoords) {
      addStationProp(
        id,
        'telephone',
        'Use Payphone (Call Kiran / Valet Vehicle)',
        createPayphoneProp(),
        x,
        z,
        rot,
        { durationSec: 3.2 },
      );
    }

    // 5. Park, Plaza & Ganga Ghat Benches (Sitting)
    const benchCoords: [string, number, number, number][] = [
      ['bench_plaza_nw', -10.2, -13.5, 0],
      ['bench_plaza_ne', 10.2, -13.5, 0],
      ['bench_plaza_sw', -10.2, 13.5, Math.PI],
      ['bench_plaza_se', 10.2, 13.5, Math.PI],
      ['bench_ganga_n', 63.5, -14, Math.PI / 2],
      ['bench_ganga_s', 63.5, 14, Math.PI / 2],
      ['bench_park_n', -430, -372, Math.PI],
      ['bench_park_w', -468, -410, -Math.PI / 2],
    ];
    for (const [id, x, z, rot] of benchCoords) {
      addStationProp(id, 'sit_bench', 'Sit on Bench', createParkBenchProp(), x, z, rot, {
        durationSec: 12,
        cancellable: true,
      });
    }

    // 6. Sangam Waterfront Beach Chairs
    const chairCoords: [string, number, number, number][] = [
      ['beach_chair_1', 145.6, -34, Math.PI / 2],
      ['beach_chair_2', 145.6, 14, Math.PI / 2],
      ['beach_chair_3', 145.6, 60, Math.PI / 2],
    ];
    for (const [id, x, z, rot] of chairCoords) {
      addStationProp(id, 'sit_chair', 'Relax on Beach Lounger', createBeachChairProp(), x, z, rot, {
        durationSec: 12,
        cancellable: true,
      });
    }

    // 7. Roadside Chai-Tapri Stalls & Park Cafe Food Counters
    const chaiStalls: [string, string, number, number, number, string, number][] = [
      ['chai_stall_nw', 'Order Roadside Masala Chai (₹40)', -11.5, -21, 0.4, 'masala_chai', 40],
      ['chai_stall_se', 'Order Hot Street Samosas (₹85)', 11.5, 21, -2.7, 'samosa_platter', 85],
      ['park_cafe_counter', 'Eat at Park Cafe Counter (₹85)', -430, -327, 0, 'samosa_platter', 85],
    ];
    for (const [id, label, x, z, rot, foodId, costCredits] of chaiStalls) {
      const standX = x + Math.sin(rot) * 1.25;
      const standZ = z + Math.cos(rot) * 1.25;
      this.worldInteractables.push({
        id,
        kind: 'food_counter',
        label,
        standX,
        standY: 0,
        standZ,
        targetX: x,
        targetZ: z,
        facingYaw: yawTowardPoint(standX, standZ, x, z),
        detectRadius: 2.5,
        durationSec: 3.1,
        cancellable: false,
        foodId,
        costCredits,
      });
    }

    // 8. Open Akhada Outdoor Gym in Central Park (Dumbbells & Barbell)
    this.worldInteractables.push(
      {
        id: 'open_akhada_dumbbells',
        kind: 'gym_dumbbells',
        label: 'Open Akhada Dumbbell Curls (₹60)',
        standX: -324,
        standY: 0,
        standZ: -400.5,
        targetX: -324,
        targetZ: -402,
        facingYaw: Math.PI,
        detectRadius: 2.5,
        durationSec: 3.6,
        cancellable: false,
        costCredits: 60,
        exerciseId: 'dumbbells_curls',
      },
      {
        id: 'open_akhada_barbell',
        kind: 'gym_barbell',
        label: 'Open Akhada Iron Barbell (₹110)',
        standX: -320,
        standY: 0,
        standZ: -400.5,
        targetX: -320,
        targetZ: -402,
        facingYaw: Math.PI,
        detectRadius: 2.5,
        durationSec: 3.8,
        cancellable: false,
        costCredits: 110,
        exerciseId: 'barbell_deadlift',
      },
    );

    // 9. Fuel Dispensers & Garage Plasma Welders at City Service Stations
    const fuelPlacements: [string, string, number, number, number][] = [
      ['fuel_pump_airport', 'Refuel Vehicle at Aero Pump (₹75)', 320, -317.8, Math.PI],
      ['fuel_pump_north', 'Refuel Vehicle at HP-2099 Pump (₹75)', -24.2, -342, Math.PI / 2],
      ['fuel_pump_west', 'Refuel Vehicle at Bharat Charge (₹75)', -322, -24.2, 0],
      ['fuel_pump_south', 'Refuel Vehicle at Surya Petrol (₹75)', -24.2, 332, Math.PI / 2],
    ];
    for (const [id, label, x, z, rot] of fuelPlacements) {
      addStationProp(id, 'fuel_pump', label, createFuelDispenserProp(), x, z, rot, {
        durationSec: 3.2,
        costCredits: 75,
        serviceKind: 'fuel',
      });
    }

    const garagePlacements: [string, string, number, number, number][] = [
      ['garage_weld_north', 'Use Garage Welder & Wrench (₹150)', 27.2, -346, -Math.PI / 2],
      ['garage_weld_west', 'Use Garage Welder & Wrench (₹150)', -326, 27.2, Math.PI],
      ['garage_weld_south', 'Use Garage Welder & Wrench (₹150)', -168, 334.8, 0],
      ['garage_weld_harbour', 'Use Marine Garage Welder (₹150)', 195.2, 668, -Math.PI / 2],
    ];
    for (const [id, label, x, z, rot] of garagePlacements) {
      addStationProp(id, 'garage_equipment', label, createGarageWelderProp(), x, z, rot, {
        durationSec: 3.4,
        costCredits: 150,
        serviceKind: 'garage',
      });
    }

    // 10. Kala Pani Correctional Prison Interior Interactables
    this.worldInteractables.push(
      {
        id: 'prison_cot',
        kind: 'prison_cot',
        label: 'Rest on Cell Cot (Serve Time & Heal)',
        standX: PRISON_COMPOUND.x - 8.4,
        standY: 0,
        standZ: PRISON_COMPOUND.z + 1.8,
        poseX: PRISON_COMPOUND.x - 10.1,
        poseY: 0,
        poseZ: PRISON_COMPOUND.z + 1.8,
        targetX: PRISON_COMPOUND.x - 10.1,
        targetZ: PRISON_COMPOUND.z + 1.8,
        facingYaw: -Math.PI / 2,
        detectRadius: 2.6,
        durationSec: 3.2,
        cancellable: false,
      },
      {
        id: 'prison_terminal',
        kind: 'prison_terminal',
        label: 'Hack Warden Gate Security Terminal',
        standX: PRISON_COMPOUND.x + 8.5,
        standY: 0,
        standZ: PRISON_COMPOUND.z - 2.0,
        targetX: PRISON_COMPOUND.x + 10.1,
        targetZ: PRISON_COMPOUND.z - 2.0,
        facingYaw: Math.PI / 2,
        detectRadius: 2.6,
        durationSec: 3.5,
        cancellable: false,
      },
      {
        id: 'prison_bail',
        kind: 'prison_bail',
        label: 'Use Automated Bail & Release Kiosk',
        standX: PRISON_COMPOUND.x + 8.8,
        standY: 0,
        standZ: PRISON_COMPOUND.z + 7.0,
        targetX: PRISON_COMPOUND.x + 8.8,
        targetZ: PRISON_COMPOUND.z + 5.5,
        facingYaw: Math.PI,
        detectRadius: 2.6,
        durationSec: 2.2,
        cancellable: false,
      },
      {
        id: 'prison_locker',
        kind: 'prison_locker',
        label: 'Reclaim Gear from Evidence Locker',
        standX: PRISON_COMPOUND.x - 9.5,
        standY: 0,
        standZ: PRISON_COMPOUND.z + 7.0,
        targetX: PRISON_COMPOUND.x - 9.5,
        targetZ: PRISON_COMPOUND.z + 5.5,
        facingYaw: Math.PI,
        detectRadius: 2.6,
        durationSec: 2.4,
        cancellable: false,
      },
    );
  }

  private startPhysicalInteraction(target: WorldInteractable): void {
    if (target.costCredits && this.credits < target.costCredits) {
      this.showToast(`Need ₹${target.costCredits} for ${target.label}`);
      this.emitHud();
      return;
    }
    if (target.exerciseId) {
      const ex = GYM_EXERCISES.find((e) => e.id === target.exerciseId);
      if (ex && this.stamina < ex.staminaCost) {
        this.showToast(`Need ${ex.staminaCost} Stamina to train!`);
        this.emitHud();
        return;
      }
    }
    const res = beginInteraction(this.interactionState, target);
    if (!res.started) return;
    this.interactionState = res.state;
    this.crouching = false;
    this.sprinting = false;
    this.pvx = 0;
    this.pvy = 0;
    this.pvz = 0;
    this.rollTimer = 0;
    this.input.clearHeldInputs();
    this.emitHud();
  }

  public triggerInteractAction(): void {
    if (this.phase !== 'playing') return;
    if (this.activeVenue) {
      this.activeVenue = null;
      this.emitHud();
      return;
    }
    if (this.interactionState.active) {
      if (this.interactionState.active.target.cancellable) {
        this.interactionState = requestCancelActiveInteraction(this.interactionState);
        this.emitHud();
      }
      return;
    }
    const prompt = this.findNearbyInteractPrompt();
    if (!prompt) return;

    if (prompt.kind === 'contact') {
      const m = getMissionByIndex(this.missionIndex);
      const step = m.steps[this.missionStepIndex];
      if (step?.action === 'reach_contact') {
        this.completeCurrentMissionStep();
      } else {
        this.showToast('Kiran Rao: "Check your GPS objective, Aarav."');
      }
      return;
    }

    if (prompt.kind === 'vault') {
      const m = getMissionByIndex(this.missionIndex);
      const step = m.steps[this.missionStepIndex];
      if (step?.action === 'steal_vault_ledger') {
        this.credits += 450;
        this.audio.playPurchase();
        this.spawnBurst(VAULT_LOCATION.x, 1.2, VAULT_LOCATION.z, 18, 0xfbbf24, 6);
        this.reportCrime('moderate', VAULT_LOCATION.x, 0, VAULT_LOCATION.z, 'Vault Alarm Tripped! Break LOS & Evade Police');
        this.vaultAlarmDelay = 1.6;
        this.completeCurrentMissionStep();
      } else {
        this.showToast('Syndicate Vault · Locked');
      }
      return;
    }

    if (prompt.kind === 'door') {
      const vr = this.venues.find((v) => v.instance.def.id === prompt.id);
      if (vr) {
        const def = vr.instance.def;
        const sideSign = this.pz >= def.doorCenterZ ? 1 : -1;
        const standX = def.doorCenterX;
        const standZ = def.doorCenterZ + sideSign * 1.45;
        this.startPhysicalInteraction({
          id: `door_${def.id}`,
          kind: 'door',
          label: prompt.label,
          standX,
          standY: 0,
          standZ,
          targetX: def.doorCenterX,
          targetZ: def.doorCenterZ,
          facingYaw: yawTowardPoint(standX, standZ, def.doorCenterX, def.doorCenterZ),
          detectRadius: 3.4,
          durationSec: 0.45,
          cancellable: false,
          venueId: def.id,
        });
      }
      return;
    }

    if (prompt.kind === 'interactable') {
      const target = this.getAllInteractables().find((i) => i.id === prompt.id);
      if (target) {
        this.startPhysicalInteraction(target);
      }
      return;
    }

    if (prompt.kind === 'service_station') {
      this.performVehicleService(prompt.serviceKind === 'garage' ? 'garage' : 'fuel');
      return;
    }

    if (prompt.kind === 'venue' && prompt.venueKind) {
      this.activeVenue = prompt.venueKind;
      this.input.clearHeldInputs();
      this.input.releasePointerLock();
      this.audio.playPurchase();
      this.emitHud();
    }
  }

  private performVehicleService(kind: 'fuel' | 'garage'): void {
    let targetVehicle = this.activeVehicle;
    if (!targetVehicle) {
      let bestDist = 18;
      for (const v of this.vehicles) {
        if (v.phys.wrecked) continue;
        const d = Math.hypot(v.phys.x - this.px, v.phys.z - this.pz);
        if (d < bestDist) {
          bestDist = d;
          targetVehicle = v;
        }
      }
    }
    if (!targetVehicle) {
      this.showToast('Park or drive a vehicle near the service bay first!');
      this.emitHud();
      return;
    }
    const isGarage = kind === 'garage';
    const cost = isGarage ? 150 : 75;
    if (this.credits < cost) {
      this.showToast(`Need ₹${cost} for vehicle service`);
      this.emitHud();
      return;
    }
    this.credits -= cost;
    const spec = VEHICLE_SPECS[targetVehicle.kind];
    targetVehicle.phys.hull = spec.maxHull;
    targetVehicle.phys.boostCharge = 100;
    targetVehicle.phys.wrecked = false;
    if (isGarage) {
      this.shield = Math.min(this.maxShield, this.shield + 35);
    }
    this.audio.playPurchase();
    this.spawnBurst(
      targetVehicle.phys.x,
      targetVehicle.phys.y + 1.1,
      targetVehicle.phys.z,
      14,
      isGarage ? 0x22d3ee : 0xf59e0b,
      5,
    );
    this.showToast(
      isGarage
        ? `${targetVehicle.name} Tuned & Repaired (+Shield)`
        : `${targetVehicle.name} Refueled & Repaired`,
    );
    this.emitHud();
  }

  public closeVenue(): void {
    if (this.activeVenue) {
      this.activeVenue = null;
      this.emitHud();
    }
  }

  private getPureStats(): PurePlayerStats {
    return {
      hp: this.hp,
      maxHp: this.maxHp,
      shield: this.shield,
      maxShield: this.maxShield,
      stamina: this.stamina,
      maxStamina: this.maxStamina,
      hunger: this.hunger,
      strengthLevel: this.strengthLevel,
      speedBonus: this.speedBonus,
      damageMultiplier: this.damageMultiplier,
      credits: this.credits,
      unlockedWeapons: [...this.unlockedWeapons],
    };
  }

  private applyPureStats(next: PurePlayerStats): void {
    this.hp = next.hp;
    this.maxHp = next.maxHp;
    this.shield = next.shield;
    this.maxShield = next.maxShield;
    this.stamina = next.stamina;
    this.maxStamina = next.maxStamina;
    this.hunger = next.hunger;
    this.strengthLevel = next.strengthLevel;
    this.speedBonus = next.speedBonus;
    this.damageMultiplier = next.damageMultiplier;
    this.credits = next.credits;
    this.unlockedWeapons = next.unlockedWeapons;
  }

  public buyShopItem(itemId: string): void {
    const item = WEAPON_SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return;
    const res = applyWeaponShopPurchase(this.getPureStats(), item);
    if (!res.ok) {
      this.showToast(res.reason || 'Purchase failed');
      this.emitHud();
      return;
    }
    this.applyPureStats(res.next);
    if (item.weaponId) this.selectWeapon(item.weaponId);
    this.audio.playPurchase();
    this.showToast(`Purchased ${item.name}!`);
    this.emitHud();
  }

  public buyFoodItem(itemId: string): void {
    const item = FOOD_MENU_ITEMS.find((i) => i.id === itemId);
    if (!item) return;
    const res = applyFoodPurchase(this.getPureStats(), item);
    if (!res.ok) {
      this.showToast(res.reason || 'Not enough credits');
      this.emitHud();
      return;
    }
    this.applyPureStats(res.next);
    this.audio.playPurchase();
    this.spawnBurst(this.px, this.py + 1.4, this.pz, 10, 0x10b981, 3.5);
    this.showToast(`Ate ${item.name} · +${item.healHp} HP`);
    this.emitHud();
  }

  public trainGymExercise(exerciseId: string): void {
    const ex = GYM_EXERCISES.find((e) => e.id === exerciseId);
    if (!ex) return;
    const res = applyGymTraining(this.getPureStats(), ex);
    if (!res.ok) {
      this.showToast(res.reason || 'Cannot train right now');
      this.emitHud();
      return;
    }
    this.applyPureStats(res.next);
    this.punchTimer = 0.24;
    this.punchSide *= -1;
    this.audio.playPunch(true);
    this.spawnBurst(this.px, this.py + 1.3, this.pz, 12, 0x38bdf8, 4.5);
    this.showToast(`Trained ${ex.name}! Strength Lv.${this.strengthLevel}`);
    this.emitHud();
  }

  public restAtSafehouse(mode: 'heal' | 'lay_low'): void {
    if (mode === 'heal') {
      this.hp = this.maxHp;
      this.stamina = this.maxStamina;
      this.hunger = 100;
      this.shield = this.maxShield;
      this.audio.playPickup(2);
      this.showToast('Rested at Surya Niwas · Full HP & Energy');
    } else {
      this.policeState = createInitialPoliceState();
      this.clearPolicePursuit();
      this.audio.playPurchase();
      this.showToast('Laid Low inside Surya Niwas · Police Heat Cleared!');
    }
    this.emitHud();
  }

  public selectWeapon(id: WeaponId): void {
    if (!this.unlockedWeapons.includes(id)) {
      this.showToast('Unlock at Shastra Armory Weapon Shop');
      this.emitHud();
      return;
    }
    if (this.activeWeapon === id) return;
    this.activeWeapon = id;
    setPlayerRigWeapon(this.playerRig, id);
    const spec = getWeaponSpec(id);
    this.showToast(`Equipped ${spec.name}`);
    this.emitHud();
  }

  public cycleActiveWeapon(dir: 1 | -1): void {
    this.selectWeapon(cycleWeapon(this.activeWeapon, dir, this.unlockedWeapons));
  }

  private setPhase(p: GamePhase): void {
    this.phase = p;
    document.body.dataset.state = p;
    if (p !== 'playing') {
      this.input?.releasePointerLock();
      this.audio?.updateWaterAmbience(0, false);
    }
    this.updateBeaconVisual();
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastTimer = 3.4;
  }

  private getActiveMissionGpsTarget(step: MissionStepDef): {
    x: number;
    y: number;
    z: number;
    isAirborne: boolean;
  } {
    let tx = step.targetX;
    let ty = step.targetY;
    let tz = step.targetZ;

    if (step.action === 'collect_sky_cores') {
      let bestDist = Infinity;
      for (const c of this.pickups) {
        if (c.collected || !c.isSkyCore) continue;
        const d = distance3D(this.px, this.py, this.pz, c.x, c.y, c.z);
        if (d < bestDist) {
          bestDist = d;
          tx = c.x;
          ty = c.y;
          tz = c.z;
        }
      }
    } else if (step.action === 'destroy_targets') {
      let bestDist = Infinity;
      for (const e of this.enemies) {
        if (e.state === 'ko' || e.kind === 'police') continue;
        if (!e.isMissionTarget && e.kind !== 'syndicate_gunship' && e.kind !== 'enforcer') continue;
        const ey = e.kind === 'syndicate_gunship' ? e.y : e.y + 1.4;
        const d = distance3D(this.px, this.py, this.pz, e.x, ey, e.z);
        if (d < bestDist) {
          bestDist = d;
          tx = e.x;
          ty = ey;
          tz = e.z;
        }
      }
    } else if (step.action === 'board_flying_vehicle') {
      if (this.activeVehicle) {
        if (this.activeVehicle.phys.y < 14) {
          tx = this.px;
          ty = 20;
          tz = this.pz;
        }
      } else {
        let bestDist = Infinity;
        for (const v of this.vehicles) {
          if (v.phys.wrecked || v.isPolice) continue;
          const d = Math.hypot(v.phys.x - this.px, v.phys.z - this.pz);
          if (d < bestDist) {
            bestDist = d;
            tx = v.phys.x;
            ty = v.phys.y + 1.4;
            tz = v.phys.z;
          }
        }
      }
    }

    const groundY = groundHeightAt(tx, tz);
    const isAirborne = ty - groundY > 3.5 || Math.abs(ty - this.py) >= 3.5;
    return { x: tx, y: ty, z: tz, isAirborne };
  }

  private updateBeaconVisual(): void {
    if (this.phase === 'title' || this.phase === 'cutscene') {
      this.beaconGroup.visible = false;
      return;
    }
    const m = getMissionByIndex(this.missionIndex);
    const step = m.steps[this.missionStepIndex];
    if (!step || step.action === 'free_roam') {
      this.beaconGroup.visible = false;
      return;
    }
    const gps = this.getActiveMissionGpsTarget(step);
    this.beaconGroup.visible = true;
    this.beaconTargetIsAirborne = gps.isAirborne;
    this.beaconGroup.position.set(gps.x, gps.y, gps.z);
    if (this.beaconArrowMat) {
      this.beaconArrowMat.color.setHex(gps.isAirborne ? 0xfbbf24 : 0x22d3ee);
    }
    if (this.beaconBeam) {
      // Extend beam downwards if target floats in the air so it connects clearly to the skyline
      this.beaconBeam.position.y = gps.isAirborne ? -gps.y * 0.5 + 10 : 18;
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    const canvas = this.renderer.domElement;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('wheel', this.handleWheel, { passive: true });
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    (window as unknown as Record<string, unknown>).__suryaDebug = {
      warpPlayer: (x: number, z: number, camYaw = 0, y?: number) => {
        if (this.activeVehicle) this.toggleVehicleBoarding();
        this.px = x;
        this.pz = z;
        this.py = y ?? groundHeightAt(x, z);
        this.pvx = 0;
        this.pvz = 0;
        this.camYaw = camYaw;
        this.pHeading = camYaw + Math.PI;
        this.camTarget.set(this.px, this.py + 1.7, this.pz);
        this.camCurrentPos.set(
          this.px + Math.sin(this.camYaw) * 6.8,
          this.py + 3.4,
          this.pz + Math.cos(this.camYaw) * 6.8,
        );
        this.playerRig.root.position.set(this.px, this.py, this.pz);
        this.playerRig.root.rotation.y = this.pHeading;
        this.updateCamera(0.05);
        this.emitHud();
        this.renderer.render(this.scene, this.camera);
      },
      skipCutscene: () => {
        if (this.phase === 'cutscene') this.skipCutscene();
      },
      toggleFlight: () => {
        this.triggerFlightToggleAction();
      },
      setCameraMode: (mode: CameraViewMode) => {
        this.toggleCameraMode(mode);
        this.renderer.render(this.scene, this.camera);
      },
      simulateMouseLook: (dx: number, dy: number) => {
        this.input.addLookDelta(dx, dy);
        this.updatePlaying(0.016);
        this.emitHud();
        this.renderer.render(this.scene, this.camera);
      },
      setMission: (missionIdx: number, stepIdx = 0) => {
        this.missionIndex = Math.max(0, Math.min(CAMPAIGN_MISSIONS.length - 1, missionIdx));
        this.missionStepIndex = stepIdx;
        this.missionStepProgress = 0;
        this.onMissionStepActivated();
        this.updateBeaconVisual();
        this.emitHud();
      },
      setWeatherTime: (weather: GameSettings['weather'], timeMode: GameSettings['timeMode']) => {
        this.updateSettings({ weather, timeMode });
      },
      triggerCrime: (severity: CrimeSeverity = 'moderate', hasWitness = true) => {
        this.policeState = registerCrimeOffense(
          this.policeState,
          severity,
          this.px,
          this.py,
          this.pz,
          hasWitness,
        );
        this.managePoliceDispatch();
        this.emitHud();
      },
      stepFrames: (count = 20, stepDt = 0.05) => {
        for (let i = 0; i < count; i++) {
          if (this.phase === 'cutscene') this.updateCutscene(stepDt);
          else this.updatePlaying(stepDt);
        }
        this.emitHud();
        this.renderer.render(this.scene, this.camera);
      },
      triggerRoll: () => {
        if (this.phase === 'playing' && !this.activeVehicle) {
          this.tryStartDodgeRoll(Math.sin(this.pHeading), Math.cos(this.pHeading));
        }
      },
      getState: () => ({
        phase: this.phase,
        px: Number(this.px.toFixed(2)),
        py: Number(this.py.toFixed(2)),
        pz: Number(this.pz.toFixed(2)),
        camYaw: Number(this.camYaw.toFixed(3)),
        camPitch: Number(this.camPitch.toFixed(3)),
        cameraMode: this.cameraMode,
        pointerLocked: this.input.isPointerLocked(),
        camPos: [
          Number(this.camera.position.x.toFixed(2)),
          Number(this.camera.position.y.toFixed(2)),
          Number(this.camera.position.z.toFixed(2)),
        ],
        wantedStars: this.policeState.stars,
        policeStage: this.policeState.stage,
        suspicion: Math.round(this.policeState.suspicion),
        inVehicle: Boolean(this.activeVehicle),
        flightMode: this.activeVehicle?.phys.flightMode ?? 'ground',
        vehicleHull: this.activeVehicle?.phys.hull ?? 0,
        missionIndex: this.missionIndex,
        missionStepIndex: this.missionStepIndex,
        credits: this.credits,
        unlockedWeapons: [...this.unlockedWeapons],
        activeWeapon: this.activeWeapon,
        activeVenue: this.activeVenue,
        swimming: this.inWater,
        rolling: this.rollTimer > 0,
        comboStage: this.meleeCombo.stage,
        activeInteraction: this.interactionState.active
          ? {
              id: this.interactionState.active.target.id,
              kind: this.interactionState.active.target.kind,
              phase: this.interactionState.active.phase,
            }
          : null,
        outfitName: PLAYER_OUTFITS[this.currentOutfitIndex].name,
        interactablesCount: this.getAllInteractables().length,
        policeCars: this.vehicles.filter((v) => v.isPolice).length,
        policeOfficers: this.enemies.filter((e) => e.kind === 'police' && e.state !== 'ko').length,
        searchIntensity: Number(this.policeState.searchIntensity.toFixed(2)),
        policeWithdrawing: this.policeState.withdrawing,
        stealthReason: this.stealthStatus.reason,
        arrestStage: this.arrestStage,
        prisonDetained: this.prisonState.detained,
        prisonGateUnlocked: this.prisonState.gateUnlocked,
      }),
    };
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.webglContextLost = true;
    this.showToast('Graphics context paused — restoring...');
  };

  private handleContextRestored = (): void => {
    this.webglContextLost = false;
    this.renderer.compile(this.scene, this.camera);
    this.showToast('Graphics context restored');
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (!this.webglContextLost) {
      this.renderer.render(this.scene, this.camera);
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;

    if (this.externalModalOpen) return;

    if (this.phase === 'cutscene') {
      if (code === 'Space' || code === 'Enter') {
        e.preventDefault();
        this.advanceCutsceneBeat();
      } else if (code === 'Escape') {
        e.preventDefault();
        this.skipCutscene();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (code === 'Escape' && this.phase === 'playing' && this.activeVenue) {
        e.preventDefault();
        this.closeVenue();
        return;
      }
      if (this.phase === 'playing' || this.phase === 'paused') {
        e.preventDefault();
        this.togglePause();
        return;
      }
    }
    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      e.preventDefault();
      this.startGame();
      return;
    }
    if (this.phase !== 'playing') return;

    this.input.recordKeyDown(code);

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    if (code === 'Digit1') this.selectWeapon('fists');
    if (code === 'Digit2') this.selectWeapon('pistol');
    if (code === 'Digit3') this.selectWeapon('rifle');
    if (code === 'Digit4') this.selectWeapon('shotgun');
    if (code === 'Tab') this.cycleActiveWeapon(1);
    if (code === 'KeyM') this.toggleMute();
    if (code === 'KeyR') this.restartGame();
    if (code === 'KeyV' && !this.activeVenue) this.toggleCameraMode();
    if (code === 'KeyC' && !this.activeVehicle && !this.activeVenue) {
      this.crouching = !this.crouching;
    }
    if (code === 'KeyX' && !this.activeVenue) {
      this.triggerSurrenderAction();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.input.recordKeyUp(e.code);
    if (e.code === 'Space' && !this.activeVehicle && this.pvy > 2.5 && !this.climbing) {
      this.pvy *= 0.48;
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing' || this.activeVenue || this.externalModalOpen) return;
    this.camDistance = THREE.MathUtils.clamp(
      this.camDistance + e.deltaY * 0.005,
      3.8,
      16.0,
    );
  };

  private scheduleNextFrame(immediate = false): void {
    if (this.disposed) return;
    if (immediate) {
      this.frameId = requestAnimationFrame(this.tick);
      return;
    }
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) this.tick();
      });
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.elapsed += dt;

    if (this.phase === 'title') {
      this.updateTitleTour(dt);
    } else if (this.phase === 'cutscene') {
      this.updateCutscene(dt);
    } else if (this.phase === 'playing') {
      this.updatePlaying(dt);
    }

    if (!this.webglContextLost) {
      this.waterSystem?.renderReflection(this.renderer, this.camera);
      this.renderer.render(this.scene, this.camera);
    }
    this.scheduleNextFrame(false);
  };

  private updateSkyAndWeather(dt: number): void {
    if (this.settings.timeMode === 'auto' && this.phase === 'playing') {
      this.timeOfDayHours = (this.timeOfDayHours + dt * 0.085) % 24;
    }

    const h = this.timeOfDayHours;
    // Day sun elevation curve: peaks at 12..14h (~48deg), low at dawn (6h) / dusk (18h), below horizon at night
    const solarAngle = ((h - 6) / 12) * Math.PI; // 0 at 6am, PI/2 at noon, PI at 6pm
    const rawElevDeg = Math.sin(solarAngle) * 52;
    const sunElevDeg = Math.max(-8, rawElevDeg);
    const phi = THREE.MathUtils.degToRad(90 - Math.max(1.2, sunElevDeg));
    const theta = THREE.MathUtils.degToRad(175 + Math.cos(solarAngle) * 35);
    _v1.setFromSphericalCoords(1, phi, theta);

    const skyU = this.sky.material.uniforms;
    skyU.sunPosition.value.copy(_v1);

    const isNight = rawElevDeg < 1.5;
    const isDusk = rawElevDeg >= 1.5 && rawElevDeg < 14;
    const isRain = this.settings.weather === 'rain';
    const isOvercast = this.settings.weather === 'overcast';

    skyU.turbidity.value = isRain ? 18 : isOvercast ? 14 : 10;
    skyU.rayleigh.value = isNight ? 0.6 : isDusk ? 2.8 : 1.5;

    const bgCol = this.scene.background as THREE.Color;
    if (isNight) {
      _skyColor.setHex(0x0b1020);
      _skyZenithColor.setHex(0x060b18);
      _skyHorizonColor.setHex(0x162238);
      this.sunLight.intensity = 0.35;
      this.sunLight.color.setHex(0x93c5fd);
      this.hemiLight.intensity = 0.42;
      this.rimLight.intensity = 0.85;
    } else if (isDusk) {
      _skyColor.setHex(0x281e2c);
      _skyZenithColor.setHex(0x2b2448);
      _skyHorizonColor.setHex(0xd97736);
      this.sunLight.intensity = isRain ? 0.85 : 1.5;
      this.sunLight.color.setHex(0xffc98b);
      this.hemiLight.intensity = 0.48;
      this.rimLight.intensity = 0.65;
    } else {
      _skyColor.setHex(0x6088b5);
      _skyZenithColor.setHex(0x255794);
      _skyHorizonColor.setHex(0x8bb3d9);
      this.sunLight.intensity = isRain ? 0.95 : isOvercast ? 1.15 : 1.85;
      this.sunLight.color.setHex(0xfff5e4);
      this.hemiLight.intensity = 0.65;
      this.rimLight.intensity = 0.38;
    }

    if (isRain) {
      _lerpTargetColor.setHex(0x162032);
      _fogColor.copy(_skyColor).lerp(_lerpTargetColor, 0.45);
      _skyZenithColor.lerp(_lerpTargetColor, 0.58);
      _skyHorizonColor.lerp(_lerpTargetColor, 0.55);
      bgCol.copy(_fogColor);
      (this.scene.fog as THREE.FogExp2).color.copy(_fogColor);
      (this.scene.fog as THREE.FogExp2).density = 0.0048;
    } else if (isOvercast) {
      _lerpTargetColor.setHex(0x334155);
      _fogColor.copy(_skyColor).lerp(_lerpTargetColor, 0.32);
      _skyZenithColor.lerp(_lerpTargetColor, 0.42);
      _skyHorizonColor.lerp(_lerpTargetColor, 0.38);
      bgCol.copy(_fogColor);
      (this.scene.fog as THREE.FogExp2).color.copy(_fogColor);
      (this.scene.fog as THREE.FogExp2).density = 0.0032;
    } else {
      bgCol.copy(_skyColor);
      (this.scene.fog as THREE.FogExp2).color.copy(_skyColor);
      (this.scene.fog as THREE.FogExp2).density = isNight ? 0.0021 : 0.0012;
    }

    if (this.worldStreamer) {
      const sx = this.phase === 'playing' ? this.px : 0;
      const sz = this.phase === 'playing' ? this.pz : 14;
      if (this.worldStreamer.update(sx, sz, 2)) {
        this.syncRaycastObstacles();
      }
    }

    // Texel-snapped player-tracking directional shadow frustum (fixes 75m origin drop-off & eliminates shadow shimmer)
    const focusX = this.phase === 'playing' ? this.px : this.camTarget.x;
    const focusZ = this.phase === 'playing' ? this.pz : this.camTarget.z;
    const texelSize = (SUN_SHADOW_FRUSTUM_HALF * 2) / SUN_SHADOW_MAP_SIZE;
    const snapX = Math.round(focusX / texelSize) * texelSize;
    const snapZ = Math.round(focusZ / texelSize) * texelSize;
    this.sunLight.target.position.set(snapX, 0, snapZ);
    this.sunLight.position.set(
      snapX + _v1.x * 75,
      Math.max(12, _v1.y * 85),
      snapZ + _v1.z * 75,
    );
    _sunDirVec.copy(this.sunLight.position).sub(this.sunLight.target.position).normalize();

    const lampGlow = isNight ? 2.4 : isDusk || isRain ? 1.5 : 0.25;
    for (const lm of this.streetLampMats) {
      lm.emissiveIntensity = lampGlow;
    }
    for (const v of this.vehicles) {
      v.rig.headlightMat.emissiveIntensity = isNight ? 3.8 : 1.8;
    }

    // Wet Rainy Asphalt Specular Reflection
    const targetRough = isRain ? 0.22 : 0.72;
    const targetMetal = isRain ? 0.38 : 0.12;
    for (const rm of this.wetRoadMats) {
      rm.roughness = targetRough;
      rm.metalness = targetMetal;
    }

    // Traffic Lights Cycle (14s cycle: NS green 6s, NS amber 1s, EW green 6s, EW amber 1s)
    const tlPhase = this.elapsed % 14;
    for (const tl of this.trafficLights) {
      const isNs = tl.axis === 'ns';
      const activeWindow = isNs ? tlPhase < 7 : tlPhase >= 7;
      const localT = isNs ? tlPhase : tlPhase - 7;
      const greenOn = activeWindow && localT < 5.6;
      const amberOn = activeWindow && localT >= 5.6;
      const redOn = !activeWindow;
      tl.greenMat.emissiveIntensity = greenOn ? 2.6 : 0.12;
      tl.amberMat.emissiveIntensity = amberOn ? 2.6 : 0.12;
      tl.redMat.emissiveIntensity = redOn ? 2.6 : 0.12;
    }

    // Rain Streak Particles around Player/Camera
    this.rainMesh.visible = isRain;
    if (isRain && dt > 0) {
      const cx = this.px;
      const cz = this.pz;
      for (let i = 0; i < RAIN_COUNT; i++) {
        let rx = this.rainPositions[i * 3];
        let ry = this.rainPositions[i * 3 + 1];
        let rz = this.rainPositions[i * 3 + 2];
        ry -= 34 * dt;
        rx -= 3.5 * dt;
        if (ry < 0) {
          ry = 22 + Math.random() * 6;
          rx = (Math.random() - 0.5) * 60;
          rz = (Math.random() - 0.5) * 60;
        }
        this.rainPositions[i * 3] = rx;
        this.rainPositions[i * 3 + 1] = ry;
        this.rainPositions[i * 3 + 2] = rz;
        _v1.set(cx + rx, ry, cz + rz);
        _euler.set(0, 0, -0.1);
        _quat.setFromEuler(_euler);
        _scaleVec.set(1, 1, 1);
        _mat4.compose(_v1, _quat, _scaleVec);
        this.rainMesh.setMatrixAt(i, _mat4);
      }
      this.rainMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private updateWaterAndLandmarks(dt: number): void {
    this.waterTex.offset.y -= dt * 0.038;
    this.tajHalo.rotation.z += dt * 0.55;
    for (const diya of this.gangaDiyas) {
      const phase = (diya.userData.phase as number) || 0;
      diya.position.y = (diya.userData.baseY as number) + Math.sin(this.elapsed * 2.2 + phase) * 0.06;
    }
    for (const boat of this.dalBoats) {
      const phase = (boat.userData.phase as number) || 0;
      boat.position.y = 0.2 + Math.sin(this.elapsed * 1.8 + phase) * 0.04;
      boat.rotation.z = Math.sin(this.elapsed * 1.3 + phase) * 0.025;
    }

    // Dynamic wakes for player, skimming/wading vehicles, and Dal Lake boats
    const pWater = getWaterSampleAt(this.px, this.pz);
    const pSpeed = Math.hypot(this.pvx, this.pvz);
    if (pWater.inWater && this.py <= pWater.surfaceY + 0.65) {
      this.waterWakes[0].x = this.px;
      this.waterWakes[0].z = this.pz;
      this.waterWakes[0].intensity = Math.min(1, 0.35 + pSpeed * 0.12);
      this.waterWakes[0].radius = 1.4;
    } else {
      this.waterWakes[0].intensity = 0;
    }

    if (this.activeVehicle) {
      const vp = this.activeVehicle.phys;
      const vWater = getWaterSampleAt(vp.x, vp.z);
      const lowHover = vp.y <= (vWater.inWater ? vWater.surfaceY + 3.0 : 2.0);
      if (vWater.inWater && lowHover) {
        this.waterWakes[1].x = vp.x;
        this.waterWakes[1].z = vp.z;
        this.waterWakes[1].intensity = Math.min(1, 0.45 + Math.abs(vp.speed) * 0.08);
        this.waterWakes[1].radius = 2.6;
      } else {
        this.waterWakes[1].intensity = 0;
      }
    } else {
      this.waterWakes[1].intensity = 0;
    }

    for (let b = 0; b < 2; b++) {
      const boat = this.dalBoats[b];
      if (boat) {
        this.waterWakes[2 + b].x = -40 + boat.position.x;
        this.waterWakes[2 + b].z = 44 + boat.position.z;
        this.waterWakes[2 + b].intensity = 0.32;
        this.waterWakes[2 + b].radius = 1.35;
      } else {
        this.waterWakes[2 + b].intensity = 0;
      }
    }

    const fog = this.scene.fog as THREE.FogExp2;
    const rainIntensity =
      this.settings.weather === 'rain' ? 1.0 : this.settings.weather === 'overcast' ? 0.18 : 0.0;
    const isNight = this.timeOfDayHours < 6.0 || this.timeOfDayHours > 18.8;
    this.waterSystem?.update({
      time: this.elapsed,
      sunDir: _sunDirVec,
      sunColor: this.sunLight.color,
      skyZenith: _skyZenithColor,
      skyHorizon: _skyHorizonColor,
      fogColor: fog.color,
      fogDensity: fog.density,
      rainIntensity,
      isNight,
      wakes: this.waterWakes,
    });

    if (this.phase === 'playing') {
      const gangaDx = Math.max(0, Math.abs(this.px - 89) - 19);
      const gangaDz = Math.max(0, Math.abs(this.pz) - 915);
      const distGanga = Math.hypot(gangaDx, gangaDz);
      const dalDx = Math.max(0, Math.abs(this.px + 40) - 11);
      const dalDz = Math.max(0, Math.abs(this.pz - 44) - 9);
      const distDal = Math.hypot(dalDx, dalDz);
      const distPark = Math.max(0, Math.hypot(this.px - CENTRAL_PARK_ZONE.lakeX, this.pz - CENTRAL_PARK_ZONE.lakeZ) - CENTRAL_PARK_ZONE.lakeRadius);
      const hDx = Math.max(0, HARBOUR_BASIN.minX - this.px, this.px - HARBOUR_BASIN.maxX);
      const hDz = Math.max(0, HARBOUR_BASIN.minZ - this.pz, this.pz - HARBOUR_BASIN.maxZ);
      const distHarbour = Math.hypot(hDx, hDz);
      const nearestWaterDist = Math.min(distGanga, distDal, distPark, distHarbour);
      const prox = THREE.MathUtils.clamp(1 - nearestWaterDist / 42, 0, 1);
      this.audio.updateWaterAmbience(prox, this.inWater);
    } else {
      this.audio.updateWaterAmbience(0, false);
    }
  }

  private updateTitleTour(dt: number): void {
    this.chakraRing.rotation.z += dt * 0.45;
    this.updateSkyAndWeather(dt);
    this.updateWaterAndLandmarks(dt);
    this.updateTrafficVehicles(dt);
    this.updateCivilians(dt);
    this.updatePickupsVisual(dt);

    const orbitAngle = this.elapsed * 0.16;
    const radius = 38;
    this.camera.position.set(
      Math.sin(orbitAngle) * radius,
      15.5 + Math.sin(this.elapsed * 0.4) * 2.0,
      Math.cos(orbitAngle) * radius,
    );
    this.camera.lookAt(0, 5.5, -24);
  }

  private updatePlaying(dt: number): void {
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.updateParticles(dt);
      this.updateCamera(dt);
      return;
    }

    if (this.defeatDelayTimer > 0) {
      this.defeatDelayTimer -= dt;
      this.updateParticles(dt);
      this.updateCamera(dt);
      if (this.defeatDelayTimer <= 0) {
        this.outcome = 'defeat';
        this.audio.updateEngine(false, 0, false);
        this.audio.updatePoliceSiren(false, 0, false);
        this.audio.updateRainAmbience(false);
        this.setPhase('gameover');
        this.emitHud();
      }
      return;
    }

    this.chakraRing.rotation.z += dt * 0.65;
    this.updateSkyAndWeather(dt);
    this.updateWaterAndLandmarks(dt);
    this.updateVenuesAndDoors(dt);
    this.updateDestructibles(dt);

    this.updateBeaconVisual();
    if (this.beaconGroup.visible) {
      this.beaconBeam.rotation.y += dt * 1.4;
      if (this.beaconAirArrow) {
        this.beaconAirArrow.rotation.y += dt * 2.4;
        const pulseScale = this.beaconTargetIsAirborne ? 1.25 + Math.sin(this.elapsed * 6) * 0.14 : 1.0;
        this.beaconAirArrow.scale.setScalar(pulseScale);
        this.beaconAirArrow.position.y = 3.0 + Math.sin(this.elapsed * 4.5) * 0.45;
      }
    }

    // Ambient blinking on Player & Story NPCs
    this.blinkTimer -= dt;
    const blinkClosed = this.blinkTimer < 0.11;
    if (this.blinkTimer <= 0) this.blinkTimer = 2.6 + Math.random() * 2.2;
    for (const lid of this.playerRig.eyelids) lid.scale.y = blinkClosed ? 2.8 : 1;
    for (const lid of this.kiranRig.eyelids) lid.scale.y = blinkClosed ? 2.8 : 1;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastMessage = null;
    }

    if (this.input.justPressed.has('KeyE')) {
      this.triggerInteractAction();
    }

    if (this.activeVenue || this.externalModalOpen) {
      this.input.justPressed.clear();
      this.audio.updateEngine(false, 0, false);
      this.audio.updatePoliceSiren(false, dt, false);
      this.updateCamera(dt);
      return;
    }

    const lookDelta = this.input.consumeLookDelta();
    if (lookDelta.dx !== 0 || lookDelta.dy !== 0) {
      const isFlying = Boolean(this.activeVehicle && this.activeVehicle.phys.flightMode !== 'ground');
      const nextLook = applyMouseLookDelta(
        this.camYaw,
        this.camPitch,
        lookDelta.dx,
        lookDelta.dy,
        this.settings.mouseSensitivity,
        this.cameraMode,
        Boolean(this.activeVehicle),
        isFlying,
      );
      this.camYaw = nextLook.yaw;
      this.camPitch = nextLook.pitch;
    }

    if (this.input.justPressed.has('KeyF') && !this.interactionState.active && this.arrestStage !== 'busted') {
      this.toggleVehicleBoarding();
    }
    if (this.input.justPressed.has('KeyG') && this.activeVehicle && this.arrestStage !== 'busted') {
      this.triggerFlightToggleAction();
    }
    if (this.input.justPressed.has('KeyH') && this.activeVehicle) {
      this.triggerHoverToggleAction();
    }
    if (this.input.justPressed.has('KeyL') && this.activeVehicle) {
      if (this.activeVehicle.phys.flightMode !== 'ground') {
        this.activeVehicle.phys.flightMode = 'landing';
        this.showToast(`${this.activeVehicle.name} · Auto-Landing`);
      }
    }
    if (
      !this.interactionState.active &&
      this.arrestStage !== 'busted' &&
      (this.input.isMouseFiring ||
        this.input.virtualFire ||
        this.input.justPressed.has('KeyJ') ||
        this.input.keys.has('KeyJ'))
    ) {
      this.firePlayerPulse();
    }
    if (this.input.justPressed.has('Space') && !this.activeVehicle && this.arrestStage !== 'busted') {
      if (this.interactionState.active) {
        if (this.interactionState.active.target.cancellable) {
          this.interactionState = requestCancelActiveInteraction(this.interactionState);
        }
      } else {
        this.jumpBufferTimer = 0.12;
        this.crouching = false;
      }
    }

    if (this.input.keys.has('KeyQ')) {
      this.camYaw = normalizeAngleRad(this.camYaw + dt * 1.9);
    }

    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.rollCooldown = Math.max(0, this.rollCooldown - dt);
    this.punchTimer = Math.max(0, this.punchTimer - dt);
    this.meleeCombo = tickMeleeComboState(this.meleeCombo, dt);
    this.weaponRecoil = Math.max(0, this.weaponRecoil - dt * 5.2);
    this.aimPoseTimer = Math.max(0, this.aimPoseTimer - dt);
    this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
    this.climbTimer = Math.max(0, this.climbTimer - dt);
    if (this.climbTimer <= 0) this.climbing = false;
    if (this.vaultAlarmDelay > 0) this.vaultAlarmDelay = Math.max(0, this.vaultAlarmDelay - dt);

    this.hunger = Math.max(0, this.hunger - dt * (this.sprinting ? 0.55 : 0.12));

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) {
        this.playerRig.muzzleFlash.visible = false;
      }
    }
    if (this.policeState.timeSinceOffense > 4.5 && this.shield < this.maxShield) {
      this.shield = Math.min(this.maxShield, this.shield + dt * 12);
    }

    // Stealth & Cover Evaluation + Progressive Line-of-Sight Police Simulation
    const stealthEval = this.computeCurrentStealthStatus();
    const anyPoliceHasVisual = this.checkAnyPoliceVisualContact(
      stealthEval.detectionMult,
      stealthEval.hideAirUnits,
    );
    const prevStars = this.policeState.stars;
    const prevStage = this.policeState.stage;
    const prevWithdrawing = this.policeState.withdrawing;
    this.policeState = stepProgressivePoliceState(
      this.policeState,
      dt,
      this.px,
      this.py,
      this.pz,
      anyPoliceHasVisual,
      this.crouching,
      { decayMultiplier: stealthEval.decayMultiplier },
    );

    if (prevStars > 0 && this.policeState.stars === 0) {
      this.beginPoliceWithdrawal();
      this.showToast('Police Search Called Off · Units Withdrawing');
    } else if (this.policeState.withdrawing && !prevWithdrawing) {
      this.beginPoliceWithdrawal();
      this.showToast('Police Lost the Trail · Patrols Pulling Back');
    } else if (prevStage === 'pursuit' && this.policeState.stage === 'searching') {
      this.showToast('Line of Sight Broken! Hide or Leave the Search Zone');
    }

    this.managePoliceDispatch();
    this.manageRogueEnforcers();
    this.audio.updatePoliceSiren(
      this.policeState.stars > 0 && !this.policeState.withdrawing,
      dt,
      this.policeState.stage === 'searching',
    );

    if (this.arrestStage === 'busted') {
      this.pvx = 0;
      this.pvz = 0;
      this.sprinting = false;
      this.rollTimer = 0;
      if (!this.activeVehicle) {
        this.animateHumanoidRig(this.playerRig, {
          speed: 0,
          maxSpeed: 9.4,
          walkCycle: this.walkDist,
          grounded: true,
          elapsed: this.elapsed,
          weapon: 'fists',
          aimBlend: 0,
          punchTimer: 0,
          punchSide: 1,
          moveLocalX: 0,
          moveLocalZ: 0,
          surrendering: true,
        });
        this.playerRig.root.position.set(this.px, this.py, this.pz);
      }
    } else if (this.activeVehicle) {
      this.updateDriving(dt);
    } else if (this.interactionState.active) {
      this.updatePlayerInteraction(dt);
    } else {
      const idleStep = stepInteraction(
        this.interactionState,
        dt,
        this.px,
        this.py,
        this.pz,
        this.pHeading,
      );
      this.interactionState = idleStep.state;
      this.updateOnFoot(dt);
    }

    this.updateArrestAndPrison(dt);
    this.updateTrafficVehicles(dt);
    this.updatePoliceVehicles(dt);
    this.resolveGroundVehicleCollisions();
    this.updateCivilians(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);
    this.checkStoryMissionProgress();
    this.updateCamera(dt);

    this.input.justPressed.clear();

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.1) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private checkAnyPoliceVisualContact(detectionMult = 1.0, hideAirUnits = false): boolean {
    if (this.policeState.stars <= 0 || this.prisonState.detained) return false;
    const maxSight = (this.crouching ? 26 : 44) * detectionMult;

    for (const v of this.vehicles) {
      if (!v.isPolice || v.occupiedByPlayer || v.phys.wrecked || v.withdrawing) continue;
      if (v.isPoliceAir && hideAirUnits) continue;
      const dist = distance3D(v.phys.x, v.phys.y, v.phys.z, this.px, this.py, this.pz);
      if (dist <= maxSight + 8) {
        if (
          hasLineOfSight2DGrid(
            v.phys.x,
            v.phys.z,
            this.px,
            this.pz,
            STATIC_COLLIDER_GRID,
            this.dynamicColliders,
            v.phys.y + 1.4,
            this.py + 1.4,
          )
        ) {
          this.policeState.flaggedVehicleId = this.activeVehicle?.id ?? null;
          this.policeState.flaggedOutfitIndex = this.currentOutfitIndex;
          return true;
        }
      }
    }
    for (const e of this.enemies) {
      if (e.kind !== 'police' || e.state === 'ko' || e.withdrawing) continue;
      const dist = distance3D(e.x, e.y, e.z, this.px, this.py, this.pz);
      if (dist <= maxSight) {
        if (
          hasLineOfSight2DGrid(
            e.x,
            e.z,
            this.px,
            this.pz,
            STATIC_COLLIDER_GRID,
            this.dynamicColliders,
            e.y + 1.6,
            this.py + 1.5,
          )
        ) {
          this.policeState.flaggedVehicleId = this.activeVehicle?.id ?? null;
          this.policeState.flaggedOutfitIndex = this.currentOutfitIndex;
          return true;
        }
      }
    }
    return false;
  }

  private isFightingEnemies(aimPoint?: THREE.Vector3): boolean {
    const recentEnemyCombat = this.elapsed - this.lastEnemyCombatAt < 7.0;
    let fightingHostileEnemies = false;
    let aimingAtHostileEnemy = false;

    for (const e of this.enemies) {
      if (e.state === 'ko' || e.kind === 'police') continue;
      const dist = distance3D(this.px, this.py, this.pz, e.x, e.y, e.z);
      if (dist <= 75) {
        fightingHostileEnemies = true;
        break;
      }
      if (aimPoint && distance3D(aimPoint.x, aimPoint.y, aimPoint.z, e.x, e.y + 1.0, e.z) <= 10) {
        aimingAtHostileEnemy = true;
        break;
      }
    }

    if (!fightingHostileEnemies) {
      const m = getMissionByIndex(this.missionIndex);
      const step = m.steps[this.missionStepIndex];
      if (step?.action === 'destroy_targets') {
        fightingHostileEnemies = true;
      }
    }

    return shouldSuppressWeaponFireCrime({
      fightingHostileEnemies,
      recentEnemyCombat,
      aimingAtHostileEnemy,
      hittingPoliceOrCivilian: false,
    });
  }

  private reportCrime(
    severity: CrimeSeverity,
    cx: number,
    cy: number,
    cz: number,
    toast?: string,
  ): void {
    const prevStars = this.policeState.stars;
    const nearbyCopOrCar =
      this.vehicles.some((v) => v.isPolice && !v.occupiedByPlayer && Math.hypot(v.phys.x - cx, v.phys.z - cz) < 34) ||
      this.enemies.some((e) => e.kind === 'police' && e.state !== 'ko' && Math.hypot(e.x - cx, e.z - cz) < 28);

    this.policeState = registerCrimeOffense(
      this.policeState,
      severity,
      cx,
      cy,
      cz,
      nearbyCopOrCar,
    );

    // Alert nearby civilians to become witnesses (3.2s reporting timer) with remembered crime coords
    let triggeredWitness = false;
    for (const c of this.civilians) {
      if (c.koTimer > 0 || c.witnessReported) continue;
      const d = Math.hypot(c.x - cx, c.z - cz);
      if (d < 26 && hasLineOfSight2DGrid(c.x, c.z, cx, cz, STATIC_COLLIDER_GRID, this.dynamicColliders)) {
        if (c.witnessTimer <= 0) {
          c.witnessTimer = 3.2;
          c.fleeTimer = 5.0;
          c.witnessCrimeX = cx;
          c.witnessCrimeY = cy;
          c.witnessCrimeZ = cz;
          triggeredWitness = true;
        }
      }
    }

    if (this.policeState.stars > prevStars) {
      this.audio.playAlert();
      this.showToast(toast || `Wanted Level ${this.policeState.stars} · Surya Police Investigating!`);
    } else if (severity === 'minor' && this.policeState.stars === 0) {
      this.showToast(
        triggeredWitness
          ? 'Civilian Witness Alerted! Leave Area or Stop Report'
          : 'Suspicious Activity · Keep Low Profile',
      );
    } else if (toast) {
      this.showToast(toast);
    }
  }

  private toggleVehicleBoarding(): void {
    this.surrendering = false;
    if (this.activeVehicle) {
      const v = this.activeVehicle;
      v.occupiedByPlayer = false;
      this.activeVehicle = null;
      this.audio.updateEngine(false, 0, false);

      const exitX = v.phys.x - Math.cos(v.phys.heading) * 2.6;
      const exitZ = v.phys.z + Math.sin(v.phys.heading) * 2.6;
      const safe = resolveCircleAabbCollision(exitX, exitZ, 0.7, this.getActiveColliders(), this.openDoorIds);
      this.px = safe.x;
      this.pz = safe.z;
      this.py = Math.max(groundHeightAt(this.px, this.pz), v.phys.y);
      this.pvy = 0;
      this.pGrounded = this.py <= groundHeightAt(this.px, this.pz) + 0.1;
      this.pHeading = v.phys.heading;
      this.playerRig.root.visible = true;
      this.playerRig.headPivot.visible = this.cameraMode !== 'first_person';
      this.playerRig.root.position.set(this.px, this.py, this.pz);
      this.showToast(`Exited ${v.name}`);
      this.emitHud();
      return;
    }

    let closest: VehicleEntity | null = null;
    let minD = 5.2;
    for (const v of this.vehicles) {
      if (v.phys.wrecked) continue;
      const d = Math.hypot(v.phys.x - this.px, v.phys.z - this.pz);
      if (d < minD) {
        minD = d;
        closest = v;
      }
    }

    if (closest) {
      const wasPolice = Boolean(closest.isPolice);
      const wasOccupiedTraffic = closest.trafficRadius !== undefined || wasPolice;
      closest.occupiedByPlayer = true;
      closest.trafficRadius = undefined;
      closest.isPolice = false;
      closest.isPoliceAir = false;
      closest.withdrawing = false;
      closest.rig.driverGroup.visible = false;
      this.activeVehicle = closest;
      this.crouching = false;
      this.playerRig.root.visible = false;
      if (this.cameraMode === 'first_person') {
        this.camYaw = normalizeAngleRad(closest.phys.heading + Math.PI);
        this.camPitch = 0.04;
      }
      this.audio.playDash();
      if (wasOccupiedTraffic) {
        this.reportCrime('minor', closest.phys.x, closest.phys.y, closest.phys.z, 'Vehicle Hijacked!');
      } else if (this.policeState.stars > 0 && !this.policeState.hasVisualContact && !wasPolice) {
        const sw = notifyVehicleOrOutfitSwitch(this.policeState, { newVehicleId: closest.id });
        this.policeState = sw.next;
        if (sw.triggered) {
          this.showToast('Swapped Vehicle Unseen · Police Trail Weakened!');
        } else {
          this.showToast(`${closest.name} · [G] Toggle Flight · [V] Cockpit · [LMB] Cannon`);
        }
      } else {
        this.showToast(`${closest.name} · [G] Toggle Flight · [V] Cockpit · [LMB] Cannon`);
      }
      this.emitHud();
    }
  }

  private findNearbyInteractPrompt(): PromptContext | null {
    if (this.interactionState.active) {
      if (this.interactionState.active.target.cancellable && this.interactionState.active.phase === 'active') {
        return {
          kind: 'interactable',
          id: this.interactionState.active.target.id,
          label: 'Stand Up / Exit',
          interactKind: this.interactionState.active.target.kind,
        };
      }
      return null;
    }

    if (this.activeVehicle) {
      for (const st of SERVICE_STATIONS) {
        const dSt = Math.hypot(this.px - st.x, this.pz - st.z);
        if (dSt <= st.radius) {
          return {
            kind: 'service_station',
            id: st.id,
            label:
              st.kind === 'garage'
                ? `${st.name} · Tune & Repair (₹150)`
                : `${st.name} · Refuel & Repair (₹75)`,
            serviceKind: st.kind,
          };
        }
      }
      return null;
    }

    // Kiran Rao contact interaction
    const dKiran = Math.hypot(this.px - STORY_NPCS.kiran.x, this.pz - STORY_NPCS.kiran.z);
    if (dKiran <= 3.6 && this.py < 2.5) {
      return {
        kind: 'contact',
        id: 'kiran',
        label: 'Talk to Kiran Rao',
      };
    }

    // Syndicate Vault interaction
    const m = getMissionByIndex(this.missionIndex);
    const step = m.steps[this.missionStepIndex];
    if (step?.action === 'steal_vault_ledger' && this.py < 2.5) {
      const dVault = Math.hypot(this.px - VAULT_LOCATION.x, this.pz - VAULT_LOCATION.z);
      if (dVault <= 3.8) {
        return {
          kind: 'vault',
          id: 'syndicate_vault',
          label: 'Crack Syndicate Courier Vault',
        };
      }
    }

    // Physical World & Venue Interactables (gym, food, bed, chairs, ATM, elevator, shower, wardrobe, etc.)
    const closestInteractable = findClosestInteractable(
      this.px,
      this.py,
      this.pz,
      this.getAllInteractables(),
      this.interactionState.cooldowns,
    );
    if (closestInteractable) {
      return {
        kind: 'interactable',
        id: closestInteractable.id,
        label: closestInteractable.label,
        interactKind: closestInteractable.kind,
        costCredits: closestInteractable.costCredits,
      };
    }

    for (const vr of this.venues) {
      const v = vr.instance.def;
      const doorDist = Math.hypot(this.px - v.doorCenterX, this.pz - v.doorCenterZ);
      const isOpen = vr.targetOpen > 0.5;
      if (doorDist <= 3.35 && this.py < 2.5 && (this.interactionState.cooldowns[`door_${v.id}`] ?? 0) <= 0) {
        return {
          kind: 'door',
          id: v.id,
          label: isOpen ? `Close ${v.name} Door` : `Open ${v.name} Door`,
          isOpen,
        };
      }
    }

    for (const st of SERVICE_STATIONS) {
      const dSt = Math.hypot(this.px - st.x, this.pz - st.z);
      if (dSt <= st.radius && this.py < 2.5) {
        return {
          kind: 'service_station',
          id: st.id,
          label:
            st.kind === 'garage'
              ? `${st.name} · Tune & Repair (₹150)`
              : `${st.name} · Refuel & Repair (₹75)`,
          serviceKind: st.kind,
        };
      }
    }
    return null;
  }

  private updatePlayerInteraction(dt: number): void {
    const activeBefore = this.interactionState.active;
    if (!activeBefore) return;

    // Allow cancelling indefinite sitting / terminal poses via movement input
    if (activeBefore.target.cancellable && activeBefore.phase === 'active' && activeBefore.elapsedActive > 0.35) {
      const moveHeld =
        this.input.keys.has('KeyW') ||
        this.input.keys.has('KeyS') ||
        this.input.keys.has('KeyA') ||
        this.input.keys.has('KeyD') ||
        this.input.keys.has('ArrowUp') ||
        this.input.keys.has('ArrowDown') ||
        Math.hypot(this.input.virtualMoveX, this.input.virtualMoveY) > 0.45;
      if (moveHeld) {
        this.interactionState = requestCancelActiveInteraction(this.interactionState);
      }
    }

    const res = stepInteraction(
      this.interactionState,
      dt,
      this.px,
      this.py,
      this.pz,
      this.pHeading,
    );
    this.interactionState = res.state;
    this.px = res.px;
    this.py = res.py;
    this.pz = res.pz;
    this.pHeading = res.heading;
    this.walkDist += res.walkCycleDelta;

    const currentActive = this.interactionState.active;
    const t = currentActive?.target ?? activeBefore.target;

    // Sync moving elevator cabin + player altitude during active ride
    if (t.kind === 'elevator' && currentActive?.phase === 'active') {
      const elev = this.elevatorRuntimes.find((e) => e.spec.id === t.elevatorId);
      if (elev) {
        const u = Math.min(1, currentActive.elapsedActive / Math.max(0.4, currentActive.totalDuration));
        const smooth = u * u * (3 - 2 * u);
        const startY = t.elevatorTargetFloor === 'top' ? elev.spec.groundY : elev.spec.roofY;
        const endY = t.elevatorTargetFloor === 'top' ? elev.spec.roofY : elev.spec.groundY;
        elev.currentY = startY + (endY - startY) * smooth;
        elev.cabinGroup.position.y = elev.currentY;
        this.py = elev.currentY;
      }
    }

    // Handle procedural animation events (audio + particles + dynamic door swing)
    for (const ev of res.events) {
      if (ev === 'rep') this.audio.playPunch(true);
      else if (ev === 'step') this.audio.playFootstep(true);
      else if (ev === 'bite' || ev === 'sip') this.audio.playPickup(1);
      else if (ev === 'weld') {
        this.audio.playLaser(1.25);
        this.spawnBurst(
          this.px + Math.sin(this.pHeading) * 0.9,
          this.py + 1.15,
          this.pz + Math.cos(this.pHeading) * 0.9,
          6,
          0xfbbf24,
          4.2,
        );
      } else if (ev === 'spray') {
        this.spawnBurst(this.px, this.py + 2.2, this.pz, 5, 0x7dd3fc, 2.2);
      } else if (ev === 'key') {
        this.audio.playFootstep(false);
      } else if (ev === 'ring') {
        this.audio.playAlert();
      } else if (ev === 'door' && t.venueId) {
        const vr = this.venues.find((v) => v.instance.def.id === t.venueId);
        if (vr) {
          vr.targetOpen = vr.targetOpen > 0.5 ? 0 : 1;
          this.audio.playDoor();
          this.showToast(
            vr.targetOpen > 0.5
              ? `Opened ${vr.instance.def.name} Door`
              : `Closed ${vr.instance.def.name} Door`,
          );
        }
      } else if (ev === 'chime') {
        this.audio.playPickup(0);
      }
    }

    const activePhase = currentActive?.phase ?? 'exiting';
    const pose = evaluateInteractionPose(
      t.kind,
      activePhase,
      currentActive?.phaseTimer ?? 0,
      currentActive?.totalDuration ?? t.durationSec,
    );

    if (activePhase === 'approaching') {
      this.animateHumanoidRig(this.playerRig, {
        speed: res.isMoving ? 3.8 : 0,
        maxSpeed: 9.4,
        walkCycle: this.walkDist,
        grounded: true,
        elapsed: this.elapsed,
        weapon: 'fists',
        aimBlend: 0,
        punchTimer: 0,
        punchSide: 1,
        moveLocalX: 0,
        moveLocalZ: 1,
      });
      setRigInteractionProp(this.playerRig, 'none', this.activeWeapon);
    } else {
      const rig = this.playerRig;
      rig.pelvisGroup.position.y = pose.pelvisY;
      rig.pelvisGroup.rotation.set(pose.pelvisRotX, pose.pelvisRotY, pose.pelvisRotZ);
      rig.torsoPivot.rotation.set(pose.torsoRotX, pose.torsoRotY, pose.torsoRotZ);
      rig.headPivot.rotation.set(pose.headRotX, pose.headRotY, pose.headRotZ);
      rig.leftArm.rotation.set(...pose.leftArmRot);
      rig.leftElbow.rotation.set(...pose.leftElbowRot);
      rig.rightArm.rotation.set(...pose.rightArmRot);
      rig.rightElbow.rotation.set(...pose.rightElbowRot);
      rig.leftLeg.rotation.set(...pose.leftLegRot);
      rig.leftKnee.rotation.set(...pose.leftKneeRot);
      rig.rightLeg.rotation.set(...pose.rightLegRot);
      rig.rightKnee.rotation.set(...pose.rightKneeRot);
      setRigInteractionProp(rig, pose.handProp, this.activeWeapon);

      if (t.venueId) {
        const vr = this.venues.find((v) => v.instance.def.id === t.venueId);
        if (vr) {
          const inst = vr.instance;
          if (inst.benchBarGroup) {
            inst.benchBarGroup.position.y = 1.18 + pose.benchBarLift01 * 0.44;
          }
          if (inst.cableBarGroup) {
            inst.cableBarGroup.position.y = 2.1 - pose.cablePull01 * 0.72;
          }
          if (inst.cableStackGroup) {
            inst.cableStackGroup.position.y = 0.65 + pose.cablePull01 * 0.68;
          }
          if (inst.treadmillRoller) {
            inst.treadmillRoller.rotation.x += pose.treadmillBeltPhase * dt * 2.4;
          }
          if (inst.wardrobeLeftDoor) {
            inst.wardrobeLeftDoor.rotation.y = -pose.wardrobeOpen01 * 1.45;
          }
          if (inst.wardrobeRightDoor) {
            inst.wardrobeRightDoor.rotation.y = pose.wardrobeOpen01 * 1.45;
          }
          if (inst.showerSprayGroup) {
            inst.showerSprayGroup.visible = pose.showerSprayActive;
            inst.showerSprayGroup.rotation.y += dt * 4.5;
          }
        }
      }
      if (pose.weldSparkActive && Math.random() < 0.25) {
        this.spawnBurst(
          this.px + Math.sin(this.pHeading) * 0.85,
          this.py + 1.1,
          this.pz + Math.cos(this.pHeading) * 0.85,
          2,
          0xfbbf24,
          3.2,
        );
      }
    }

    this.playerRig.pelvisGroup.scale.set(1, 1, 1);
    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.playerRig.root.rotation.y = this.pHeading;

    if (res.finishedTarget) {
      // Restore normal player weapon and pelvis transform cleanly on completion or cancel
      setRigInteractionProp(this.playerRig, 'none', this.activeWeapon);
      this.playerRig.pelvisGroup.rotation.set(0, 0, 0);
      this.playerRig.pelvisGroup.position.y = 0.91;
      for (const vr of this.venues) {
        if (vr.instance.showerSprayGroup) vr.instance.showerSprayGroup.visible = false;
        if (vr.instance.wardrobeLeftDoor) vr.instance.wardrobeLeftDoor.rotation.y = 0;
        if (vr.instance.wardrobeRightDoor) vr.instance.wardrobeRightDoor.rotation.y = 0;
        if (vr.instance.benchBarGroup) vr.instance.benchBarGroup.position.y = 1.18;
        if (vr.instance.cableBarGroup) vr.instance.cableBarGroup.position.y = 2.1;
        if (vr.instance.cableStackGroup) vr.instance.cableStackGroup.position.y = 0.65;
      }
      if (!res.wasCancelled) {
        this.applyInteractionCompletion(res.finishedTarget);
      } else {
        this.emitHud();
      }
    }
  }

  private applyInteractionCompletion(target: WorldInteractable): void {
    switch (target.kind) {
      case 'gym_dumbbells':
      case 'gym_barbell':
      case 'gym_bench_press':
      case 'gym_treadmill':
      case 'gym_machine':
        this.trainGymExercise(target.exerciseId ?? 'dumbbells_curls');
        break;
      case 'food_counter':
      case 'food_kitchen':
      case 'food_table':
        this.buyFoodItem(target.foodId ?? 'samosa_platter');
        break;
      case 'bed':
        this.timeOfDayHours = advanceClockHours(this.timeOfDayHours, 8);
        this.hp = this.maxHp;
        this.stamina = this.maxStamina;
        this.hunger = 100;
        this.shield = this.maxShield;
        this.policeState = createInitialPoliceState();
        this.clearPolicePursuit();
        this.audio.playPickup(3);
        this.spawnBurst(this.px, this.py + 1.4, this.pz, 14, 0x10b981, 4.2);
        this.showToast('Slept 8 Hours · Full Energy & Police Heat Cleared');
        this.emitHud();
        break;
      case 'atm':
        this.credits += 125;
        this.score += 50;
        this.audio.playPurchase();
        this.spawnBurst(this.px, this.py + 1.3, this.pz, 10, 0x34d399, 4.0);
        this.showToast('Cyber-ATM Withdrawal · +₹125');
        this.emitHud();
        break;
      case 'vending_machine':
        if (this.credits >= (target.costCredits ?? 25)) {
          this.credits -= target.costCredits ?? 25;
          this.hp = Math.min(this.maxHp, this.hp + 15);
          this.stamina = Math.min(this.maxStamina, this.stamina + 25);
          this.hunger = Math.min(100, this.hunger + 15);
          this.audio.playPurchase();
          this.spawnBurst(this.px, this.py + 1.3, this.pz, 8, 0x22d3ee, 3.5);
          this.showToast('Drank Bio-Nimbu · +15 HP & +25 Stamina');
          this.emitHud();
        }
        break;
      case 'shower':
        this.hp = Math.min(this.maxHp, this.hp + 20);
        this.stamina = Math.min(this.maxStamina, this.stamina + 40);
        this.policeState = {
          ...this.policeState,
          suspicion: Math.max(0, this.policeState.suspicion - 35),
        };
        this.audio.playPickup(2);
        this.spawnBurst(this.px, this.py + 1.5, this.pz, 12, 0x7dd3fc, 3.6);
        this.showToast('Refreshed from Shower · +20 HP & +40 Stamina');
        this.emitHud();
        break;
      case 'wardrobe': {
        this.currentOutfitIndex = (this.currentOutfitIndex + 1) % PLAYER_OUTFITS.length;
        const outfit = PLAYER_OUTFITS[this.currentOutfitIndex];
        applyPlayerOutfit(this.playerRig, outfit);
        this.policeState = {
          ...this.policeState,
          suspicion: Math.max(0, this.policeState.suspicion - 45),
        };
        const sw = notifyVehicleOrOutfitSwitch(this.policeState, {
          newOutfitIndex: this.currentOutfitIndex,
        });
        this.policeState = sw.next;
        this.audio.playPurchase();
        this.spawnBurst(this.px, this.py + 1.3, this.pz, 12, outfit.accent, 4.0);
        this.showToast(
          sw.triggered
            ? `Disguised as ${outfit.name} · Police Search Weakened!`
            : `Equipped Outfit: ${outfit.name}`,
        );
        this.emitHud();
        break;
      }
      case 'computer':
        this.credits += 150;
        this.score += 75;
        this.policeState = {
          ...this.policeState,
          suspicion: Math.max(0, this.policeState.suspicion - 25),
        };
        this.audio.playPurchase();
        this.spawnBurst(this.px, this.py + 1.3, this.pz, 10, 0x38bdf8, 3.8);
        this.showToast('Terminal Intel Decrypted · +₹150');
        this.emitHud();
        break;
      case 'telephone': {
        const hasNearbyRide = this.vehicles.some(
          (v) => !v.phys.wrecked && !v.isPolice && Math.hypot(v.phys.x - this.px, v.phys.z - this.pz) < 28,
        );
        if (!hasNearbyRide) {
          this.valetDeliveryCount += 1;
          const ang = this.pHeading;
          const spawnX = this.px + Math.sin(ang) * 8;
          const spawnZ = this.pz + Math.cos(ang) * 8;
          const safe = resolveCircleAabbCollisionGrid(spawnX, spawnZ, 2.2, STATIC_COLLIDER_GRID);
          this.spawnVehicle(
            `valet_${this.valetDeliveryCount}`,
            'Valet Garuda GT-2099',
            'interceptor',
            safe.x,
            safe.z,
            ang,
          );
          this.audio.playPurchase();
          this.spawnBurst(safe.x, groundHeightAt(safe.x, safe.z) + 1.2, safe.z, 12, 0x22d3ee, 4.5);
          this.showToast('Valet Delivered Garuda GT-2099 Nearby!');
        } else {
          this.shield = Math.min(this.maxShield, this.shield + 25);
          this.audio.playPickup(2);
          this.showToast('Kiran Rao: "GPS Intel Synced — Stay Sharp, Aarav." (+25 Shield)');
        }
        this.emitHud();
        break;
      }
      case 'shop_counter':
        this.activeVenue = 'weapon_shop';
        this.input.clearHeldInputs();
        this.input.releasePointerLock();
        this.audio.playPurchase();
        this.emitHud();
        break;
      case 'fuel_pump':
      case 'garage_equipment':
        this.performVehicleService(target.serviceKind === 'garage' ? 'garage' : 'fuel');
        break;
      case 'elevator': {
        const elev = this.elevatorRuntimes.find((e) => e.spec.id === target.elevatorId);
        if (elev) {
          const toTop = target.elevatorTargetFloor === 'top';
          elev.atTop = toTop;
          elev.currentY = toTop ? elev.spec.roofY : elev.spec.groundY;
          elev.cabinGroup.position.y = elev.currentY;
          this.py = elev.currentY;
          this.pGrounded = true;
          this.audio.playPickup(toTop ? 3 : 1);
          this.showToast(toTop ? `${elev.spec.label} · Arrived at Roof` : `${elev.spec.label} · Arrived at Ground`);
        }
        this.emitHud();
        break;
      }
      case 'prison_cot':
        this.timeOfDayHours = advanceClockHours(this.timeOfDayHours, 4);
        this.hp = this.maxHp;
        this.stamina = this.maxStamina;
        this.hunger = Math.max(this.hunger, 80);
        this.shield = this.maxShield;
        if (this.prisonState.detained) {
          this.prisonState = { ...this.prisonState, sentenceRemainingSec: 0 };
          this.unlockPrisonGate();
          this.restoreConfiscatedWeapons();
          this.showToast('Served Sentence on Cell Cot · South Gate Open!');
        } else {
          this.showToast('Rested on Cot · Full HP & Stamina Restored');
        }
        this.audio.playPickup(2);
        this.spawnBurst(this.px, this.py + 1.3, this.pz, 10, 0x10b981, 3.8);
        this.emitHud();
        break;
      case 'prison_terminal':
        if (this.prisonState.detained) {
          this.unlockPrisonGate();
          this.spawnBurst(this.px, this.py + 1.3, this.pz, 12, 0x22d3ee, 4.2);
          this.showToast('Warden Security Overridden · South Gate Open!');
        } else {
          this.credits += 100;
          this.audio.playPurchase();
          this.showToast('Extracted Warden Logs · +₹100');
        }
        this.emitHud();
        break;
      case 'prison_locker':
        if (this.prisonState.weaponsConfiscated || this.confiscatedWeapons.length > 0) {
          this.restoreConfiscatedWeapons();
          this.audio.playPurchase();
          this.spawnBurst(this.px, this.py + 1.3, this.pz, 10, 0xfbbf24, 4.0);
          this.showToast('Reclaimed Confiscated Weapons & Gear!');
        } else {
          this.showToast('Evidence Locker Empty · All Gear Equipped');
        }
        this.emitHud();
        break;
      case 'prison_bail':
        if (this.prisonState.detained && !this.prisonState.gateUnlocked) {
          this.payPrisonBailAction();
        } else {
          this.showToast('Bail Kiosk · No Active Detention Sentence');
          this.emitHud();
        }
        break;
      default:
        this.emitHud();
        break;
    }
  }

  private updateVenuesAndDoors(dt: number): void {
    for (const vr of this.venues) {
      const v = vr.instance.def;
      vr.openRatio = THREE.MathUtils.damp(vr.openRatio, vr.targetOpen, 9, dt);
      const swingDir = v.doorSide === 'south' ? 1 : -1;
      vr.instance.doorPivot.rotation.y = vr.openRatio * Math.PI * 0.58 * swingDir;
      if (vr.targetOpen > 0.5 || vr.openRatio > 0.25) {
        this.openDoorIds.add(v.id);
      } else {
        this.openDoorIds.delete(v.id);
      }
      for (const prop of vr.instance.animatedProps) {
        prop.rotation.z = Math.sin(this.elapsed * 2.1) * 0.09;
      }
    }
    if (this.prisonGateProp) {
      const targetGate = this.prisonState.gateUnlocked ? 1 : 0;
      this.prisonGateOpenRatio = THREE.MathUtils.damp(this.prisonGateOpenRatio, targetGate, 6, dt);
      this.prisonGateProp.gateLeaf.position.x = this.prisonGateOpenRatio * 3.85;
    }
  }

  private updateDestructibles(dt: number): void {
    let anyChanged = false;
    for (const d of this.destructibles) {
      if (d.knocked) {
        d.respawnTimer -= dt;
        d.vy -= 20 * dt;
        d.x += d.vx * dt;
        d.y = Math.max(groundHeightAt(d.x, d.z), d.y + d.vy * dt);
        d.z += d.vz * dt;
        if (d.y <= groundHeightAt(d.x, d.z) + 0.02) {
          d.vx *= Math.max(0, 1 - dt * 5);
          d.vz *= Math.max(0, 1 - dt * 5);
          d.vy = 0;
        }
        d.mesh.position.set(d.x, d.y, d.z);
        d.mesh.rotation.x = THREE.MathUtils.damp(d.mesh.rotation.x, d.rotX, 8, dt);
        d.mesh.rotation.z = THREE.MathUtils.damp(d.mesh.rotation.z, d.rotZ, 8, dt);
        if (d.respawnTimer <= 0) {
          d.knocked = false;
          d.mesh.visible = true;
          d.mesh.rotation.set(0, 0, 0);
          if (d.collider) {
            d.x = d.collider.x;
            d.z = d.collider.z;
          }
          d.y = groundHeightAt(d.x, d.z);
          d.mesh.position.set(d.x, d.y, d.z);
          anyChanged = true;
        }
      }
    }
    if (anyChanged) this.rebuildDynamicColliders();
  }

  private knockDestructible(d: DestructibleEntity, ix: number, iz: number): void {
    if (d.knocked) return;
    d.knocked = true;
    d.respawnTimer = 18;
    d.vx = ix;
    d.vy = 4.2;
    d.vz = iz;
    d.rotX = (Math.random() > 0.5 ? 1 : -1) * 1.45;
    d.rotZ = (Math.random() - 0.5) * 1.4;
    this.audio.playCollisionCrunch(0.65);
    this.spawnBurst(d.x, d.y + 0.6, d.z, 8, d.kind === 'crate' ? 0xd97706 : 0xf97316, 4.5);
    if (d.kind === 'crate') {
      d.mesh.visible = false;
    }
    this.rebuildDynamicColliders();
  }

  private computeAimTarget(out: THREE.Vector3): void {
    const ndc = this.input.getAimNdc();
    this.aimRaycaster.setFromCamera(_ndc2.set(ndc.x, ndc.y), this.camera);
    const orig = this.aimRaycaster.ray.origin;
    const dir = this.aimRaycaster.ray.direction;
    const planeY = this.py + 1.32;

    if (dir.y < -0.025) {
      const t = (planeY - orig.y) / dir.y;
      const dist = t > 2.0 ? Math.min(90, t) : 55;
      out.copy(orig).addScaledVector(dir, dist);
    } else {
      out.copy(orig).addScaledVector(dir, 68);
    }

    // Smart reticle aim assist onto ground AND airborne enemies / gunships
    let bestSq = 2.4 * 2.4;
    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      _v3.set(e.x, e.y + (e.kind === 'syndicate_gunship' ? 0.2 : 1.32), e.z);
      const fwdDist = (_v3.x - orig.x) * dir.x + (_v3.y - orig.y) * dir.y + (_v3.z - orig.z) * dir.z;
      if (fwdDist < 1.5) continue;
      const dSq = this.aimRaycaster.ray.distanceSqToPoint(_v3);
      if (dSq < bestSq) {
        bestSq = dSq;
        out.copy(_v3);
      }
    }
  }

  private animateHumanoidRig(
    rig: HumanoidRig,
    opts: {
      speed: number;
      maxSpeed: number;
      walkCycle: number;
      grounded: boolean;
      elapsed: number;
      weapon: WeaponId;
      aimBlend: number;
      punchTimer: number;
      punchSide: number;
      punchStage?: number;
      recoil?: number;
      rollProgress?: number;
      swimming?: boolean;
      moveLocalX: number;
      moveLocalZ: number;
      isShielded?: boolean;
      crouching?: boolean;
      climbing?: boolean;
      surrendering?: boolean;
    },
  ): void {
    const strideAmp = opts.grounded ? Math.min(1, opts.speed / Math.max(1, opts.maxSpeed)) : 0;
    const isMoving = strideAmp > 0.08;
    const breath = Math.sin(opts.elapsed * 2.4);
    const crouchDrop = opts.crouching ? 0.22 : 0;
    const recoil = opts.recoil ?? 0;

    if (opts.surrendering) {
      rig.pelvisGroup.position.y = 0.91 + breath * 0.01;
      rig.pelvisGroup.rotation.set(0, 0, 0);
      rig.torsoPivot.rotation.set(0.04, 0, 0);
      rig.headPivot.rotation.set(0.05, Math.sin(opts.elapsed * 1.4) * 0.12, 0);
      rig.leftLeg.rotation.set(0.04, 0, 0.06);
      rig.leftKnee.rotation.set(0.08, 0, 0);
      rig.rightLeg.rotation.set(-0.04, 0, -0.06);
      rig.rightKnee.rotation.set(0.08, 0, 0);
      rig.leftArm.rotation.set(-2.65, 0.15, 0.28);
      rig.leftElbow.rotation.set(-0.42, 0, 0);
      rig.rightArm.rotation.set(-2.65, -0.15, -0.28);
      rig.rightElbow.rotation.set(-0.42, 0, 0);
      return;
    }

    if (opts.rollProgress && opts.rollProgress > 0 && opts.rollProgress < 1) {
      const p = opts.rollProgress;
      const tuck = Math.sin(p * Math.PI);
      rig.pelvisGroup.position.y = 0.56 + (1 - tuck) * 0.25;
      rig.pelvisGroup.rotation.set(p * Math.PI * 2, 0, 0);
      rig.torsoPivot.rotation.set(0.75 * tuck, 0, 0);
      rig.headPivot.rotation.set(0.45 * tuck, 0, 0);
      rig.leftLeg.rotation.set(-1.35 * tuck, 0, 0.08);
      rig.leftKnee.rotation.set(2.05 * tuck, 0, 0);
      rig.rightLeg.rotation.set(-1.35 * tuck, 0, -0.08);
      rig.rightKnee.rotation.set(2.05 * tuck, 0, 0);
      rig.leftArm.rotation.set(-1.4 * tuck, 0, 0.35);
      rig.leftElbow.rotation.set(-1.6 * tuck, 0, 0);
      rig.rightArm.rotation.set(-1.4 * tuck, 0, -0.35);
      rig.rightElbow.rotation.set(-1.6 * tuck, 0, 0);
      return;
    }

    if (opts.climbing) {
      rig.pelvisGroup.position.y = 0.94;
      rig.pelvisGroup.rotation.set(0, 0, 0);
      rig.torsoPivot.rotation.set(0.32, 0, 0);
      rig.leftArm.rotation.set(-2.3, 0.1, 0.15);
      rig.leftElbow.rotation.set(-0.65, 0, 0);
      rig.rightArm.rotation.set(-2.1, -0.1, -0.15);
      rig.rightElbow.rotation.set(-0.75, 0, 0);
      rig.leftLeg.rotation.set(-0.75, 0, 0);
      rig.leftKnee.rotation.set(1.25, 0, 0);
      rig.rightLeg.rotation.set(0.25, 0, 0);
      rig.rightKnee.rotation.set(0.6, 0, 0);
      return;
    }

    if (opts.swimming) {
      const stroke = opts.elapsed * (isMoving ? 6.4 : 2.6);
      const tilt = isMoving ? 0.85 : 0.15;
      rig.pelvisGroup.position.y = 0.86 + Math.sin(opts.elapsed * 3.1) * 0.05;
      rig.pelvisGroup.rotation.set(tilt, Math.sin(stroke) * 0.16, 0);
      rig.torsoPivot.rotation.set(0.2, Math.sin(stroke) * 0.12, 0);
      rig.headPivot.rotation.set(-tilt * 0.88, 0, 0);
      rig.leftLeg.rotation.set(Math.sin(stroke * 1.4) * 0.45, 0, 0.08);
      rig.leftKnee.rotation.set(0.35 + Math.max(0, -Math.sin(stroke * 1.4)) * 0.45, 0, 0);
      rig.rightLeg.rotation.set(-Math.sin(stroke * 1.4) * 0.45, 0, -0.08);
      rig.rightKnee.rotation.set(0.35 + Math.max(0, Math.sin(stroke * 1.4)) * 0.45, 0, 0);
      rig.leftArm.rotation.set(-1.35 + Math.sin(stroke) * 1.1, 0, 0.35);
      rig.leftElbow.rotation.set(-0.55 - Math.max(0, Math.cos(stroke)) * 0.5, 0, 0);
      rig.rightArm.rotation.set(-1.35 - Math.sin(stroke) * 1.1, 0, -0.35);
      rig.rightElbow.rotation.set(-0.55 - Math.max(0, -Math.cos(stroke)) * 0.5, 0, 0);
      return;
    }

    if (!opts.grounded) {
      rig.pelvisGroup.position.y = 0.94;
      rig.pelvisGroup.rotation.set(0.05, 0, 0);
      rig.torsoPivot.rotation.set(0.16, 0, 0);
      rig.headPivot.rotation.set(-0.1, 0, 0);
      rig.leftLeg.rotation.set(-0.48, 0, 0.05);
      rig.leftKnee.rotation.set(0.92, 0, 0);
      rig.rightLeg.rotation.set(0.24, 0, -0.05);
      rig.rightKnee.rotation.set(0.55, 0, 0);
    } else if (isMoving) {
      const sL = Math.sin(opts.walkCycle);
      const cL = Math.cos(opts.walkCycle);
      const sR = Math.sin(opts.walkCycle + Math.PI);
      const cR = Math.cos(opts.walkCycle + Math.PI);
      const strafeRoll = THREE.MathUtils.clamp(opts.moveLocalX, -1, 1) * 0.14 * strideAmp;
      const fwdDir = opts.moveLocalZ >= -0.15 ? 1 : -1;

      rig.pelvisGroup.position.y =
        0.9 - crouchDrop + Math.abs(cL) * 0.055 * strideAmp - 0.035 * strideAmp;
      rig.pelvisGroup.rotation.set(0, sL * 0.075 * strideAmp, -strafeRoll * 0.45);

      const lean =
        ((0.22 + (opts.crouching ? 0.16 : 0)) * fwdDir * strideAmp) * (1 - opts.aimBlend * 0.55);
      rig.torsoPivot.rotation.set(lean, -sL * 0.11 * strideAmp, strafeRoll * 0.35);
      rig.headPivot.rotation.set(-lean * 0.65, 0, 0);

      const crouchKnee = opts.crouching ? 0.52 : 0.12;
      rig.leftLeg.rotation.set(
        -sL * 0.66 * strideAmp * fwdDir - (opts.crouching ? 0.32 : 0),
        0,
        strafeRoll,
      );
      rig.leftKnee.rotation.set(
        crouchKnee + Math.max(0, cL * 0.52 + 0.38 * Math.max(0, sL * fwdDir)) * strideAmp,
        0,
        0,
      );
      rig.rightLeg.rotation.set(
        -sR * 0.66 * strideAmp * fwdDir - (opts.crouching ? 0.32 : 0),
        0,
        strafeRoll,
      );
      rig.rightKnee.rotation.set(
        crouchKnee + Math.max(0, cR * 0.52 + 0.38 * Math.max(0, sR * fwdDir)) * strideAmp,
        0,
        0,
      );
    } else {
      rig.pelvisGroup.position.y = 0.915 - crouchDrop + breath * 0.012;
      rig.pelvisGroup.rotation.set(0, 0.04, 0);
      rig.torsoPivot.rotation.set((opts.crouching ? 0.22 : 0.03) + breath * 0.018, -0.05, 0);
      rig.headPivot.rotation.set(-0.03, 0.04, 0);
      rig.leftLeg.rotation.set(opts.crouching ? -0.45 : 0.05, 0, 0.04);
      rig.leftKnee.rotation.set(opts.crouching ? 0.85 : 0.11, 0, 0);
      rig.rightLeg.rotation.set(opts.crouching ? -0.52 : -0.08, 0, -0.04);
      rig.rightKnee.rotation.set(opts.crouching ? 0.88 : 0.14, 0, 0);
    }

    if (opts.punchTimer > 0) {
      const stage = opts.punchStage ?? 1;
      const dur = stage === 3 ? 0.36 : 0.25;
      const pPhase = Math.sin(Math.min(1, opts.punchTimer / dur) * Math.PI);
      if (stage === 3) {
        // Vajra Uppercut / Heavy Haymaker
        rig.torsoPivot.rotation.x -= 0.24 * pPhase;
        rig.torsoPivot.rotation.y += 0.52 * pPhase;
        rig.rightArm.rotation.set(-2.1 * pPhase, 0.25, -0.25);
        rig.rightElbow.rotation.set(-0.85 + 0.55 * pPhase, 0, 0);
        rig.leftArm.rotation.set(-0.9, -0.3, 0.22);
        rig.leftElbow.rotation.set(-1.2, 0, 0);
      } else if (opts.punchSide > 0) {
        rig.torsoPivot.rotation.y += 0.34 * pPhase;
        rig.rightArm.rotation.set(-1.55 * pPhase, 0.1, -0.1);
        rig.rightElbow.rotation.set(-1.1 + 1.02 * pPhase, 0, 0);
        rig.leftArm.rotation.set(-0.75, -0.25, 0.18);
        rig.leftElbow.rotation.set(-1.15, 0, 0);
      } else {
        rig.torsoPivot.rotation.y -= 0.34 * pPhase;
        rig.leftArm.rotation.set(-1.55 * pPhase, -0.1, 0.1);
        rig.leftElbow.rotation.set(-1.1 + 1.02 * pPhase, 0, 0);
        rig.rightArm.rotation.set(-0.75, 0.25, -0.18);
        rig.rightElbow.rotation.set(-1.15, 0, 0);
      }
    } else if (opts.weapon === 'rifle' || opts.weapon === 'shotgun') {
      const swingArm = isMoving ? Math.sin(opts.walkCycle) * 0.12 * strideAmp : 0;
      const b = opts.aimBlend;
      const kick = recoil * 0.28;
      rig.torsoPivot.rotation.y = THREE.MathUtils.lerp(rig.torsoPivot.rotation.y, -0.22, b);
      rig.rightArm.rotation.set(
        THREE.MathUtils.lerp(-0.98 + swingArm, -1.42, b) - kick,
        THREE.MathUtils.lerp(0.18, 0.12, b),
        0.08,
      );
      rig.rightElbow.rotation.set(THREE.MathUtils.lerp(-0.55, -0.32, b) - kick * 0.5, 0, 0);
      rig.leftArm.rotation.set(
        THREE.MathUtils.lerp(-0.95, -1.24, b) - kick * 0.7,
        THREE.MathUtils.lerp(-0.38, -0.48, b),
        THREE.MathUtils.lerp(-0.22, -0.34, b),
      );
      rig.leftElbow.rotation.set(THREE.MathUtils.lerp(-0.75, -0.78, b), 0, -0.18);
    } else if (opts.weapon === 'pistol') {
      const swingL = isMoving ? Math.sin(opts.walkCycle) * 0.55 * strideAmp : 0;
      const b = opts.aimBlend;
      const kick = recoil * 0.34;
      rig.rightArm.rotation.set(THREE.MathUtils.lerp(-0.78, -1.44, b) - kick, 0, 0.06);
      rig.rightElbow.rotation.set(THREE.MathUtils.lerp(-0.65, -0.22, b) - kick * 0.45, 0, 0);
      if (opts.isShielded) {
        rig.leftArm.rotation.set(-0.95 - b * 0.25, -0.18, -0.18);
        rig.leftElbow.rotation.set(-0.75, 0, 0);
      } else {
        rig.leftArm.rotation.set(
          THREE.MathUtils.lerp(swingL, -0.65, b * 0.6),
          THREE.MathUtils.lerp(0, -0.25, b * 0.6),
          -0.06,
        );
        rig.leftElbow.rotation.set(-0.42 - b * 0.45, 0, 0);
      }
    } else {
      const swingA = isMoving ? Math.sin(opts.walkCycle) * 0.72 * strideAmp : breath * 0.04;
      rig.leftArm.rotation.set(-swingA, 0, 0.1);
      rig.leftElbow.rotation.set(-0.36 - Math.max(0, -swingA) * 0.45, 0, 0);
      rig.rightArm.rotation.set(swingA, 0, -0.1);
      rig.rightElbow.rotation.set(-0.36 - Math.max(0, swingA) * 0.45, 0, 0);
    }
  }

  private applyKoSlumpPose(rig: HumanoidRig, seed: number, dt: number): void {
    rig.pelvisGroup.position.y = THREE.MathUtils.damp(rig.pelvisGroup.position.y, 0.2, 12, dt);
    rig.pelvisGroup.rotation.x = THREE.MathUtils.damp(rig.pelvisGroup.rotation.x, -Math.PI * 0.46, 12, dt);
    rig.pelvisGroup.rotation.z = THREE.MathUtils.damp(rig.pelvisGroup.rotation.z, seed * 0.28, 12, dt);
    rig.torsoPivot.rotation.x = THREE.MathUtils.damp(rig.torsoPivot.rotation.x, 0.25, 10, dt);
    rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, 0.62, 10, dt);
    rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, 0.34, 10, dt);
    rig.leftArm.rotation.set(0.35, 0, 0.55);
    rig.rightArm.rotation.set(-0.25, 0, -0.62);
  }

  private tryStartDodgeRoll(dx: number, dz: number): void {
    if (this.rollCooldown > 0 || this.rollTimer > 0 || this.inWater || this.stamina < 14) {
      return;
    }
    this.stamina -= 14;
    this.rollTimer = this.rollDuration;
    this.rollCooldown = 0.85;
    this.crouching = false;
    this.pvx = dx * 18.5;
    this.pvz = dz * 18.5;
    this.pHeading = Math.atan2(dx, dz);
    this.audio.playDash();
    this.spawnBurst(this.px, this.py + 0.5, this.pz, 8, 0x38bdf8, 4.5);
  }

  private updateOnFoot(dt: number): void {
    const keyFwd =
      (this.input.keys.has('KeyW') || this.input.keys.has('ArrowUp') ? 1 : 0) -
      (this.input.keys.has('KeyS') || this.input.keys.has('ArrowDown') ? 1 : 0);
    const keyRight =
      (this.input.keys.has('KeyD') || this.input.keys.has('ArrowRight') ? 1 : 0) -
      (this.input.keys.has('KeyA') || this.input.keys.has('ArrowLeft') ? 1 : 0);

    let fwdInput = keyFwd + this.input.virtualMoveY;
    let rightInput = keyRight + this.input.virtualMoveX;
    const rawMag = Math.hypot(fwdInput, rightInput);
    if (rawMag > 1) {
      fwdInput /= rawMag;
      rightInput /= rawMag;
    }

    const { moveX, moveZ, length: len } = computeCameraRelativeMove(fwdInput, rightInput, this.camYaw);

    if (
      this.cameraMode === 'third_person' &&
      !this.input.isPointerLocked() &&
      !this.input.touchAimMode &&
      len > 0.1 &&
      !this.input.isDraggingCamera &&
      !this.input.keys.has('KeyQ') &&
      Math.abs(rightInput) > 0.1 &&
      this.aimPoseTimer <= 0
    ) {
      this.camYaw = normalizeAngleRad(this.camYaw - rightInput * 0.35 * dt);
    }

    const shiftHeld =
      this.input.keys.has('ShiftLeft') ||
      this.input.keys.has('ShiftRight') ||
      this.input.virtualSprint;
    const isAiming =
      this.activeWeapon !== 'fists' &&
      (this.aimPoseTimer > 0 ||
        this.input.isMouseFiring ||
        this.input.virtualFire ||
        this.input.isRightAiming ||
        this.input.virtualAim);

    const rollTriggered =
      this.input.justPressed.has('AltLeft') ||
      this.input.justPressed.has('AltRight') ||
      ((this.input.justPressed.has('ShiftLeft') || this.input.justPressed.has('ShiftRight')) &&
        isAiming);

    if (rollTriggered && this.pGrounded) {
      const dx = len > 0.1 ? moveX : Math.sin(this.pHeading);
      const dz = len > 0.1 ? moveZ : Math.cos(this.pHeading);
      this.tryStartDodgeRoll(dx, dz);
    }

    const preWater = getWaterSampleAt(this.px, this.pz);
    this.sprinting =
      shiftHeld && len > 0.1 && this.stamina > 4 && !isAiming && !this.crouching && this.rollTimer <= 0;
    if (this.sprinting) {
      this.stamina = Math.max(0, this.stamina - dt * 19);
    } else {
      const staminaCap = this.hunger < 20 ? this.maxStamina * 0.65 : this.maxStamina;
      this.stamina = Math.min(staminaCap, this.stamina + dt * 15);
    }

    const baseJogSpeed = 9.4 + this.speedBonus;
    const maxRunSpeed = preWater.inWater
      ? this.sprinting
        ? 6.6
        : 4.8
      : isAiming
        ? 7.6 + this.speedBonus * 0.5
        : this.crouching
          ? 5.2
          : this.sprinting
            ? baseJogSpeed * 1.42
            : baseJogSpeed;

    if (this.rollTimer > 0) {
      this.rollTimer = Math.max(0, this.rollTimer - dt);
    } else if (this.dashTimer > 0) {
      this.dashTimer -= dt;
    } else {
      const targetSpeed = len > 0.1 ? maxRunSpeed : 0;
      const accel = preWater.inWater ? 8 : len > 0.1 ? 15 : 16;
      this.pvx = THREE.MathUtils.damp(this.pvx, moveX * targetSpeed, accel, dt);
      this.pvz = THREE.MathUtils.damp(this.pvz, moveZ * targetSpeed, accel, dt);
    }

    if (this.pGrounded || preWater.inWater) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0 && this.rollTimer <= 0) {
      const nearVault = this.dynamicColliders.some(
        (c) => c.height <= 1.6 && Math.hypot(c.x - this.px, c.z - this.pz) < 1.9,
      );
      if (nearVault && !preWater.inWater) {
        this.climbing = true;
        this.climbTimer = 0.34;
        this.pvy = 12.2;
        this.pvx += Math.sin(this.pHeading) * 6.5;
        this.pvz += Math.cos(this.pHeading) * 6.5;
      } else {
        this.pvy = preWater.inWater ? 10.6 : 11.2;
      }
      this.pGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.squashX = 0.85;
      this.squashY = 1.18;
      this.audio.playDash();
    }

    this.pvy -= (preWater.inWater && this.pvy < 0 ? 12 : 28) * dt;
    this.px += this.pvx * dt;
    this.pz += this.pvz * dt;
    this.py += this.pvy * dt;

    const col = resolveCircleAabbCollisionGrid(
      this.px,
      this.pz,
      0.68,
      STATIC_COLLIDER_GRID,
      this.climbing ? undefined : this.dynamicColliders,
      this.openDoorIds,
      this.py,
    );
    this.px = col.x;
    this.pz = col.z;

    for (const d of this.destructibles) {
      if (!d.knocked && d.kind === 'cone' && Math.hypot(d.x - this.px, d.z - this.pz) < 1.0) {
        this.knockDestructible(d, this.pvx * 0.7, this.pvz * 0.7);
      }
    }

    const bnd = resolveCircleBounds(this.px, this.pz, 0.72, PLAYABLE_RADIUS);
    this.px = bnd.x;
    this.pz = bnd.z;

    const water = getWaterSampleAt(this.px, this.pz);
    const roofY = getWalkableRoofHeightAt(this.px, this.pz, this.py);
    const groundY = Math.max(groundHeightAt(this.px, this.pz), roofY);
    const floorY = water.inWater && roofY <= 0.5
      ? water.zone === 'ganga'
        ? water.surfaceY - 0.84
        : water.surfaceY - water.depth * 0.35
      : groundY;
    this.inWater =
      water.inWater &&
      (water.zone === 'ganga' || water.depth >= 0.7) &&
      this.py <= water.surfaceY + 0.15;

    if (water.inWater && !this.prevPlayerInWater && this.py <= water.surfaceY + 0.4) {
      this.audio.playWaterSplash(water.zone === 'ganga' ? 0.9 : 0.55);
      this.spawnBurst(this.px, water.surfaceY + 0.08, this.pz, 10, 0xbae6fd, 4.2);
    }
    this.prevPlayerInWater = water.inWater;

    if (this.py <= floorY) {
      if (!this.pGrounded && this.pvy < -4) {
        this.squashX = 1.22;
        this.squashY = 0.78;
        if (water.inWater) {
          this.audio.playWaterSplash(1.0);
          this.spawnBurst(this.px, water.surfaceY + 0.08, this.pz, 12, 0x38bdf8, 4.5);
        }
      }
      this.py = THREE.MathUtils.damp(this.py, floorY, water.inWater ? 10 : 60, dt);
      if (this.py <= floorY + 0.03) {
        this.py = floorY;
        this.pvy = 0;
        this.pGrounded = true;
      }
    } else {
      this.pGrounded = false;
    }

    const planarSpeed = Math.hypot(this.pvx, this.pvz);
    if (water.inWater && planarSpeed > 1.2) {
      this.waterSplashTimer -= dt;
      if (this.waterSplashTimer <= 0) {
        this.waterSplashTimer = 0.22;
        this.audio.playWaterSplash(0.32);
        this.spawnBurst(this.px, water.surfaceY + 0.06, this.pz, 4, 0xbae6fd, 2.6);
      }
    }

    if (this.rollTimer <= 0) {
      if (this.cameraMode === 'first_person') {
        const lookHeading = this.camYaw + Math.PI;
        this.pHeading += shortestAngleDelta(this.pHeading, lookHeading) * (1 - Math.exp(-20 * dt));
      } else if (isAiming) {
        this.computeAimTarget(_aimTarget);
        const adx = _aimTarget.x - this.px;
        const adz = _aimTarget.z - this.pz;
        if (Math.hypot(adx, adz) > 0.25) {
          const aimHeading = Math.atan2(adx, adz);
          this.pHeading += shortestAngleDelta(this.pHeading, aimHeading) * (1 - Math.exp(-18 * dt));
        }
      } else if (planarSpeed > 0.65) {
        const targetHeading = Math.atan2(this.pvx, this.pvz);
        this.pHeading += shortestAngleDelta(this.pHeading, targetHeading) * (1 - Math.exp(-11 * dt));
      }
    }

    this.walkDist += planarSpeed * dt * 1.45;
    const curSign = Math.sin(this.walkDist) >= 0 ? 1 : -1;
    if (this.pGrounded && !water.inWater && this.rollTimer <= 0 && planarSpeed > 1.5 && curSign !== this.lastStrideSign) {
      this.lastStrideSign = curSign;
      this.audio.playFootstep(this.sprinting);
    }

    this.aimBlend = THREE.MathUtils.damp(this.aimBlend, isAiming && !this.inWater ? 1 : 0, 14, dt);
    this.squashX = THREE.MathUtils.damp(this.squashX, 1, 14, dt);
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, dt);

    const sinH = Math.sin(this.pHeading);
    const cosH = Math.cos(this.pHeading);
    const moveLocalZ = (this.pvx * sinH + this.pvz * cosH) / Math.max(1, maxRunSpeed);
    const moveLocalX = (this.pvx * cosH - this.pvz * sinH) / Math.max(1, maxRunSpeed);
    const rollProgress =
      this.rollTimer > 0 ? 1 - this.rollTimer / this.rollDuration : 0;

    this.animateHumanoidRig(this.playerRig, {
      speed: planarSpeed,
      maxSpeed: maxRunSpeed,
      walkCycle: this.walkDist,
      grounded: this.pGrounded,
      elapsed: this.elapsed,
      weapon: this.activeWeapon,
      aimBlend: this.aimBlend,
      punchTimer: this.punchTimer,
      punchSide: this.punchSide,
      punchStage: this.meleeCombo.stage || 1,
      recoil: this.weaponRecoil,
      rollProgress,
      swimming: this.inWater,
      moveLocalX,
      moveLocalZ,
      crouching: this.crouching,
      climbing: this.climbing,
      surrendering: this.surrendering || this.arrestStage === 'cuffing',
    });

    this.playerRig.pelvisGroup.scale.set(this.squashX, this.squashY, this.squashX);
    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.playerRig.root.rotation.y = this.pHeading;
  }

  private applyVehicleVisuals(v: VehicleEntity, dt: number): void {
    const p = v.phys;
    const gy = groundHeightAt(p.x, p.z);
    const airborne = p.flightMode !== 'ground' || p.y > gy + 0.35;

    v.rig.root.position.set(p.x, p.y + (airborne ? Math.sin(this.elapsed * 4.2) * 0.08 : 0), p.z);
    v.rig.root.rotation.y = p.heading;
    v.rig.bodyGroup.rotation.x = p.pitch;
    v.rig.bodyGroup.rotation.z = p.roll;

    // Smooth front wheel steering angle & interior steering wheel rotation
    const targetSteer = airborne ? 0 : (v.steerInput ?? 0) * 0.44;
    v.visualSteerAngle = THREE.MathUtils.damp(v.visualSteerAngle ?? 0, targetSteer, 12, dt);
    for (const pivot of v.rig.frontWheelSteerPivots) {
      pivot.rotation.y = v.visualSteerAngle;
    }
    if (v.rig.steeringWheel) {
      if (v.kind === 'rickshaw') {
        v.rig.steeringWheel.rotation.y = v.visualSteerAngle * 0.85;
      } else {
        v.rig.steeringWheel.rotation.z = v.visualSteerAngle * 2.4;
      }
    }

    // Pivot VTOL thruster pods smoothly downward when airborne
    const targetPodRot = airborne ? -Math.PI * 0.46 : 0;
    for (const pod of v.rig.vtolPods) {
      pod.rotation.x = THREE.MathUtils.damp(pod.rotation.x, targetPodRot, 9, dt);
    }

    if (!airborne) {
      for (const wheel of v.rig.wheels) {
        wheel.rotation.x += p.speed * dt * 2.4;
      }
    }

    const spec = VEHICLE_SPECS[v.kind];
    const speedRatio = Math.abs(p.speed) / Math.max(1, airborne ? spec.flightTopSpeed : spec.maxSpeed);
    for (const flame of v.rig.thrusterMeshes) {
      flame.visible = airborne;
      if (airborne) {
        const fScale = 1.15 + speedRatio * 1.1;
        flame.scale.set(1, fScale, 1);
      }
    }

    // Smoke / Fire particles when damaged or burning
    const dmgTier = getVehicleDamageTier(p.hull, p.maxHull);
    if (dmgTier === 'damaged' || dmgTier === 'burning') {
      v.smokeTimer -= dt;
      if (v.smokeTimer <= 0) {
        v.smokeTimer = dmgTier === 'burning' ? 0.08 : 0.2;
        v.rig.damageAnchor.getWorldPosition(_v1);
        this.spawnBurst(
          _v1.x,
          _v1.y,
          _v1.z,
          2,
          dmgTier === 'burning' ? 0xf97316 : 0x64748b,
          2.6,
        );
      }
    }
  }

  private updateDriving(dt: number): void {
    const v = this.activeVehicle!;
    const prevHeading = v.phys.heading;
    v.weaponCooldown = Math.max(0, v.weaponCooldown - dt);

    const keyThrottle =
      (this.input.keys.has('KeyW') || this.input.keys.has('ArrowUp') ? 1 : 0) -
      (this.input.keys.has('KeyS') || this.input.keys.has('ArrowDown') ? 1 : 0);
    const keySteer =
      (this.input.keys.has('KeyA') || this.input.keys.has('ArrowLeft') ? 1 : 0) -
      (this.input.keys.has('KeyD') || this.input.keys.has('ArrowRight') ? 1 : 0);

    const throttle = THREE.MathUtils.clamp(keyThrottle + this.input.virtualMoveY, -1, 1);
    const steer = THREE.MathUtils.clamp(keySteer - this.input.virtualMoveX, -1, 1);

    v.steerInput = steer;
    const isGround = v.phys.flightMode === 'ground';
    const ascendInput = !isGround && (this.input.keys.has('Space') || this.input.virtualAscend);
    const descendInput =
      !isGround &&
      (this.input.keys.has('KeyC') || this.input.keys.has('ControlLeft') || this.input.virtualDescend);
    const boostInput =
      this.input.keys.has('ShiftLeft') || this.input.keys.has('ShiftRight') || this.input.virtualBoost;
    const handbrakeInput = isGround && (this.input.keys.has('Space') || this.input.virtualHandbrake);

    const stepRes = stepVehiclePhysics(
      v.phys,
      {
        throttle,
        steer,
        ascend: ascendInput,
        descend: descendInput,
        boost: boostInput,
        handbrake: handbrakeInput,
      },
      dt,
      this.getActiveColliders(),
      this.openDoorIds,
    );
    v.phys = stepRes.next;

    // Brake light response & water splash feedback if driving across Dal Lake / Ganga shore
    v.rig.taillightMat.emissiveIntensity = throttle < 0 || handbrakeInput ? 5.2 : 1.8;
    const vWater = isGround ? getWaterSampleAt(v.phys.x, v.phys.z) : null;
    if (vWater?.inWater && Math.abs(v.phys.speed) > 2.5) {
      v.phys.speed *= Math.max(0.75, 1 - dt * 1.6);
      if (Math.random() < 0.35) {
        this.spawnBurst(v.phys.x, vWater.surfaceY + 0.12, v.phys.z, 3, 0xbae6fd, 3.8);
      }
    }

    const headingDelta = shortestAngleDelta(prevHeading, v.phys.heading);
    if (this.cameraMode === 'first_person') {
      this.camYaw = normalizeAngleRad(this.camYaw + headingDelta);
    } else if (
      !this.input.isPointerLocked() &&
      !this.input.isDraggingCamera &&
      Math.abs(v.phys.speed) > 2.0
    ) {
      const targetChaseYaw = normalizeAngleRad(v.phys.heading + Math.PI);
      this.camYaw = normalizeAngleRad(
        this.camYaw + shortestAngleDelta(this.camYaw, targetChaseYaw) * (1 - Math.exp(-2.8 * dt)),
      );
    }

    if (stepRes.collidedBuilding && stepRes.impactSeverity > 4) {
      this.trauma = Math.min(1, this.trauma + Math.min(0.45, stepRes.impactSeverity * 0.025));
      this.audio.playCollisionCrunch(Math.min(1.6, stepRes.impactSeverity / 12));
    }

    if (v.phys.wrecked) {
      this.audio.playExplosion();
      this.spawnBurst(v.phys.x, v.phys.y + 1.1, v.phys.z, 26, 0xf97316, 10);
      this.showToast(`${v.name} Wrecked! Ejected`);
      this.toggleVehicleBoarding();
      this.damagePlayer(18);
      return;
    }

    this.applyVehicleVisuals(v, dt);

    // Knock destructibles & hit ground targets when driving low
    const gy = groundHeightAt(v.phys.x, v.phys.z);
    if (v.phys.y <= gy + 1.5 && Math.abs(v.phys.speed) > 4.5) {
      for (const d of this.destructibles) {
        if (!d.knocked && Math.hypot(d.x - v.phys.x, d.z - v.phys.z) < 2.2) {
          this.knockDestructible(d, v.phys.vx * 0.85, v.phys.vz * 0.85);
        }
      }
    }

    if (v.phys.y <= gy + 1.4 && Math.abs(v.phys.speed) > 9) {
      for (const e of this.enemies) {
        if (e.state === 'ko' || e.y > gy + 2) continue;
        if (Math.hypot(e.x - v.phys.x, e.z - v.phys.z) < 2.4) {
          this.damageEnemy(e, 45, Math.sin(v.phys.heading) * 14, Math.cos(v.phys.heading) * 14);
          this.trauma = Math.min(1, this.trauma + 0.35);
        }
      }
      for (const c of this.civilians) {
        if (c.koTimer > 0) continue;
        if (Math.hypot(c.x - v.phys.x, c.z - v.phys.z) < 2.1) {
          this.hurtCivilian(c, 50);
          this.trauma = Math.min(1, this.trauma + 0.3);
        }
      }
    }

    this.px = v.phys.x;
    this.py = v.phys.y;
    this.pz = v.phys.z;
    this.pHeading = v.phys.heading;
    const spec = VEHICLE_SPECS[v.kind];
    const airborne = v.phys.flightMode !== 'ground';
    this.audio.updateEngine(
      true,
      v.phys.speed / (airborne ? spec.flightTopSpeed : spec.maxSpeed),
      airborne,
    );
  }

  private resolveGroundVehicleCollisions(): void {
    for (let i = 0; i < this.vehicles.length; i++) {
      const a = this.vehicles[i];
      if (a.phys.wrecked || a.phys.flightMode !== 'ground') continue;
      for (let j = i + 1; j < this.vehicles.length; j++) {
        const b = this.vehicles[j];
        if (b.phys.wrecked || b.phys.flightMode !== 'ground') continue;
        if (Math.abs(a.phys.y - b.phys.y) > 2.2) continue;

        const out = resolveVehicleCollisionImpulse(
          {
            x: a.phys.x,
            z: a.phys.z,
            vx: a.phys.vx,
            vz: a.phys.vz,
            speed: a.phys.speed,
            mass: a.kind === 'rickshaw' ? 1.0 : a.kind === 'police_car' ? 1.8 : 1.5,
          },
          {
            x: b.phys.x,
            z: b.phys.z,
            vx: b.phys.vx,
            vz: b.phys.vz,
            speed: b.phys.speed,
            mass: b.kind === 'rickshaw' ? 1.0 : b.kind === 'police_car' ? 1.8 : 1.5,
          },
        );
        if (!out.collided) continue;

        a.phys.x = out.ax;
        a.phys.z = out.az;
        a.phys.vx = out.avx;
        a.phys.vz = out.avz;
        b.phys.x = out.bx;
        b.phys.z = out.bz;
        b.phys.vx = out.bvx;
        b.phys.vz = out.bvz;

        if (out.impactSpeed > 4.5) {
          a.phys.speed = out.aSpeed;
          b.phys.speed = out.bSpeed;
          const hullDmg = Math.min(24, (out.impactSpeed - 4.5) * 1.4);
          a.phys.hull = Math.max(0, a.phys.hull - hullDmg * 0.6);
          b.phys.hull = Math.max(0, b.phys.hull - hullDmg);
          if (a.occupiedByPlayer || b.occupiedByPlayer) {
            this.trauma = Math.min(1, this.trauma + Math.min(0.4, out.impactSpeed * 0.025));
            this.audio.playCollisionCrunch(Math.min(1.5, out.impactSpeed / 12));
            this.spawnBurst(
              (a.phys.x + b.phys.x) * 0.5,
              a.phys.y + 0.85,
              (a.phys.z + b.phys.z) * 0.5,
              10,
              0xfbbf24,
              6,
            );
            if ((a.occupiedByPlayer && b.isPolice) || (b.occupiedByPlayer && a.isPolice)) {
              this.reportCrime('moderate', a.phys.x, a.phys.y, a.phys.z, 'Police Cruiser Rammed!');
            }
          }
        }
        a.rig.root.position.set(a.phys.x, a.phys.y, a.phys.z);
        b.rig.root.position.set(b.phys.x, b.phys.y, b.phys.z);
      }
    }
  }

  private updateTrafficVehicles(dt: number): void {
    for (const v of this.vehicles) {
      const isTraffic = !v.occupiedByPlayer && v.trafficRadius !== undefined && v.trafficAngle !== undefined;
      v.rig.driverGroup.visible = isTraffic || Boolean(v.isPolice);
      if (!isTraffic || v.trafficRadius === undefined || v.trafficAngle === undefined) {
        continue;
      }

      // Periodically transition ring-road traffic smoothly between ground lane and sky corridor
      v.airPhaseTimer = (v.airPhaseTimer ?? 8) - dt;
      if (v.airPhaseTimer <= 0) {
        v.airPhaseTimer = 10 + Math.random() * 8;
        v.airTargetAlt = (v.airTargetAlt ?? 0) > 5 ? 0 : 17 + (v.kind === 'interceptor' ? 5 : 0);
      }
      v.airCruiseAlt = THREE.MathUtils.damp(v.airCruiseAlt ?? 0, v.airTargetAlt ?? 0, 1.8, dt);
      const isFlying = v.airCruiseAlt > 1.5;
      v.phys.flightMode = isFlying ? 'flying' : 'ground';

      const cruise =
        v.trafficRadius > 300
          ? v.kind === 'interceptor'
            ? 24
            : 17
          : v.kind === 'interceptor'
            ? 14
            : 9.5;
      const fwdX = Math.sin(v.phys.heading);
      const fwdZ = Math.cos(v.phys.heading);
      let minAhead = 999;

      if (!isFlying && !this.activeVehicle) {
        const pdx = this.px - v.phys.x;
        const pdz = this.pz - v.phys.z;
        const ahead = pdx * fwdX + pdz * fwdZ;
        const lateral = Math.abs(pdx * fwdZ - pdz * fwdX);
        if (ahead > -0.6 && ahead < 11.5 && lateral < 2.65) {
          minAhead = Math.min(minAhead, ahead);
        }
      }

      for (const other of this.vehicles) {
        if (other === v) continue;
        if (Math.abs(other.phys.y - v.phys.y) > 4) continue;
        const odx = other.phys.x - v.phys.x;
        const odz = other.phys.z - v.phys.z;
        const ahead = odx * fwdX + odz * fwdZ;
        const lateral = Math.abs(odx * fwdZ - odz * fwdX);
        if (ahead > 0.5 && ahead < 11.5 && lateral < 2.65) {
          minAhead = Math.min(minAhead, ahead);
        }
      }

      const redLightAhead =
        !isFlying && isTrafficIntersectionRed(v.phys.x, v.phys.z, v.phys.heading, this.elapsed);

      let targetSpeed = isFlying ? cruise * 1.45 : cruise;
      if (redLightAhead) {
        targetSpeed = 0;
      } else if (minAhead < 11.5) {
        targetSpeed = minAhead <= 4.8 ? 0 : cruise * ((minAhead - 4.8) / 6.7);
      }

      const braking = !isFlying && targetSpeed < cruise * 0.7;
      v.phys.speed = THREE.MathUtils.damp(v.phys.speed, targetSpeed, braking ? 10.5 : 3.2, dt);
      v.rig.taillightMat.emissiveIntensity = braking ? 5.2 : 1.8;

      const angularSpeed = v.phys.speed / v.trafficRadius;
      v.trafficAngle += angularSpeed * (v.trafficDir || 1) * dt;
      v.phys.x = Math.cos(v.trafficAngle) * v.trafficRadius;
      v.phys.z = Math.sin(v.trafficAngle) * v.trafficRadius;
      v.phys.y = groundHeightAt(v.phys.x, v.phys.z) + v.airCruiseAlt;
      v.phys.heading = Math.atan2(
        -Math.sin(v.trafficAngle) * (v.trafficDir || 1),
        Math.cos(v.trafficAngle) * (v.trafficDir || 1),
      );
      v.phys.vx = Math.sin(v.phys.heading) * v.phys.speed;
      v.phys.vz = Math.cos(v.phys.heading) * v.phys.speed;
      v.steerInput = (v.trafficDir || 1) * -0.25;
      v.phys.roll = isFlying ? -0.14 * (v.trafficDir || 1) : 0;
      this.applyVehicleVisuals(v, dt);
    }
  }

  private firePlayerPulse(): void {
    if (this.fireCooldown > 0 || this.interactionState.active) return;

    this.computeAimTarget(_aimTarget);
    const adx = _aimTarget.x - this.px;
    const adz = _aimTarget.z - this.pz;

    if (!this.activeVehicle && Math.hypot(adx, adz) > 0.25) {
      this.pHeading = Math.atan2(adx, adz);
      this.playerRig.root.rotation.y = this.pHeading;
    }

    if (this.activeVehicle) {
      const v = this.activeVehicle;
      if (v.weaponCooldown > 0) return;
      const spec = VEHICLE_SPECS[v.kind];
      v.weaponCooldown = spec.weaponCooldown;
      this.fireCooldown = spec.weaponCooldown;

      v.rig.root.updateMatrixWorld(true);
      const fwdX = Math.sin(v.phys.heading);
      const fwdZ = Math.cos(v.phys.heading);

      for (const muzzle of v.rig.weaponMuzzles) {
        const slot = this.projectiles.find((p) => !p.active);
        if (!slot) break;
        muzzle.getWorldPosition(_v1);
        _v2.set(_aimTarget.x - _v1.x, _aimTarget.y - _v1.y, _aimTarget.z - _v1.z);
        if (_v2.lengthSq() < 0.2 || v.phys.flightMode !== 'ground') {
          _v2.set(fwdX, Math.max(-0.25, Math.min(0.25, -v.phys.pitch)), fwdZ).normalize();
        } else {
          _v2.normalize();
        }
        slot.active = true;
        slot.fromPlayer = true;
        slot.x = _v1.x;
        slot.y = _v1.y;
        slot.z = _v1.z;
        const speed = 72;
        slot.vx = _v2.x * speed;
        slot.vy = _v2.y * speed;
        slot.vz = _v2.z * speed;
        slot.life = 1.4;
        slot.damage = Math.round(spec.weaponDamage * this.damageMultiplier);
        (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(0xfbbf24);
        slot.mesh.position.set(slot.x, slot.y, slot.z);
        slot.mesh.visible = true;
      }

      this.audio.playAutocannon();
      this.trauma = Math.min(1, this.trauma + 0.08);
      if (!this.isFightingEnemies(_aimTarget)) {
        this.reportCrime('minor', this.px, this.py, this.pz);
      }
      return;
    }

    if (this.activeWeapon === 'fists') {
      const spec = getWeaponSpec('fists');
      const comboRes = advanceMeleeCombo(this.meleeCombo);
      this.meleeCombo = comboRes.next;
      const strike = comboRes.strike;

      this.fireCooldown = strike.cooldownSec;
      this.punchTimer = strike.durationSec;
      this.punchSide = strike.stage === 1 ? -1 : 1;
      const meleeDmg = Math.round(
        spec.damage * strike.damageMultiplier * (1 + (this.strengthLevel - 1) * 0.16),
      );

      const dirX = Math.sin(this.pHeading);
      const dirZ = Math.cos(this.pHeading);
      this.pvx += dirX * strike.lungeSpeed;
      this.pvz += dirZ * strike.lungeSpeed;

      let landed = false;
      const effRange = spec.range + strike.rangeBonus;
      for (const e of this.enemies) {
        if (e.state === 'ko') continue;
        if (distance3D(e.x, e.y, e.z, this.px, this.py, this.pz) <= effRange + 0.5) {
          this.damageEnemy(
            e,
            meleeDmg,
            dirX * strike.knockbackForce,
            dirZ * strike.knockbackForce,
          );
          landed = true;
        }
      }
      for (const c of this.civilians) {
        if (c.koTimer > 0) continue;
        if (Math.hypot(c.x - this.px, c.z - this.pz) <= effRange) {
          this.hurtCivilian(c, meleeDmg);
          landed = true;
        }
      }
      for (const d of this.destructibles) {
        if (!d.knocked && Math.hypot(d.x - this.px, d.z - this.pz) <= effRange) {
          this.knockDestructible(d, dirX * (strike.knockbackForce * 0.5), dirZ * (strike.knockbackForce * 0.5));
          landed = true;
        }
      }
      if (landed && strike.hitstopSec > 0) {
        this.hitstopTimer = Math.max(this.hitstopTimer, strike.hitstopSec);
      }
      if (!landed) {
        // Minor suspicious swing only if witnessed
        this.scareNearbyCivilians(this.px, this.pz, 6);
      }
      this.audio.playPunch(landed);
      this.spawnBurst(
        this.px + dirX * 1.15,
        this.py + 1.25,
        this.pz + dirZ * 1.15,
        landed ? 12 + strike.stage * 3 : 4,
        strike.stage === 3 ? 0x22d3ee : 0xf59e0b,
        5 + strike.stage,
      );
      return;
    }

    // Gunfire on foot — only alert police if firing recklessly in public, NOT while fighting enemies
    if (this.isFightingEnemies(_aimTarget)) {
      this.scareNearbyCivilians(this.px, this.pz, 14);
    } else {
      this.scareNearbyCivilians(this.px, this.pz, 22);
      this.reportCrime('minor', this.px, this.py, this.pz);
    }

    const spec = getWeaponSpec(this.activeWeapon);
    this.fireCooldown = spec.cooldown;
    this.aimPoseTimer = 0.85;
    this.weaponRecoil = spec.id === 'shotgun' ? 1.0 : spec.id === 'rifle' ? 0.65 : 0.42;

    const dirX = Math.sin(this.pHeading);
    const dirZ = Math.cos(this.pHeading);

    this.playerRig.root.updateMatrixWorld(true);
    this.playerRig.muzzleAnchor.getWorldPosition(_v1);
    const startX = _v1.x;
    const startY = _v1.y;
    const startZ = _v1.z;

    this.playerRig.muzzleFlash.position.z =
      this.activeWeapon === 'rifle' || this.activeWeapon === 'shotgun' ? 0.72 : 0.38;
    this.playerRig.muzzleFlash.visible = true;
    this.muzzleFlashTimer = 0.065;

    _v2.set(_aimTarget.x - startX, _aimTarget.y - startY, _aimTarget.z - startZ);
    if (_v2.lengthSq() < 0.1) _v2.set(dirX, 0, dirZ);
    else _v2.normalize();

    const pellets = spec.pellets;
    const baseYaw = Math.atan2(_v2.x, _v2.z);

    for (let pIdx = 0; pIdx < pellets; pIdx++) {
      const slot = this.projectiles.find((p) => !p.active);
      if (!slot) break;
      const offsetYaw = pellets > 1 ? (pIdx - (pellets - 1) * 0.5) * spec.spreadRad : 0;
      const yaw = baseYaw + offsetYaw;
      const horizLen = Math.hypot(_v2.x, _v2.z);
      const sx = Math.sin(yaw) * Math.max(0.05, horizLen);
      const sz = Math.cos(yaw) * Math.max(0.05, horizLen);

      slot.active = true;
      slot.fromPlayer = true;
      slot.x = startX;
      slot.y = startY;
      slot.z = startZ;
      slot.vx = sx * spec.projectileSpeed;
      slot.vy = _v2.y * spec.projectileSpeed;
      slot.vz = sz * spec.projectileSpeed;
      slot.life = this.activeWeapon === 'shotgun' ? 0.75 : 1.4;
      slot.damage = Math.round(spec.damage * this.damageMultiplier);
      (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(
        this.activeWeapon === 'shotgun'
          ? 0xc084fc
          : this.activeWeapon === 'rifle'
            ? 0xfb7185
            : 0x22d3ee,
      );
      slot.mesh.position.set(slot.x, slot.y, slot.z);
      slot.mesh.visible = true;
    }

    if (this.activeWeapon === 'shotgun') {
      this.audio.playShotgun();
      this.trauma = Math.min(1, this.trauma + 0.18);
    } else if (this.activeWeapon === 'rifle') {
      this.audio.playRifle();
      this.trauma = Math.min(1, this.trauma + 0.12);
    } else {
      this.audio.playLaser(0.92 + Math.random() * 0.16);
    }
  }

  private scareNearbyCivilians(x: number, z: number, radius: number): void {
    for (const c of this.civilians) {
      if (c.koTimer > 0) continue;
      if (Math.hypot(c.x - x, c.z - z) < radius) {
        c.fleeTimer = 5.5;
      }
    }
  }

  private hurtCivilian(c: CivilianEntity, dmg: number): void {
    c.hp -= dmg;
    this.hitMarkerTimer = 0.16;
    c.witnessTimer = 0;
    c.rig.witnessMarker.visible = false;
    this.scareNearbyCivilians(c.x, c.z, 26);

    if (c.hp <= 0) {
      c.koTimer = 7.0;
      this.credits += 85;
      this.score += 100;
      this.reportCrime('severe', c.x, 0, c.z, 'Civilian Assault · Police Pursuit Escalated!');
      this.spawnBurst(c.x, 1.1, c.z, 12, 0xf59e0b, 6);
    } else {
      this.reportCrime('moderate', c.x, 0, c.z);
      this.spawnBurst(c.x, 1.1, c.z, 5, 0xf43f5e, 4);
    }
  }

  private updateCivilians(dt: number): void {
    for (const c of this.civilians) {
      if (c.koTimer > 0) {
        c.koTimer -= dt;
        c.rig.witnessMarker.visible = false;
        this.applyKoSlumpPose(c.rig, c.koSeed, dt);
        if (c.koTimer <= 0) {
          c.hp = 40;
          c.witnessTimer = 0;
          c.witnessReported = false;
          c.rig.pelvisGroup.rotation.set(0, 0, 0);
          c.rig.pelvisGroup.position.y = 0.92;
          c.x = c.waypointX;
          c.z = c.waypointZ;
        }
        continue;
      }

      // Witness reporting countdown (only sees actual crime spot or updates if witness still has LOS)
      if (c.witnessTimer > 0) {
        c.witnessTimer -= dt;
        c.rig.witnessMarker.visible = true;
        c.rig.witnessMarker.rotation.y += dt * 4.5;
        const distToPlayer = Math.hypot(c.x - this.px, c.z - this.pz);
        if (distToPlayer > 44) {
          c.witnessTimer = 0;
          c.rig.witnessMarker.visible = false;
        } else if (c.witnessTimer <= 0 && !c.witnessReported) {
          c.witnessReported = true;
          c.rig.witnessMarker.visible = false;
          const stillSees =
            distToPlayer < 34 &&
            hasLineOfSight2DGrid(c.x, c.z, this.px, this.pz, STATIC_COLLIDER_GRID, this.dynamicColliders);
          const repX = stillSees ? this.px : (c.witnessCrimeX ?? c.x);
          const repY = stillSees ? this.py : (c.witnessCrimeY ?? 0);
          const repZ = stillSees ? this.pz : (c.witnessCrimeZ ?? c.z);
          this.policeState = onWitnessReportedCrime(this.policeState, repX, repY, repZ);
          this.audio.playAlert();
          this.showToast('Witness Called Police · Investigation Dispatched!');
        }
      } else {
        c.rig.witnessMarker.visible = false;
      }

      if (c.fleeTimer > 0) {
        c.fleeTimer -= dt;
        const dx = c.x - this.px;
        const dz = c.z - this.pz;
        const dist = Math.max(0.1, Math.hypot(dx, dz));
        const runSpd = 6.4;
        c.vx = THREE.MathUtils.damp(c.vx, (dx / dist) * runSpd, 10, dt);
        c.vz = THREE.MathUtils.damp(c.vz, (dz / dist) * runSpd, 10, dt);
      } else if (c.pauseTimer > 0) {
        c.pauseTimer -= dt;
        c.vx = THREE.MathUtils.damp(c.vx, 0, 10, dt);
        c.vz = THREE.MathUtils.damp(c.vz, 0, 10, dt);
      } else {
        const dx = c.waypointX - c.x;
        const dz = c.waypointZ - c.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.2) {
          c.pauseTimer = 1.2 + Math.random() * 1.6;
          const signX = Math.random() > 0.5 ? 1 : -1;
          const signZ = Math.random() > 0.5 ? 1 : -1;
          c.waypointX = THREE.MathUtils.clamp(c.x + signX * (8 + Math.random() * 12), -155, 145);
          c.waypointZ = THREE.MathUtils.clamp(c.z + signZ * (8 + Math.random() * 12), -135, 145);
        } else {
          const walkSpd = 2.6;
          c.vx = THREE.MathUtils.damp(c.vx, (dx / dist) * walkSpd, 8, dt);
          c.vz = THREE.MathUtils.damp(c.vz, (dz / dist) * walkSpd, 8, dt);
        }
      }

      c.x += c.vx * dt;
      c.z += c.vz * dt;
      const col = resolveCircleAabbCollisionGrid(c.x, c.z, 0.65, STATIC_COLLIDER_GRID);
      c.x = col.x;
      c.z = col.z;

      // Keep pedestrians out of non-bridge river/lake water
      const cWater = getWaterSampleAt(c.x, c.z);
      if (cWater.inWater) {
        if (cWater.zone === 'ganga') {
          c.x = c.x < 89 ? 69.8 : 108.6;
          c.vx = -c.vx;
          c.waypointX = c.x < 89 ? 54 : 120;
        } else {
          const dxDal = c.x + 40;
          const dzDal = c.z - 44;
          const dDal = Math.max(0.1, Math.hypot(dxDal, dzDal));
          c.x = -40 + (dxDal / dDal) * 12.2;
          c.z = 44 + (dzDal / dDal) * 10.2;
          c.waypointX = -40 + (dxDal / dDal) * 18;
          c.waypointZ = 44 + (dzDal / dDal) * 18;
        }
      }

      const bnd = resolveCircleBounds(c.x, c.z, 0.7, PLAYABLE_RADIUS - 14);
      c.x = bnd.x;
      c.z = bnd.z;

      const spd = Math.hypot(c.vx, c.vz);
      if (spd > 0.25) {
        const targetH = Math.atan2(c.vx, c.vz);
        c.heading += shortestAngleDelta(c.heading, targetH) * (1 - Math.exp(-8 * dt));
      }
      c.walkDist += spd * dt * 1.5;

      this.animateHumanoidRig(c.rig, {
        speed: spd,
        maxSpeed: 6.4,
        walkCycle: c.walkDist,
        grounded: true,
        elapsed: this.elapsed + c.walkDist,
        weapon: 'fists',
        aimBlend: 0,
        punchTimer: 0,
        punchSide: 1,
        moveLocalX: 0,
        moveLocalZ: 1,
      });

      c.rig.root.position.set(c.x, groundHeightAt(c.x, c.z), c.z);
      c.rig.root.rotation.y = c.heading;
    }
  }

  private clearPolicePursuit(): void {
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      if (this.vehicles[i].isPolice && !this.vehicles[i].occupiedByPlayer) {
        this.scene.remove(this.vehicles[i].rig.root);
        this.vehicles.splice(i, 1);
      }
    }
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      if (this.enemies[i].kind === 'police') {
        this.scene.remove(this.enemies[i].rig.root);
        this.enemies.splice(i, 1);
      }
    }
    for (const rb of this.roadblockProps) {
      this.scene.remove(rb.group);
    }
    this.roadblockProps = [];
    this.rebuildDynamicColliders();
  }

  private managePoliceDispatch(): void {
    if (this.policeState.withdrawing || this.prisonState.detained) return;
    const plan = computeEscalatedPoliceResponse(
      this.policeState.stars,
      this.policeState.stage,
      this.py,
      this.policeState.searchIntensity,
    );
    if (this.policeState.stars <= 0 || plan.groundPatrolCars + plan.footOfficers + plan.airInterceptors === 0) {
      return;
    }

    const lastX = this.policeState.lastKnownX ?? this.px;
    const lastZ = this.policeState.lastKnownZ ?? this.pz;

    const activeGroundCars = this.vehicles.filter(
      (v) => v.isPolice && !v.isPoliceAir && !v.occupiedByPlayer && !v.withdrawing,
    ).length;
    if (activeGroundCars < plan.groundPatrolCars) {
      const spawns: [number, number][] = [
        [0, -45],
        [0, 45],
        [-45, 0],
        [45, 0],
        [36, -72],
        [0, -118],
        [0, 118],
        [-118, 0],
        [118, 0],
        [lastX + 42, lastZ],
        [lastX - 42, lastZ],
        [lastX, lastZ + 42],
        [lastX, lastZ - 42],
      ];
      let best = spawns[0];
      let bestScore = Infinity;
      for (const s of spawns) {
        const clamped = resolveCircleBounds(s[0], s[1], 4, PLAYABLE_RADIUS - 20);
        const d = Math.hypot(clamped.x - lastX, clamped.z - lastZ);
        if (d > 26 && d < bestScore) {
          bestScore = d;
          best = [clamped.x, clamped.z];
        }
      }
      const safeCar = resolveCircleAabbCollisionGrid(best[0], best[1], 2.1, STATIC_COLLIDER_GRID);
      const h = Math.atan2(lastX - safeCar.x, lastZ - safeCar.z);
      this.spawnVehicle(
        `pol_car_${Date.now()}_${activeGroundCars}`,
        'Surya Police Interceptor',
        'police_car',
        safeCar.x,
        safeCar.z,
        h,
        undefined,
        undefined,
        undefined,
        true,
        false,
      );
    }

    const activeAirCars = this.vehicles.filter(
      (v) => v.isPolice && v.isPoliceAir && !v.occupiedByPlayer && !v.withdrawing,
    ).length;
    if (activeAirCars < plan.airInterceptors) {
      const ang = Math.random() * Math.PI * 2;
      const airRing = resolveCircleBounds(
        lastX + Math.cos(ang) * 52,
        lastZ + Math.sin(ang) * 52,
        6,
        PLAYABLE_RADIUS - 20,
      );
      this.spawnVehicle(
        `pol_air_${Date.now()}_${activeAirCars}`,
        'Surya Sky-Patrol',
        'police_car',
        airRing.x,
        airRing.z,
        Math.atan2(lastX - airRing.x, lastZ - airRing.z),
        undefined,
        undefined,
        undefined,
        true,
        true,
      );
    }

    if (this.roadblockProps.length < plan.roadblocks) {
      const spots: [number, number, number][] = [
        [0, -30, 0],
        [30, 0, Math.PI / 2],
        [-30, 0, Math.PI / 2],
        [lastX + 28, lastZ, Math.PI / 2],
        [lastX, lastZ + 28, 0],
      ];
      for (const [rx, rz, rot] of spots) {
        if (this.roadblockProps.length >= plan.roadblocks) break;
        if (this.roadblockProps.some((r) => Math.hypot(r.x - rx, r.z - rz) < 4)) continue;
        if (Math.hypot(rx - this.px, rz - this.pz) < 12) continue;
        const g = createRoadblockProp();
        g.position.set(rx, 0, rz);
        g.rotation.y = rot;
        this.scene.add(g);
        this.roadblockProps.push({ group: g, x: rx, z: rz });
      }
      this.rebuildDynamicColliders();
    }

    const activeCops = this.enemies.filter((e) => e.kind === 'police' && e.state !== 'ko' && !e.withdrawing).length;
    if (activeCops < plan.footOfficers && Math.random() < 0.04) {
      const ang = Math.random() * Math.PI * 2;
      const copRing = resolveCircleBounds(
        lastX + Math.cos(ang) * 28,
        lastZ + Math.sin(ang) * 28,
        2,
        PLAYABLE_RADIUS - 20,
      );
      const safe = resolveCircleAabbCollisionGrid(copRing.x, copRing.z, 0.9, STATIC_COLLIDER_GRID);
      this.spawnEnemy('police', safe.x, safe.z);
    }
  }

  private updatePoliceVehicles(dt: number): void {
    const strobeA = Math.sin(this.elapsed * 16) > 0;
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      if (!v.isPolice || v.occupiedByPlayer || v.phys.wrecked) continue;

      if (v.withdrawing || this.policeState.withdrawing || this.policeState.stars <= 0) {
        v.withdrawing = true;
        v.withdrawTimer = (v.withdrawTimer ?? 10) - dt;
        if (v.rig.redBeaconMat && v.rig.blueBeaconMat) {
          v.rig.redBeaconMat.emissiveIntensity = 0.2;
          v.rig.blueBeaconMat.emissiveIntensity = 0.2;
        }
        const awayX = v.phys.x - this.px;
        const awayZ = v.phys.z - this.pz;
        const awayLen = Math.hypot(awayX, awayZ);
        const dirH = awayLen > 1 ? Math.atan2(awayX, awayZ) : v.phys.heading;
        v.phys.heading += shortestAngleDelta(v.phys.heading, dirH) * (1 - Math.exp(-3 * dt));
        if (v.isPoliceAir) {
          v.phys.flightMode = 'flying';
          v.phys.speed = THREE.MathUtils.damp(v.phys.speed, 24, 3, dt);
          v.phys.x += Math.sin(v.phys.heading) * v.phys.speed * dt;
          v.phys.z += Math.cos(v.phys.heading) * v.phys.speed * dt;
          v.phys.y += dt * 4.5;
        } else {
          v.phys.speed = THREE.MathUtils.damp(v.phys.speed, 15, 3, dt);
          v.phys.x += Math.sin(v.phys.heading) * v.phys.speed * dt;
          v.phys.z += Math.cos(v.phys.heading) * v.phys.speed * dt;
          const col = resolveCircleAabbCollisionGrid(
            v.phys.x,
            v.phys.z,
            1.55,
            STATIC_COLLIDER_GRID,
            this.dynamicColliders,
            this.openDoorIds,
          );
          if (col.collided) {
            v.phys.x = col.x;
            v.phys.z = col.z;
            v.phys.heading += 1.4 * dt;
          }
          v.phys.y = groundHeightAt(v.phys.x, v.phys.z);
        }
        this.applyVehicleVisuals(v, dt);
        if ((v.withdrawTimer ?? 0) <= 0 || awayLen > 135) {
          this.scene.remove(v.rig.root);
          this.vehicles.splice(i, 1);
        }
        continue;
      }

      if (v.rig.redBeaconMat && v.rig.blueBeaconMat) {
        v.rig.redBeaconMat.emissiveIntensity = strobeA ? 4.2 : 0.35;
        v.rig.blueBeaconMat.emissiveIntensity = strobeA ? 0.35 : 4.2;
      }

      const maxSight = 48 * this.stealthStatus.detectionMult;
      const hiddenFromAir =
        Boolean(v.isPoliceAir) &&
        (isInsideUndergroundZone(this.px, this.py, this.pz) !== null ||
          isUnderCityFlyover(this.px, this.py, this.pz) ||
          getVenueAtPosition(this.px, this.pz) !== null);
      const unitSees =
        !hiddenFromAir &&
        hasLineOfSight2DGrid(
          v.phys.x,
          v.phys.z,
          this.px,
          this.pz,
          STATIC_COLLIDER_GRID,
          this.dynamicColliders,
          v.phys.y + 1.4,
          this.py + 1.5,
        ) &&
        distance3D(v.phys.x, v.phys.y, v.phys.z, this.px, this.py, this.pz) < maxSight;

      const aiState = determineUnitAiState(
        this.policeState.stage,
        unitSees,
        Boolean(v.isRoadblock),
        this.policeState.withdrawing,
      );
      const lastX = this.policeState.lastKnownX ?? this.px;
      const lastZ = this.policeState.lastKnownZ ?? this.pz;

      let targetX = lastX;
      let targetZ = lastZ;
      if (aiState === 'pursue') {
        targetX = this.px;
        targetZ = this.pz;
      } else if (aiState === 'search') {
        v.searchAngle += dt * 0.65;
        const r = Math.min(20, this.policeState.searchRadius * 0.72);
        targetX = lastX + Math.cos(v.searchAngle) * r;
        targetZ = lastZ + Math.sin(v.searchAngle) * r;
      }

      const dx = targetX - v.phys.x;
      const dz = targetZ - v.phys.z;
      const dist = Math.max(0.1, Math.hypot(dx, dz));
      const targetH = Math.atan2(dx, dz);
      v.phys.heading += shortestAngleDelta(v.phys.heading, targetH) * (1 - Math.exp(-3.6 * dt));

      if (v.isPoliceAir) {
        v.phys.flightMode = 'flying';
        let targetAlt = Math.max(12, this.py + 6);
        const desiredAir = dist > 15 ? 21 : 9;
        v.phys.speed = THREE.MathUtils.damp(v.phys.speed, desiredAir, 3.2, dt);
        v.phys.x += Math.sin(v.phys.heading) * v.phys.speed * dt;
        v.phys.z += Math.cos(v.phys.heading) * v.phys.speed * dt;

        // Building collision / rooftop clearance for aerial police interceptors
        const airCandidates = STATIC_COLLIDER_GRID.queryCircle(v.phys.x, v.phys.z, 3.5, _airBoxScratch);
        for (let bi = 0; bi < airCandidates.length; bi++) {
          const box = airCandidates[bi];
          if (box.doorId && this.openDoorIds.has(box.doorId)) continue;
          if (v.phys.y < box.height + 1.5) {
            const minX = box.x - box.halfW - 2.0;
            const maxX = box.x + box.halfW + 2.0;
            const minZ = box.z - box.halfD - 2.0;
            const maxZ = box.z + box.halfD + 2.0;
            if (v.phys.x > minX && v.phys.x < maxX && v.phys.z > minZ && v.phys.z < maxZ) {
              targetAlt = Math.max(targetAlt, box.height + 4.0);
              const pushed = resolveCircleAabbCollision(v.phys.x, v.phys.z, 2.0, [box]);
              v.phys.x = pushed.x;
              v.phys.z = pushed.z;
            }
          }
        }
        v.phys.y += (targetAlt - v.phys.y) * Math.min(1, dt * 2.8);

        v.phys.roll = -shortestAngleDelta(v.phys.heading, targetH) * 0.25;
        v.phys.pitch = 0.08;
        this.applyVehicleVisuals(v, dt);

        // Air interceptor fires warning/pursuit bolts when in visual pursuit
        v.weaponCooldown = Math.max(0, v.weaponCooldown - dt);
        if (aiState === 'pursue' && dist < 38 && v.weaponCooldown <= 0) {
          v.weaponCooldown = 1.65;
          this.fireHostileBolt(v.phys.x, v.phys.y, v.phys.z, this.px, this.py + 1.2, this.pz, 28, 10, 0x38bdf8);
        }
        continue;
      }

      const desiredSpeed = aiState === 'roadblock' ? 0 : dist > 11.5 ? 16.5 : 0;
      v.phys.speed = THREE.MathUtils.damp(v.phys.speed, desiredSpeed, desiredSpeed === 0 ? 7.5 : 3.5, dt);
      v.rig.taillightMat.emissiveIntensity = desiredSpeed === 0 ? 5.0 : 1.6;

      v.phys.x += Math.sin(v.phys.heading) * v.phys.speed * dt;
      v.phys.z += Math.cos(v.phys.heading) * v.phys.speed * dt;
      const col = resolveCircleAabbCollisionGrid(
        v.phys.x,
        v.phys.z,
        1.55,
        STATIC_COLLIDER_GRID,
        this.dynamicColliders,
        this.openDoorIds,
      );
      if (col.collided) {
        v.phys.x = col.x;
        v.phys.z = col.z;
        v.phys.heading += 1.1 * dt;
      }

      // Keep ground police patrol cars out of deep Cyber-Ganga & Dal Lake water
      const pCarWater = getWaterSampleAt(v.phys.x, v.phys.z);
      if (pCarWater.inWater) {
        if (pCarWater.zone === 'ganga') {
          v.phys.x = v.phys.x < 89 ? 69.5 : 109.0;
          v.phys.heading += 0.9 * dt;
        } else {
          const dxDal = v.phys.x + 40;
          const dzDal = v.phys.z - 44;
          const dDal = Math.max(0.1, Math.hypot(dxDal, dzDal));
          v.phys.x = -40 + (dxDal / dDal) * 13.0;
          v.phys.z = 44 + (dzDal / dDal) * 11.0;
        }
      }

      const bnd = resolveCircleBounds(v.phys.x, v.phys.z, 1.6, PLAYABLE_RADIUS);
      v.phys.x = bnd.x;
      v.phys.z = bnd.z;
      v.phys.y = groundHeightAt(v.phys.x, v.phys.z);
      this.applyVehicleVisuals(v, dt);

      if (dist <= 14 && !v.deployedOfficers && aiState === 'pursue') {
        v.deployedOfficers = true;
        for (const side of [-2.2, 2.2]) {
          const ox = v.phys.x + Math.cos(v.phys.heading) * side;
          const oz = v.phys.z - Math.sin(v.phys.heading) * side;
          const safe = resolveCircleAabbCollision(ox, oz, 0.85, STATIC_COLLIDERS);
          this.spawnEnemy('police', safe.x, safe.z);
        }
      }
    }
  }

  private fireHostileBolt(
    sx: number,
    sy: number,
    sz: number,
    tx: number,
    ty: number,
    tz: number,
    speed: number,
    damage: number,
    colorHex: number,
  ): void {
    const slot = this.projectiles.find((p) => !p.active);
    if (!slot) return;
    _v1.set(tx - sx, ty - sy, tz - sz).normalize();
    slot.active = true;
    slot.fromPlayer = false;
    slot.x = sx;
    slot.y = sy;
    slot.z = sz;
    slot.vx = _v1.x * speed;
    slot.vy = _v1.y * speed;
    slot.vz = _v1.z * speed;
    slot.life = 2.2;
    slot.damage = damage;
    (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    slot.mesh.position.set(slot.x, slot.y, slot.z);
    slot.mesh.visible = true;
    this.audio.playLaser(0.65);
  }

  private manageRogueEnforcers(): void {
    const activeRogues = this.enemies.filter(
      (e) => e.kind !== 'police' && e.kind !== 'syndicate_gunship' && e.state !== 'ko',
    ).length;
    if (activeRogues < 3 && Math.random() < 0.025) {
      const ang = Math.random() * Math.PI * 2;
      const sx = THREE.MathUtils.clamp(Math.cos(ang) * 42, -64, 64);
      const sz = THREE.MathUtils.clamp(Math.sin(ang) * 42, -64, 64);
      const kinds: EnemyKind[] = ['swarmer', 'sniper', 'enforcer'];
      const kind = kinds[activeRogues % kinds.length];
      const safe = resolveCircleAabbCollision(sx, sz, 0.9, STATIC_COLLIDERS);
      this.spawnEnemy(kind, safe.x, safe.z);
    }
  }

  private updateEnemies(dt: number): void {
    let activeAttackers = this.enemies.filter((e) => e.state === 'windup').length;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer -= dt;
        e.rig.visorMat.emissiveIntensity = e.hitFlashTimer > 0 ? 5.2 : 1.85;
      }
      e.punchTimer = Math.max(0, e.punchTimer - dt);

      if (e.state === 'ko') {
        e.stateTimer -= dt;
        if (e.kind === 'syndicate_gunship') {
          e.y = Math.max(0, e.y - 14 * dt);
          e.rig.root.position.set(e.x, e.y, e.z);
          e.rig.root.rotation.z += dt * 2.8;
        } else {
          this.applyKoSlumpPose(e.rig, e.strafeSign * 0.6, dt);
        }
        e.rig.root.scale.setScalar(Math.max(0.05, Math.min(1, e.stateTimer / 0.35)));
        if (e.stateTimer <= 0) {
          this.scene.remove(e.rig.root);
          this.enemies.splice(i, 1);
        }
        continue;
      }

      // Syndicate Gunship aerial AI
      if (e.kind === 'syndicate_gunship') {
        const dx = this.px - e.x;
        const dz = this.pz - e.z;
        const dist = Math.max(0.1, Math.hypot(dx, dz));
        const targetH = Math.atan2(dx, dz);
        e.heading += shortestAngleDelta(e.heading, targetH) * (1 - Math.exp(-4 * dt));

        const orbitDist = 20;
        const radial = dist > orbitDist + 3 ? 9.5 : dist < orbitDist - 3 ? -7.5 : 0;
        const tvx = (dx / dist) * radial + (-dz / dist) * e.strafeSign * 8.5;
        const tvz = (dz / dist) * radial + (dx / dist) * e.strafeSign * 8.5;
        e.vx = THREE.MathUtils.damp(e.vx, tvx, 4, dt);
        e.vz = THREE.MathUtils.damp(e.vz, tvz, 4, dt);
        e.x += e.vx * dt;
        e.z += e.vz * dt;
        const desiredY = Math.max(11, Math.min(26, this.py + 8));
        e.y += (desiredY - e.y) * Math.min(1, dt * 2.5);
        e.rig.root.position.set(e.x, e.y + Math.sin(this.elapsed * 3 + i) * 0.25, e.z);
        e.rig.root.rotation.y = e.heading;
        if (e.gunshipMesh) {
          e.gunshipMesh.rotation.z = -e.strafeSign * 0.16;
        }
        e.stateTimer -= dt;
        if (e.stateTimer <= 0 && dist < 44) {
          e.stateTimer = 1.75;
          this.fireHostileBolt(e.x, e.y - 0.3, e.z, this.px, this.py + 1.2, this.pz, 26, 12, 0xf43f5e);
        }
        continue;
      }

      // Police units respect Progressive LOS, Search Area & Withdrawal!
      let targetX = this.px;
      let targetZ = this.pz;
      let canEngage = true;

      if (e.kind === 'police') {
        if (e.withdrawing || this.policeState.withdrawing || this.policeState.stars <= 0) {
          e.withdrawing = true;
          e.withdrawTimer = (e.withdrawTimer ?? 9) - dt;
          const awayX = e.x - this.px;
          const awayZ = e.z - this.pz;
          const awayD = Math.hypot(awayX, awayZ);
          if ((e.withdrawTimer ?? 0) <= 0 || awayD > 110) {
            this.scene.remove(e.rig.root);
            this.enemies.splice(i, 1);
            continue;
          }
          targetX = awayD > 0.5 ? e.x + (awayX / awayD) * 24 : e.x + 24;
          targetZ = awayD > 0.5 ? e.z + (awayZ / awayD) * 24 : e.z + 24;
          canEngage = false;
        } else {
          const distReal = Math.hypot(this.px - e.x, this.pz - e.z);
          const maxSight = 44 * this.stealthStatus.detectionMult;
          const unitSees =
            distReal < maxSight &&
            hasLineOfSight2DGrid(
              e.x,
              e.z,
              this.px,
              this.pz,
              STATIC_COLLIDER_GRID,
              this.dynamicColliders,
              e.y + 1.6,
              this.py + 1.5,
            );
          const ai = determineUnitAiState(
            this.policeState.stage,
            unitSees,
            false,
            this.policeState.withdrawing,
          );
          const lastX = this.policeState.lastKnownX ?? this.px;
          const lastZ = this.policeState.lastKnownZ ?? this.pz;

          if (ai === 'investigate') {
            targetX = lastX;
            targetZ = lastZ;
            canEngage = false;
          } else if (ai === 'search') {
            e.searchAngle += dt * 0.75;
            targetX = lastX + Math.cos(e.searchAngle) * 14;
            targetZ = lastZ + Math.sin(e.searchAngle) * 14;
            canEngage = false;
          } else if (ai === 'patrol' || ai === 'withdraw') {
            canEngage = false;
          } else if (this.surrendering || this.arrestStage === 'cuffing' || this.arrestStage === 'busted') {
            // Officers move in to arrest rather than shooting a surrendering suspect
            canEngage = false;
          }
        }
      }

      const dx = targetX - e.x;
      const dz = targetZ - e.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      const aggroRange = e.kind === 'police' ? 56 : 24;

      e.stateTimer -= dt;
      const teleMat = e.rig.telegraphRing.material as THREE.MeshBasicMaterial;
      let targetAim = 0;

      if (e.state === 'windup') {
        teleMat.opacity = 0.75;
        e.rig.telegraphRing.scale.setScalar(0.8 + Math.sin(this.elapsed * 22) * 0.15);
        const targetH = Math.atan2(dx, dz);
        e.heading += shortestAngleDelta(e.heading, targetH) * (1 - Math.exp(-14 * dt));
        e.vx = THREE.MathUtils.damp(e.vx, 0, 12, dt);
        e.vz = THREE.MathUtils.damp(e.vz, 0, 12, dt);
        targetAim = 1;
        if (e.stateTimer <= 0) {
          teleMat.opacity = 0;
          if (canEngage) {
            this.executeNpcAttack(e, dx / dist, dz / dist);
          }
          e.state = 'recover';
          e.stateTimer = 1.25;
        }
      } else {
        teleMat.opacity = 0;
        if (dist < aggroRange && (canEngage || e.kind === 'police')) {
          const targetH = Math.atan2(dx, dz);
          e.heading += shortestAngleDelta(e.heading, targetH) * (1 - Math.exp(-10 * dt));
          targetAim = e.kind === 'swarmer' || !canEngage ? 0 : 0.85;

          if (e.kind === 'swarmer') {
            const spd = 7.4;
            const tvx = (dx / dist) * spd + (-dz / dist) * e.strafeSign * 2.2;
            const tvz = (dz / dist) * spd + (dx / dist) * e.strafeSign * 2.2;
            e.vx = THREE.MathUtils.damp(e.vx, tvx, 10, dt);
            e.vz = THREE.MathUtils.damp(e.vz, tvz, 10, dt);
            if (canEngage && dist < 4.2 && e.state === 'patrol' && activeAttackers < 2) {
              e.state = 'windup';
              e.stateTimer = 0.42;
              activeAttackers++;
            }
          } else if (e.kind === 'sniper') {
            const desired = 18;
            const radial = dist > desired + 2 ? 4.8 : dist < desired - 2 ? -5.5 : 0;
            const tvx = (dx / dist) * radial + (-dz / dist) * e.strafeSign * 3.8;
            const tvz = (dz / dist) * radial + (dx / dist) * e.strafeSign * 3.8;
            e.vx = THREE.MathUtils.damp(e.vx, tvx, 10, dt);
            e.vz = THREE.MathUtils.damp(e.vz, tvz, 10, dt);
            if (canEngage && dist < 28 && e.state === 'patrol' && e.stateTimer <= 0 && activeAttackers < 2) {
              e.state = 'windup';
              e.stateTimer = 0.65;
              activeAttackers++;
            }
          } else {
            const spd = e.withdrawing ? 5.2 : canEngage ? 4.8 : 5.6;
            e.vx = THREE.MathUtils.damp(e.vx, (dx / dist) * spd, 9, dt);
            e.vz = THREE.MathUtils.damp(e.vz, (dz / dist) * spd, 9, dt);
            if (canEngage && dist < 20 && e.state === 'patrol' && e.stateTimer <= 0 && activeAttackers < 2) {
              e.state = 'windup';
              e.stateTimer = 0.55;
              activeAttackers++;
            }
          }

          if (e.state === 'recover' && e.stateTimer <= 0) {
            e.state = 'patrol';
            e.stateTimer = 1.4;
          }
        } else {
          const pdx = e.homeX + Math.cos(this.elapsed * 0.65 + i) * 5 - e.x;
          const pdz = e.homeZ + Math.sin(this.elapsed * 0.65 + i) * 5 - e.z;
          e.vx = THREE.MathUtils.damp(e.vx, pdx * 0.75, 8, dt);
          e.vz = THREE.MathUtils.damp(e.vz, pdz * 0.75, 8, dt);
          if (Math.hypot(e.vx, e.vz) > 0.25) {
            const targetH = Math.atan2(e.vx, e.vz);
            e.heading += shortestAngleDelta(e.heading, targetH) * (1 - Math.exp(-8 * dt));
          }
        }

        e.x += e.vx * dt;
        e.z += e.vz * dt;
        const col = resolveCircleAabbCollisionGrid(
          e.x,
          e.z,
          0.85,
          STATIC_COLLIDER_GRID,
          this.dynamicColliders,
          this.openDoorIds,
        );
        e.x = col.x;
        e.z = col.z;
      }

      const spd = Math.hypot(e.vx, e.vz);
      e.walkDist += spd * dt * 1.4;
      e.aimBlend = THREE.MathUtils.damp(e.aimBlend, targetAim, 12, dt);

      const sinH = Math.sin(e.heading);
      const cosH = Math.cos(e.heading);
      const moveLocalZ = (e.vx * sinH + e.vz * cosH) / 7.5;
      const moveLocalX = (e.vx * cosH - e.vz * sinH) / 7.5;

      const npcWeapon: WeaponId =
        e.kind === 'swarmer' ? 'fists' : e.kind === 'sniper' ? 'rifle' : 'pistol';

      this.animateHumanoidRig(e.rig, {
        speed: spd,
        maxSpeed: 8.5,
        walkCycle: e.walkDist,
        grounded: true,
        elapsed: this.elapsed + i * 0.7,
        weapon: npcWeapon,
        aimBlend: e.aimBlend,
        punchTimer: e.punchTimer,
        punchSide: e.punchSide,
        moveLocalX,
        moveLocalZ,
        isShielded: e.kind === 'enforcer',
      });

      e.y = groundHeightAt(e.x, e.z);
      e.rig.root.position.set(e.x, e.y, e.z);
      e.rig.root.rotation.y = e.heading;
    }
  }

  private executeNpcAttack(e: EnemyEntity, dirX: number, dirZ: number): void {
    if (e.kind !== 'police') {
      this.lastEnemyCombatAt = this.elapsed;
    }
    if (e.kind === 'swarmer') {
      e.punchTimer = 0.24;
      e.punchSide *= -1;
      e.x += dirX * 2.8;
      e.z += dirZ * 2.8;
      if (Math.hypot(this.px - e.x, this.pz - e.z) < 2.6) {
        this.damagePlayer(12);
      }
      return;
    }

    this.fireHostileBolt(
      e.x + dirX * 1.05,
      e.y + 1.38,
      e.z + dirZ * 1.05,
      this.px,
      this.py + 1.25,
      this.pz,
      e.kind === 'sniper' ? 28 : 20,
      e.kind === 'sniper' ? 14 : 11,
      e.kind === 'sniper' ? 0xf43f5e : 0xf59e0b,
    );
  }

  private damageEnemy(
    e: EnemyEntity,
    dmg: number,
    knockX: number,
    knockZ: number,
  ): void {
    e.hp -= dmg;
    e.hitFlashTimer = 0.06;
    this.hitMarkerTimer = 0.16;
    if (e.kind !== 'syndicate_gunship') {
      e.x += knockX * 0.08;
      e.z += knockZ * 0.08;
    }

    if (e.kind === 'police') {
      this.reportCrime('severe', e.x, e.y, e.z, 'Police Officer Under Fire!');
    } else {
      this.lastEnemyCombatAt = this.elapsed;
    }

    if (e.hp <= 0) {
      e.state = 'ko';
      e.stateTimer = 0.55;
      this.hitstopTimer = 0.04;
      this.trauma = Math.min(1, this.trauma + 0.35);
      this.dronesDestroyed += 1;
      this.credits += e.kind === 'syndicate_gunship' ? 350 : 150;
      this.score += e.kind === 'syndicate_gunship' ? 500 : 250;
      this.audio.playExplosion();
      this.spawnBurst(e.x, e.y + 1.3, e.z, 18, 0xf59e0b, 9);

      const m = getMissionByIndex(this.missionIndex);
      const step = m.steps[this.missionStepIndex];
      if (step?.action === 'destroy_targets' && (e.isMissionTarget || e.kind === 'syndicate_gunship' || e.kind === 'enforcer')) {
        this.missionStepProgress += 1;
        if (this.missionStepProgress >= step.targetCount) {
          this.completeCurrentMissionStep();
        }
      }
      this.emitHud();
    } else {
      this.spawnBurst(e.x, e.y + 1.3, e.z, 6, 0x22d3ee, 5);
    }
  }

  private damagePlayer(dmg: number): void {
    if (this.defeatDelayTimer > 0 || this.phase !== 'playing' || this.rollTimer > 0.14) return;
    this.trauma = Math.min(1, this.trauma + 0.32);

    if (this.activeVehicle) {
      this.activeVehicle.phys.hull = Math.max(0, this.activeVehicle.phys.hull - dmg * 0.7);
    }

    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, dmg);
      this.shield -= absorbed;
      dmg -= absorbed;
    }
    if (dmg > 0) {
      this.hp = Math.max(0, this.hp - dmg);
    }

    if (this.hp <= 0) {
      this.defeatDelayTimer = 0.55;
      this.audio.playExplosion();
      this.spawnBurst(this.px, this.py + 1, this.pz, 22, 0xf43f5e, 8);
    }
    this.emitHud();
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      // Respect height so high-altitude air combat flies cleanly over rooftops (SpatialHashGrid O(1) lookup)!
      let hitWall = false;
      const wallCandidates = STATIC_COLLIDER_GRID.queryCircle(p.x, p.z, 0.5, _projBoxScratch);
      for (let i = 0; i < wallCandidates.length; i++) {
        const c = wallCandidates[i];
        if (c.doorId && this.openDoorIds.has(c.doorId)) continue;
        if (p.y > c.height) continue;
        if (Math.abs(p.x - c.x) <= c.halfW && Math.abs(p.z - c.z) <= c.halfD) {
          hitWall = true;
          break;
        }
      }
      if (hitWall) {
        p.active = false;
        p.mesh.visible = false;
        this.spawnBurst(p.x, p.y, p.z, 5, 0x38bdf8, 4);
        continue;
      }

      if (p.fromPlayer) {
        let hitSomething = false;
        for (const e of this.enemies) {
          if (e.state === 'ko') continue;
          const hitRad = e.kind === 'syndicate_gunship' ? 2.6 : 1.35;
          const targetY = e.kind === 'syndicate_gunship' ? e.y : e.y + 1.1;
          if (Math.hypot(p.x - e.x, p.z - e.z) < hitRad && Math.abs(p.y - targetY) < 1.9) {
            p.active = false;
            p.mesh.visible = false;
            this.damageEnemy(e, p.damage, p.vx * 0.2, p.vz * 0.2);
            hitSomething = true;
            break;
          }
        }
        if (!hitSomething) {
          for (const v of this.vehicles) {
            if (v.occupiedByPlayer || v.phys.wrecked) continue;
            if (Math.hypot(p.x - v.phys.x, p.z - v.phys.z) < 2.2 && Math.abs(p.y - (v.phys.y + 0.9)) < 1.5) {
              p.active = false;
              p.mesh.visible = false;
              v.phys.hull = Math.max(0, v.phys.hull - p.damage);
              this.hitMarkerTimer = 0.16;
              this.spawnBurst(p.x, p.y, p.z, 8, 0xfbbf24, 5);
              if (v.isPolice) {
                this.reportCrime('severe', v.phys.x, v.phys.y, v.phys.z, 'Police Interceptor Under Fire!');
              }
              if (v.phys.hull <= 0) {
                v.phys.wrecked = true;
                this.audio.playExplosion();
                this.spawnBurst(v.phys.x, v.phys.y + 1, v.phys.z, 22, 0xf97316, 9);
                this.credits += 200;
              }
              hitSomething = true;
              break;
            }
          }
        }
        if (!hitSomething) {
          for (const d of this.destructibles) {
            if (d.knocked) continue;
            if (Math.hypot(p.x - d.x, p.z - d.z) < 0.9 && Math.abs(p.y - (d.y + 0.5)) < 1.0) {
              p.active = false;
              p.mesh.visible = false;
              this.knockDestructible(d, p.vx * 0.16, p.vz * 0.16);
              hitSomething = true;
              break;
            }
          }
        }
        if (!hitSomething) {
          for (const c of this.civilians) {
            if (c.koTimer > 0) continue;
            if (Math.hypot(p.x - c.x, p.z - c.z) < 1.15 && p.y < 2.2) {
              p.active = false;
              p.mesh.visible = false;
              this.hurtCivilian(c, p.damage);
              break;
            }
          }
        }
      } else {
        if (
          Math.hypot(p.x - this.px, p.z - this.pz) < (this.activeVehicle ? 2.0 : 0.95) &&
          Math.abs(p.y - (this.py + 1.1)) < 1.8
        ) {
          p.active = false;
          p.mesh.visible = false;
          this.damagePlayer(p.damage);
        }
      }
    }
  }

  private updatePickupsVisual(dt: number): void {
    for (const c of this.pickups) {
      if (c.collected) continue;
      c.mesh.rotation.y += dt * 1.8;
      c.mesh.position.y = c.y + Math.sin(this.elapsed * 3 + c.x) * 0.24;
    }
  }

  private updatePickups(dt: number): void {
    this.updatePickupsVisual(dt);
    const m = getMissionByIndex(this.missionIndex);
    const step = m.steps[this.missionStepIndex];

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const c = this.pickups[i];
      if (c.collected) {
        if (!c.isSkyCore) {
          c.respawnTimer -= dt;
          if (c.respawnTimer <= 0) {
            c.collected = false;
            c.mesh.visible = true;
          }
        }
        continue;
      }
      const dist = distance3D(c.x, c.y + 1.0, c.z, this.px, this.py + 1.0, this.pz);
      if (dist < (c.isSkyCore ? 4.8 : c.isRelic ? 3.2 : 2.2)) {
        c.collected = true;
        c.respawnTimer = c.isRelic ? 999999 : 14;
        c.mesh.visible = false;
        this.coresCollected += 1;
        this.credits += c.isRelic ? 500 : 250;
        this.score += c.isRelic ? 500 : 300;
        this.hp = Math.min(this.maxHp, this.hp + (c.isRelic ? 30 : 15));
        if (c.isRelic) {
          this.shield = Math.min(this.maxShield, this.shield + 35);
          if (c.relicId) {
            this.collectedRelicIds.add(c.relicId);
            this.saveProgress();
          }
          this.showToast(
            `Relic Found (${this.collectedRelicIds.size}/${EXPLORATION_RELICS.length}): ${c.relicName ?? 'Surya Relic'} (+₹500)`,
          );
        }
        this.audio.playPickup(this.coresCollected);
        this.spawnBurst(c.x, c.y + 1.3, c.z, c.isRelic ? 20 : 14, c.isRelic ? 0xec4899 : 0xfbbf24, 6);

        if (c.isSkyCore && step?.action === 'collect_sky_cores') {
          this.missionStepProgress += 1;
          if (this.missionStepProgress >= step.targetCount) {
            this.completeCurrentMissionStep();
          } else {
            this.showToast(`Telemetry Core ${this.missionStepProgress}/${step.targetCount} Secured!`);
          }
        }
        this.emitHud();
      }
    }
  }

  // --- STORYLINE CAMPAIGN PROGRESSION ---
  private onMissionStepActivated(): void {
    const m = getMissionByIndex(this.missionIndex);
    const step = m.steps[this.missionStepIndex];
    if (!step) return;

    if (step.action === 'collect_sky_cores') {
      const spots: [number, number, number][] =
        m.id === 'story_m4'
          ? [
              [430, 1.4, 405],
              [525, 1.4, 405],
              [470, 1.4, 615],
            ]
          : [
              [0, 16, -20],
              [-30, 19, -30],
              [30, 21, -28],
            ];
      spots.forEach(([sx, sy, sz], idx) => {
        const mesh = createCorePickup();
        mesh.scale.setScalar(1.45);
        mesh.position.set(sx, sy, sz);
        this.scene.add(mesh);
        this.pickups.push({
          id: `skycore_${m.id}_${idx}`,
          mesh,
          x: sx,
          y: sy,
          z: sz,
          collected: false,
          respawnTimer: 999,
          isSkyCore: true,
        });
      });
    } else if (step.action === 'destroy_targets') {
      if (m.id === 'story_m4') {
        this.spawnEnemy('syndicate_gunship', 430, 405, 15, true);
        this.spawnEnemy('syndicate_gunship', 505, 420, 17, true);
        this.spawnEnemy('enforcer', 405, 405, undefined, true);
        this.spawnEnemy('enforcer', 455, 405, undefined, true);
        this.spawnEnemy('enforcer', 495, 405, undefined, true);
        this.showToast('Harbour Dock Security & Gunships Engaged!');
      } else if (m.id === 'story_m5') {
        this.spawnEnemy('syndicate_gunship', -608, 372, 15, true);
        this.spawnEnemy('syndicate_gunship', -590, 390, 18, true);
        this.spawnEnemy('enforcer', -580, 360, undefined, true);
        this.spawnEnemy('enforcer', -595, 385, undefined, true);
        this.spawnEnemy('enforcer', -625, 365, undefined, true);
        this.showToast('Kala Pani Max Warden Squadron Alerted!');
      } else if (m.id === 'story_m6') {
        this.spawnEnemy('syndicate_gunship', 46, -542, 15, true);
        this.spawnEnemy('enforcer', 34, -536, undefined, true);
        this.spawnEnemy('enforcer', 54, -536, undefined, true);
        this.spawnEnemy('enforcer', 46, -552, undefined, true);
        this.showToast('Maya Club Syndicate Strike Captains Engaged!');
      } else if (m.id === 'story_m7') {
        this.spawnEnemy('syndicate_gunship', 490, -395, 16, true);
        this.spawnEnemy('syndicate_gunship', 550, -408, 19, true);
        this.spawnEnemy('syndicate_gunship', 610, -382, 18, true);
        this.spawnEnemy('enforcer', 475, -395, undefined, true);
        this.spawnEnemy('enforcer', 525, -388, undefined, true);
        this.spawnEnemy('enforcer', 575, -402, undefined, true);
        this.showToast('Rana Escape Fleet Deployed on Runway 09/27!');
      } else {
        this.spawnEnemy('syndicate_gunship', 32, -32, 14, true);
        this.spawnEnemy('syndicate_gunship', 42, -40, 17, true);
        this.spawnEnemy('enforcer', 35, -34, undefined, true);
        this.spawnEnemy('enforcer', 39, -38, undefined, true);
        this.showToast('Rana Syndicate Gunships & Enforcers Engaged!');
      }
    }
  }

  private checkStoryMissionProgress(): void {
    const m = getMissionByIndex(this.missionIndex);
    const step = m.steps[this.missionStepIndex];
    if (!step || step.action === 'free_roam') return;

    if (step.action === 'reach_contact') {
      const d = Math.hypot(this.px - step.targetX, this.pz - step.targetZ);
      if (d <= step.radius) {
        this.completeCurrentMissionStep();
      }
    } else if (step.action === 'reach_zone') {
      const d = Math.hypot(this.px - step.targetX, this.pz - step.targetZ);
      if (d <= step.radius) {
        this.completeCurrentMissionStep();
      }
    } else if (step.action === 'evade_police') {
      if (this.vaultAlarmDelay <= 0 && this.policeState.stars === 0) {
        this.completeCurrentMissionStep();
      }
    } else if (step.action === 'return_safehouse') {
      const inside = getVenueAtPosition(this.px, this.pz);
      const d = Math.hypot(this.px - step.targetX, this.pz - step.targetZ);
      if ((inside?.kind === 'safehouse' || d <= step.radius) && this.policeState.stars === 0) {
        this.completeCurrentMissionStep();
      }
    } else if (step.action === 'board_flying_vehicle') {
      if (
        this.activeVehicle &&
        (this.activeVehicle.phys.flightMode === 'takeoff' ||
          this.activeVehicle.phys.flightMode === 'flying')
      ) {
        this.completeCurrentMissionStep();
      }
    }
  }

  private completeCurrentMissionStep(): void {
    const m = getMissionByIndex(this.missionIndex);
    const step = m.steps[this.missionStepIndex];
    const cutsceneOnDone = step?.triggerCutsceneOnComplete;

    if (this.missionStepIndex + 1 < m.steps.length) {
      this.missionStepIndex += 1;
      this.missionStepProgress = 0;
      this.onMissionStepActivated();
      this.updateBeaconVisual();
      const nextStep = m.steps[this.missionStepIndex];
      this.showToast(nextStep.label);
      if (cutsceneOnDone) {
        this.startCutscene(cutsceneOnDone);
      }
      this.emitHud();
      return;
    }

    // Whole mission complete!
    this.credits += m.rewardCredits;
    this.score += m.rewardCredits;
    this.missionsCompleted += 1;
    this.missionIndex = Math.min(CAMPAIGN_MISSIONS.length - 1, this.missionIndex + 1);
    this.highestMissionUnlocked = Math.max(this.highestMissionUnlocked, this.missionIndex);
    this.saveProgress();
    this.missionStepIndex = 0;
    this.missionStepProgress = 0;
    this.audio.playPickup(4);
    this.onMissionStepActivated();
    this.updateBeaconVisual();

    if (cutsceneOnDone) {
      this.startCutscene(cutsceneOnDone);
    } else {
      const nextM = getMissionByIndex(this.missionIndex);
      if (nextM.introCutscene) {
        this.startCutscene(nextM.introCutscene);
      } else {
        this.showToast(`${m.code} Complete! +₹${m.rewardCredits}`);
      }
    }
    this.emitHud();
  }

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    hexColor: number,
    speed: number,
  ): void {
    let spawned = 0;
    for (let i = 0; i < PARTICLE_POOL_SIZE && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        const a = Math.random() * Math.PI * 2;
        const up = Math.random() * 0.9 + 0.2;
        const spd = (0.4 + Math.random() * 0.8) * speed;
        p.vx = Math.cos(a) * spd;
        p.vy = up * spd;
        p.vz = Math.sin(a) * spd;
        p.maxLife = 0.35 + Math.random() * 0.35;
        p.life = p.maxLife;
        p.scale = 0.8 + Math.random() * 0.9;
        p.color.setHex(hexColor);
        spawned++;
      }
    }
  }

  private updateParticles(dt: number): void {
    let dirty = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _scaleVec.set(0, 0, 0);
        _v1.set(0, -10, 0);
        _quat.identity();
        _mat4.compose(_v1, _quat, _scaleVec);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vy -= 12 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const ratio = p.life / p.maxLife;
      _v1.set(p.x, p.y, p.z);
      _euler.set(p.life * 6, p.life * 4, 0);
      _quat.setFromEuler(_euler);
      _scaleVec.setScalar(p.scale * ratio);
      _mat4.compose(_v1, _quat, _scaleVec);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (dirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private updateCamera(dt: number): void {
    const insideVenue = !this.activeVehicle ? getVenueAtPosition(this.px, this.pz) : null;
    const isFlying = Boolean(this.activeVehicle && this.activeVehicle.phys.flightMode !== 'ground');
    const aiming = (this.input.isRightAiming || this.input.virtualAim) && !this.activeVehicle;
    const speedAbs = this.activeVehicle
      ? Math.abs(this.activeVehicle.phys.speed)
      : Math.hypot(this.pvx, this.pvz);

    if (this.cameraMode === 'first_person') {
      if (Math.abs(this.camera.near - 0.12) > 0.01) {
        this.camera.near = 0.12;
        this.camera.updateProjectionMatrix();
      }
      this.playerRig.headPivot.visible = false;

      const fpPose = computeFirstPersonCameraPose({
        px: this.px,
        py: this.py,
        pz: this.pz,
        yaw: this.camYaw,
        pitch: this.camPitch,
        crouching: this.crouching,
        inVehicle: Boolean(this.activeVehicle),
        vehicleKind: this.activeVehicle?.kind ?? null,
        vehicleHeading: this.activeVehicle?.phys.heading ?? 0,
        vehiclePitch: this.activeVehicle?.phys.pitch ?? 0,
        vehicleRoll: this.activeVehicle?.phys.roll ?? 0,
      });

      this.camCurrentPos.set(fpPose.eye.x, fpPose.eye.y, fpPose.eye.z);
      this.camTarget.set(fpPose.lookTarget.x, fpPose.lookTarget.y, fpPose.lookTarget.z);
      this.camera.position.copy(this.camCurrentPos);
    } else {
      if (Math.abs(this.camera.near - 0.25) > 0.01) {
        this.camera.near = 0.25;
        this.camera.updateProjectionMatrix();
      }
      if (!this.activeVehicle) {
        this.playerRig.headPivot.visible = true;
      }

      const ideal = computeThirdPersonCameraIdeal({
        px: this.px,
        py: this.py,
        pz: this.pz,
        yaw: this.camYaw,
        pitch: this.camPitch,
        distance: this.camDistance,
        crouching: this.crouching,
        inVehicle: Boolean(this.activeVehicle),
        isFlying,
        insideVenue: Boolean(insideVenue),
        aiming,
      });

      this.camTarget.x = THREE.MathUtils.damp(this.camTarget.x, ideal.target.x, 14, dt);
      this.camTarget.y = THREE.MathUtils.damp(this.camTarget.y, ideal.target.y, 14, dt);
      this.camTarget.z = THREE.MathUtils.damp(this.camTarget.z, ideal.target.z, 14, dt);

      const resolved = resolveRayAabbObstruction(
        { x: this.camTarget.x, y: this.camTarget.y, z: this.camTarget.z },
        ideal.idealPos,
        this.getActiveColliders(),
        this.openDoorIds,
        1.55,
        0.4,
      );
      _v2.set(resolved.x, resolved.y, resolved.z);

      _v3.copy(_v2).sub(this.camTarget);
      const desiredDist = _v3.length();
      if (desiredDist > 0.1) {
        _v3.divideScalar(desiredDist);
        this.cameraRaycaster.set(this.camTarget, _v3);
        this.cameraRaycaster.far = desiredDist;
        const hits = this.cameraRaycaster.intersectObjects(this.raycastObstacles, false);
        if (hits.length > 0 && hits[0].distance < desiredDist) {
          const pulled = Math.max(1.55, hits[0].distance - 0.42);
          _v2.copy(this.camTarget).addScaledVector(_v3, pulled);
        }
      }

      this.camCurrentPos.x = THREE.MathUtils.damp(this.camCurrentPos.x, _v2.x, 12, dt);
      this.camCurrentPos.y = THREE.MathUtils.damp(this.camCurrentPos.y, _v2.y, 12, dt);
      this.camCurrentPos.z = THREE.MathUtils.damp(this.camCurrentPos.z, _v2.z, 12, dt);
      this.camera.position.copy(this.camCurrentPos);
    }

    const targetFov = computeDynamicCameraFov({
      mode: this.cameraMode,
      inVehicle: Boolean(this.activeVehicle),
      speedAbs,
      sprinting: this.sprinting,
      aiming,
    });
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 10, dt);
      this.camera.updateProjectionMatrix();
    }

    this.camera.lookAt(this.camTarget);

    if (this.trauma > 0.001) {
      const shake = this.trauma * this.trauma * 0.08;
      this.camera.rotation.z += (Math.random() * 2 - 1) * shake;
      this.camera.rotation.x += (Math.random() * 2 - 1) * shake * 0.6;
      this.trauma = Math.max(0, this.trauma - dt * 1.8);
    }
  }

  public emitHud(): void {
    let nearbyVehicleName: string | null = null;
    if (!this.activeVehicle) {
      let minD = 4.9;
      for (const v of this.vehicles) {
        if (v.phys.wrecked) continue;
        const d = Math.hypot(v.phys.x - this.px, v.phys.z - this.pz);
        if (d < minD) {
          minD = d;
          nearbyVehicleName = v.name;
        }
      }
    }

    const nearbyPrompt = this.findNearbyInteractPrompt();
    const insideVenueDef = getVenueAtPosition(this.px, this.pz);
    const activeVenueDef = this.activeVenue
      ? ENTERABLE_VENUES.find((v) => v.kind === this.activeVenue) || null
      : null;

    const m = getMissionByIndex(this.missionIndex);
    const step = m.steps[this.missionStepIndex] ?? m.steps[0];
    const isFreeRoam = m.id === 'free_roam';
    const gps = isFreeRoam
      ? { x: step.targetX, y: step.targetY, z: step.targetZ, isAirborne: false }
      : this.getActiveMissionGpsTarget(step);
    const distMeters = step
      ? Math.round(distance3D(this.px, this.py, this.pz, gps.x, gps.y, gps.z))
      : 0;
    const verticalDelta = Math.round(gps.y - this.py);

    // Relative horizontal bearing from current camera look forward vector (-180..180 deg)
    const camFwdX = -Math.sin(this.camYaw);
    const camFwdZ = -Math.cos(this.camYaw);
    const toTargetX = gps.x - this.px;
    const toTargetZ = gps.z - this.pz;
    const camAngle = Math.atan2(camFwdX, camFwdZ);
    const targetAngle = Math.atan2(toTargetX, toTargetZ);
    const waypointBearingDeg = Math.round(
      THREE.MathUtils.radToDeg(shortestAngleDelta(targetAngle, camAngle)),
    );

    // 3D viewport projection for on-screen & edge directional arrow indicator
    let waypointScreenX: number | null = null;
    let waypointScreenY: number | null = null;
    let waypointOnScreen = false;
    if (!isFreeRoam && this.phase === 'playing') {
      this.camera.updateMatrixWorld();
      _v3.set(gps.x, gps.y + (gps.isAirborne ? 1.5 : 1.8), gps.z).project(this.camera);
      const inFront = _v3.z >= -1 && _v3.z <= 1;
      const sx = inFront ? (_v3.x + 1) * 0.5 : (1 - _v3.x) * 0.5;
      const sy = inFront ? (1 - _v3.y) * 0.5 : 0.88;
      waypointScreenX = Number(sx.toFixed(4));
      waypointScreenY = Number(sy.toFixed(4));
      waypointOnScreen = inFront && sx >= 0.06 && sx <= 0.94 && sy >= 0.08 && sy <= 0.9;
    }

    const missionState: MissionStateSnapshot = {
      missionId: m.id,
      code: m.code,
      title: m.title,
      storyContext: m.storyContext,
      stepIndex: this.missionStepIndex,
      totalSteps: m.steps.length,
      stepLabel: step.label,
      stepDetail: step.detail,
      stepProgress: this.missionStepProgress,
      stepTarget: step.targetCount,
      waypointX: gps.x,
      waypointY: gps.y,
      waypointZ: gps.z,
      waypointIsAirborne: gps.isAirborne,
      waypointVerticalDelta: verticalDelta,
      waypointBearingDeg,
      waypointScreenX,
      waypointScreenY,
      waypointOnScreen,
      distanceMeters: distMeters,
      isFreeRoam,
      failReason: this.missionFailReason,
    };

    let activeCutscene: ActiveCutsceneSnapshot | null = null;
    if (this.activeCutsceneId) {
      const script = CUTSCENES[this.activeCutsceneId];
      const beat = script.beats[this.cutsceneBeatIndex];
      if (beat) {
        activeCutscene = {
          id: script.id,
          title: script.title,
          beatIndex: this.cutsceneBeatIndex,
          totalBeats: script.beats.length,
          speaker: beat.speaker,
          speakerRole: beat.speakerRole,
          dialogue: beat.dialogue,
          progress: Math.min(1, this.cutsceneBeatTimer / Math.max(0.5, beat.durationSec)),
        };
      }
    }

    const blips: MinimapBlip[] = [];
    for (const v of ENTERABLE_VENUES) {
      blips.push({ x: v.x, z: v.z, kind: v.kind });
    }
    for (const v of this.vehicles) {
      if (!v.occupiedByPlayer && !v.phys.wrecked) {
        blips.push({
          x: v.phys.x,
          z: v.phys.z,
          kind: v.isPolice ? (v.isPoliceAir ? 'police_air' : 'police') : 'vehicle',
          heading: v.phys.heading,
          altitude: v.phys.y,
        });
      }
    }
    for (const e of this.enemies) {
      if (e.state !== 'ko') {
        blips.push({
          x: e.x,
          z: e.z,
          kind:
            e.kind === 'police'
              ? 'police'
              : e.kind === 'syndicate_gunship'
                ? 'enemy_vehicle'
                : 'enemy',
          altitude: e.y,
        });
      }
    }
    for (const c of this.civilians) {
      if (c.koTimer <= 0 && c.witnessTimer > 0) {
        blips.push({ x: c.x, z: c.z, kind: 'witness' });
      }
    }
    for (const rb of this.roadblockProps) {
      blips.push({ x: rb.x, z: rb.z, kind: 'roadblock' });
    }
    for (const c of this.pickups) {
      if (!c.collected) {
        blips.push({ x: c.x, z: c.z, kind: 'core', altitude: c.y });
      }
    }
    if (!missionState.isFreeRoam) {
      blips.push({ x: gps.x, z: gps.z, kind: 'waypoint', altitude: gps.y });
    }

    const rawSpeed = this.activeVehicle
      ? Math.abs(this.activeVehicle.phys.speed) * 4.2
      : Math.hypot(this.pvx, this.pvz) * 3.6;

    const policeActiveCount =
      this.vehicles.filter((v) => v.isPolice && !v.occupiedByPlayer && !v.phys.wrecked).length +
      this.enemies.filter((e) => e.kind === 'police' && e.state !== 'ko').length;
    const activeWitnessCount = this.civilians.filter((c) => c.koTimer <= 0 && c.witnessTimer > 0).length;

    const vPhys = this.activeVehicle?.phys ?? null;
    const vSpec = this.activeVehicle ? VEHICLE_SPECS[this.activeVehicle.kind] : null;

    const activeInteraction: ActiveInteractionSnapshot | null = this.interactionState.active
      ? {
          id: this.interactionState.active.target.id,
          kind: this.interactionState.active.target.kind,
          label: this.interactionState.active.target.label,
          phase: this.interactionState.active.phase,
          progress: Math.min(
            1,
            this.interactionState.active.elapsedActive /
              Math.max(0.25, this.interactionState.active.totalDuration),
          ),
          cancellable: this.interactionState.active.target.cancellable,
        }
      : null;

    this.onHudUpdate({
      phase: this.phase,
      outcome: this.outcome,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      shield: Math.round(this.shield),
      maxShield: this.maxShield,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      hunger: Math.round(this.hunger),
      strengthLevel: this.strengthLevel,
      speedBonus: this.speedBonus,
      damageMultiplier: this.damageMultiplier,
      crouching: this.crouching,
      sprinting: this.sprinting,
      climbing: this.climbing,
      swimming: this.inWater,
      rolling: this.rollTimer > 0,
      aiming: Boolean((this.input?.isRightAiming || this.input?.virtualAim) && !this.activeVehicle),
      meleeComboStage: this.meleeCombo.stage,
      credits: Math.round(this.credits),
      score: Math.round(this.score),
      wantedStars: this.policeState.stars,
      wantedHeat: Math.round(this.policeState.heat),
      suspicionLevel: Math.round(this.policeState.suspicion),
      policeStage: this.policeState.stage,
      policeActiveCount,
      activeWitnessCount,
      searchCenterX: this.policeState.lastKnownX,
      searchCenterZ: this.policeState.lastKnownZ,
      searchRadius: this.policeState.searchRadius,
      searchRemainingSec: Math.ceil(this.policeState.searchTimer),
      searchIntensity: Number(this.policeState.searchIntensity.toFixed(2)),
      policeWithdrawing: this.policeState.withdrawing,
      stealthStatus: { ...this.stealthStatus },
      arrestStage: this.arrestStage,
      arrestProgress: Number(this.arrestProgress.toFixed(2)),
      canSurrender:
        this.phase === 'playing' &&
        this.policeState.stars > 0 &&
        !this.prisonState.detained &&
        this.arrestStage !== 'busted',
      prisonState: { ...this.prisonState },
      district: getDistrictAt(this.px, this.pz),
      activeWeapon: this.activeWeapon,
      unlockedWeapons: [...this.unlockedWeapons],
      hitMarker: this.hitMarkerTimer > 0,
      inVehicle: Boolean(this.activeVehicle),
      vehicleName: this.activeVehicle ? this.activeVehicle.name : 'On Foot',
      vehicleKind: this.activeVehicle ? this.activeVehicle.kind : null,
      vehicleHull: vPhys ? Math.round(vPhys.hull) : 100,
      vehicleMaxHull: vSpec ? vSpec.maxHull : 100,
      vehicleFlightMode: vPhys ? vPhys.flightMode : 'ground',
      vehicleAltitude: vPhys ? Math.max(0, Math.round(vPhys.y - groundHeightAt(vPhys.x, vPhys.z))) : 0,
      hoverLock: vPhys ? vPhys.hoverLock : true,
      vehicleWeaponReady: this.activeVehicle ? this.activeVehicle.weaponCooldown <= 0 : false,
      speedKmh: Math.round(rawSpeed),
      boostCharge: vPhys ? Math.round(vPhys.boostCharge) : 100,
      nearbyVehicleName,
      nearbyPrompt,
      activeInteraction,
      outfitName: PLAYER_OUTFITS[this.currentOutfitIndex].name,
      activeVenue: this.activeVenue,
      activeVenueName: activeVenueDef ? activeVenueDef.name : null,
      insideVenue: insideVenueDef ? insideVenueDef.kind : null,
      missionTitle: step.label,
      missionProgress: this.missionStepProgress,
      missionTarget: step.targetCount,
      missionsCompleted: this.missionsCompleted,
      dronesDestroyed: this.dronesDestroyed,
      coresCollected: this.coresCollected,
      relicsCollected: this.collectedRelicIds.size,
      totalRelics: EXPLORATION_RELICS.length,
      highestMissionUnlocked: this.highestMissionUnlocked,
      missionState,
      activeCutscene,
      timeOfDayHours: Number(this.timeOfDayHours.toFixed(1)),
      weather: this.settings.weather,
      settings: { ...this.settings },
      muted: this.audio.isMuted(),
      playerX: this.px,
      playerY: this.py,
      playerZ: this.pz,
      playerHeading: this.pHeading,
      cameraMode: this.cameraMode,
      pointerLocked: this.input?.isPointerLocked() ?? false,
      blips,
      toastMessage: this.toastMessage,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.input?.dispose();
    delete (window as unknown as Record<string, unknown>).__suryaDebug;

    this.audio.dispose();
    this.waterSystem?.dispose();
    this.worldStreamer?.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry && !this.assetRegistry.isTracked(mesh.geometry)) {
          mesh.geometry.dispose();
        }
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((mat) => {
            if (!this.assetRegistry.isTracked(mat)) mat.dispose();
          });
        } else if (mesh.material && !this.assetRegistry.isTracked(mesh.material)) {
          mesh.material.dispose();
        }
      }
    });
    this.assetRegistry.disposeAll();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
