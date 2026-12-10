import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { detectIsTouchDevice, useViewportMetrics } from './components/deviceDetect';
import { SuryaEngine } from './game/SuryaEngine';
import { CAMPAIGN_MISSIONS, DEFAULT_GAME_SETTINGS } from './game/storyData';
import type { GameSettings, HudSnapshot, WeaponId } from './game/types';

const FIRST_MISSION = CAMPAIGN_MISSIONS[0];
const FIRST_STEP = FIRST_MISSION.steps[0];

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  outcome: 'none',
  hp: 100,
  maxHp: 100,
  shield: 100,
  maxShield: 100,
  stamina: 100,
  maxStamina: 100,
  hunger: 85,
  strengthLevel: 1,
  speedBonus: 0,
  damageMultiplier: 1,
  crouching: false,
  sprinting: false,
  climbing: false,
  swimming: false,
  rolling: false,
  aiming: false,
  meleeComboStage: 0,
  credits: 500,
  score: 0,
  wantedStars: 0,
  wantedHeat: 0,
  suspicionLevel: 0,
  policeStage: 'none',
  policeActiveCount: 0,
  activeWitnessCount: 0,
  searchCenterX: null,
  searchCenterZ: null,
  searchRadius: 0,
  searchRemainingSec: 0,
  searchIntensity: 0,
  policeWithdrawing: false,
  stealthStatus: {
    concealed: false,
    reason: null,
    detectionMult: 1,
    disguised: false,
    vehicleSwapped: false,
  },
  arrestStage: 'none',
  arrestProgress: 0,
  canSurrender: false,
  prisonState: {
    detained: false,
    facilityName: 'Kala Pani Correctional',
    sentenceRemainingSec: 0,
    bailCost: 0,
    gateUnlocked: false,
    weaponsConfiscated: false,
  },
  district: 'Chakra Plaza',
  activeWeapon: 'pistol',
  unlockedWeapons: ['fists', 'pistol', 'rifle'],
  hitMarker: false,
  inVehicle: false,
  vehicleName: 'On Foot',
  vehicleKind: null,
  vehicleHull: 0,
  vehicleMaxHull: 0,
  vehicleFlightMode: 'ground',
  vehicleAltitude: 0,
  hoverLock: false,
  vehicleWeaponReady: false,
  speedKmh: 0,
  boostCharge: 100,
  nearbyVehicleName: null,
  nearbyPrompt: null,
  activeInteraction: null,
  outfitName: 'Courier Saffron',
  activeVenue: null,
  activeVenueName: null,
  insideVenue: null,
  missionTitle: FIRST_MISSION.title,
  missionProgress: 0,
  missionTarget: FIRST_STEP.targetCount,
  missionsCompleted: 0,
  dronesDestroyed: 0,
  coresCollected: 0,
  relicsCollected: 0,
  totalRelics: 10,
  highestMissionUnlocked: 0,
  missionState: {
    missionId: FIRST_MISSION.id,
    code: FIRST_MISSION.code,
    title: FIRST_MISSION.title,
    storyContext: FIRST_MISSION.storyContext,
    stepIndex: 0,
    totalSteps: FIRST_MISSION.steps.length,
    stepLabel: FIRST_STEP.label,
    stepDetail: FIRST_STEP.detail,
    stepProgress: 0,
    stepTarget: FIRST_STEP.targetCount,
    waypointX: FIRST_STEP.targetX,
    waypointY: FIRST_STEP.targetY,
    waypointZ: FIRST_STEP.targetZ,
    waypointIsAirborne: FIRST_STEP.targetY > 3.5,
    waypointVerticalDelta: Math.round(FIRST_STEP.targetY),
    waypointBearingDeg: 0,
    waypointScreenX: null,
    waypointScreenY: null,
    waypointOnScreen: false,
    distanceMeters: 0,
    isFreeRoam: false,
    failReason: null,
  },
  activeCutscene: null,
  timeOfDayHours: 17.6,
  weather: DEFAULT_GAME_SETTINGS.weather,
  settings: { ...DEFAULT_GAME_SETTINGS },
  muted: false,
  playerX: 0,
  playerY: 0,
  playerZ: 14,
  playerHeading: Math.PI,
  cameraMode: 'third_person',
  pointerLocked: false,
  blips: [],
  toastMessage: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SuryaEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const viewport = useViewportMetrics();

  const hudSetterRef = useRef(setHud);
  hudSetterRef.current = setHud;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    let engine: SuryaEngine | null = null;
    try {
      engine = new SuryaEngine(
        container,
        (snapshot) => {
          hudSetterRef.current(snapshot);
        },
        autostart,
      );
      engine.setTouchAimMode(detectIsTouchDevice());
      engineRef.current = engine;
    } catch {
      setWebglError(true);
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setTouchAimMode(viewport.isTouchDevice);
  }, [viewport.isTouchDevice]);

  const handleStart = useCallback(() => {
    engineRef.current?.startGame();
  }, []);

  const handleStartMission = useCallback((idx: number) => {
    engineRef.current?.startMissionByIndex(idx);
  }, []);

  const handleStartFreeRoam = useCallback(() => {
    engineRef.current?.startFreeRoam();
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleRestart = useCallback(() => {
    engineRef.current?.restartGame();
  }, []);

  const handleTitle = useCallback(() => {
    engineRef.current?.returnToTitle();
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleOpenSettings = useCallback(() => {
    setInventoryOpen(false);
    setSettingsOpen(true);
  }, []);

  const handleCloseSettings = useCallback(() => {
    setSettingsOpen(false);
  }, []);

  const handleOpenInventory = useCallback(() => {
    setSettingsOpen(false);
    setInventoryOpen(true);
  }, []);

  const handleCloseInventory = useCallback(() => {
    setInventoryOpen(false);
  }, []);

  const handleToggleCameraMode = useCallback(() => {
    engineRef.current?.toggleCameraMode();
  }, []);

  useEffect(() => {
    const modalOpen = settingsOpen || inventoryOpen;
    engineRef.current?.setExternalModalOpen(modalOpen);
    const onKey = (e: KeyboardEvent) => {
      if (modalOpen) {
        if (e.code === 'Escape' || (inventoryOpen && e.code === 'KeyI')) {
          e.preventDefault();
          e.stopPropagation();
          setSettingsOpen(false);
          setInventoryOpen(false);
        }
        return;
      }
      if (
        e.code === 'KeyI' &&
        (hud.phase === 'playing' || hud.phase === 'paused') &&
        !hud.activeVenue &&
        !hud.activeInteraction
      ) {
        e.preventDefault();
        e.stopPropagation();
        setInventoryOpen(true);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [settingsOpen, inventoryOpen, hud.phase, hud.activeVenue, hud.activeInteraction]);

  const handleUpdateSettings = useCallback((partial: Partial<GameSettings>) => {
    engineRef.current?.updateSettings(partial);
  }, []);

  const handleNextCutscene = useCallback(() => {
    engineRef.current?.advanceCutsceneBeat();
  }, []);

  const handleSkipCutscene = useCallback(() => {
    engineRef.current?.skipCutscene();
  }, []);

  const handleBoardVehicle = useCallback(() => {
    engineRef.current?.triggerBoardAction();
  }, []);

  const handleToggleFlight = useCallback(() => {
    engineRef.current?.triggerFlightToggleAction();
  }, []);

  const handleToggleHover = useCallback(() => {
    engineRef.current?.triggerHoverToggleAction();
  }, []);

  const handleInteract = useCallback(() => {
    engineRef.current?.triggerInteractAction();
  }, []);

  const handleCloseVenue = useCallback(() => {
    engineRef.current?.closeVenue();
  }, []);

  const handleBuyShopItem = useCallback((itemId: string) => {
    engineRef.current?.buyShopItem(itemId);
  }, []);

  const handleBuyFoodItem = useCallback((itemId: string) => {
    engineRef.current?.buyFoodItem(itemId);
  }, []);

  const handleTrainGym = useCallback((exerciseId: string) => {
    engineRef.current?.trainGymExercise(exerciseId);
  }, []);

  const handleRestSafehouse = useCallback((mode: 'heal' | 'lay_low') => {
    engineRef.current?.restAtSafehouse(mode);
  }, []);

  const handleSelectWeapon = useCallback((id: WeaponId) => {
    engineRef.current?.selectWeapon(id);
  }, []);

  const handleVirtualMove = useCallback((x: number, y: number, sprint: boolean) => {
    engineRef.current?.setVirtualMove(x, y, sprint);
  }, []);

  const handleVirtualFire = useCallback((active: boolean) => {
    engineRef.current?.setVirtualFire(active);
  }, []);

  const handleVirtualAim = useCallback((active: boolean) => {
    engineRef.current?.setVirtualAim(active);
  }, []);

  const handleTouchLookDelta = useCallback((dx: number, dy: number) => {
    engineRef.current?.addTouchLookDelta(dx, dy);
  }, []);

  const handleVirtualJump = useCallback(() => {
    engineRef.current?.triggerVirtualJump();
  }, []);

  const handleVirtualRoll = useCallback(() => {
    engineRef.current?.triggerVirtualRoll();
  }, []);

  const handleVirtualCrouch = useCallback(() => {
    engineRef.current?.triggerVirtualCrouch();
  }, []);

  const handleVirtualVehicleControls = useCallback(
    (opts: { ascend?: boolean; descend?: boolean; boost?: boolean; handbrake?: boolean }) => {
      engineRef.current?.setVirtualVehicleControls(opts);
    },
    [],
  );

  const handleSurrender = useCallback(() => {
    engineRef.current?.triggerSurrenderAction();
  }, []);

  const handlePayBail = useCallback(() => {
    engineRef.current?.payPrisonBailAction();
  }, []);

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#090b14]">
      {/* Isolated WebGL mount container */}
      <div
        ref={mountRef}
        data-testid="three-canvas-container"
        className="touch-game-surface absolute inset-0 w-full h-full"
      />

      {webglError ? (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-6 bg-[#0b101d]">
          <div className="max-w-md border border-amber-500/40 rounded-xl p-6 text-center bg-slate-900">
            <h1 className="font-display text-2xl font-bold text-amber-100">
              3D Graphics Unavailable
            </h1>
            <p className="text-sm text-slate-300 mt-2">
              Your browser could not initialize a WebGL2 context for Surya Nagar 2099.
            </p>
          </div>
        </div>
      ) : (
        <GameHud
          hud={hud}
          settingsOpen={settingsOpen}
          inventoryOpen={inventoryOpen}
          isTouchDevice={viewport.isTouchDevice}
          isCompactPhone={viewport.isCompactPhone}
          isShortLandscape={viewport.isShortLandscape}
          isTablet={viewport.isTablet}
          viewportWidth={viewport.width}
          onStart={handleStart}
          onStartMission={handleStartMission}
          onStartFreeRoam={handleStartFreeRoam}
          onResume={handleResume}
          onRestart={handleRestart}
          onTitle={handleTitle}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
          onOpenSettings={handleOpenSettings}
          onCloseSettings={handleCloseSettings}
          onOpenInventory={handleOpenInventory}
          onCloseInventory={handleCloseInventory}
          onToggleCameraMode={handleToggleCameraMode}
          onUpdateSettings={handleUpdateSettings}
          onNextCutscene={handleNextCutscene}
          onSkipCutscene={handleSkipCutscene}
          onBoardVehicle={handleBoardVehicle}
          onToggleFlight={handleToggleFlight}
          onToggleHover={handleToggleHover}
          onInteract={handleInteract}
          onCloseVenue={handleCloseVenue}
          onBuyShopItem={handleBuyShopItem}
          onBuyFoodItem={handleBuyFoodItem}
          onTrainGym={handleTrainGym}
          onRestSafehouse={handleRestSafehouse}
          onSelectWeapon={handleSelectWeapon}
          onVirtualMove={handleVirtualMove}
          onVirtualFire={handleVirtualFire}
          onVirtualAim={handleVirtualAim}
          onTouchLookDelta={handleTouchLookDelta}
          onVirtualJump={handleVirtualJump}
          onVirtualRoll={handleVirtualRoll}
          onVirtualCrouch={handleVirtualCrouch}
          onVirtualVehicleControls={handleVirtualVehicleControls}
          onSurrender={handleSurrender}
          onPayBail={handlePayBail}
        />
      )}
    </main>
  );
}
