import React, { useEffect, useState } from 'react';
import type { GameSettings, HudSnapshot, WeaponId } from '../game/types';
import {
  FOOD_MENU_ITEMS,
  GYM_EXERCISES,
  WEAPONS,
  WEAPON_SHOP_ITEMS,
} from '../game/worldData';
import { CutsceneOverlay } from './CutsceneOverlay';
import { RadarMinimap } from './RadarMinimap';
import { SettingsModal } from './SettingsModal';

interface GameHudProps {
  hud: HudSnapshot;
  settingsOpen: boolean;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onOpenSettings: () => void;
  onCloseSettings: () => void;
  onToggleCameraMode: () => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onNextCutscene: () => void;
  onSkipCutscene: () => void;
  onBoardVehicle: () => void;
  onToggleFlight: () => void;
  onInteract: () => void;
  onCloseVenue: () => void;
  onBuyShopItem: (itemId: string) => void;
  onBuyFoodItem: (itemId: string) => void;
  onTrainGym: (exerciseId: string) => void;
  onRestSafehouse: (mode: 'heal' | 'lay_low') => void;
  onSelectWeapon: (id: WeaponId) => void;
}

const WeaponIcon: React.FC<{ id: WeaponId; active: boolean }> = ({ id, active }) => {
  const stroke = active ? '#fbbf24' : '#cbd5e1';
  if (id === 'fists') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 12V7a1.5 1.5 0 0 1 3 0v3" />
        <path d="M9 10V5.5a1.5 1.5 0 0 1 3 0V10" />
        <path d="M12 10V6a1.5 1.5 0 0 1 3 0v4" />
        <path d="M15 10V7.5a1.5 1.5 0 0 1 3 0V14a5 5 0 0 1-5 5H9.5a4.5 4.5 0 0 1-4.5-4.5V12h1z" />
      </svg>
    );
  }
  if (id === 'pistol') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 8h15l2 2v3h-8l-2 6H6l1.5-6H3V8z" />
        <path d="M12 13v2.5" />
      </svg>
    );
  }
  if (id === 'shotgun') {
    return (
      <svg viewBox="0 0 24 24" className="w-6 h-5 shrink-0" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 11h17v2.5H12l-2 4.5H7l1.5-4.5H3.5L2 16v-5z" />
        <path d="M12 8.5h7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-5 shrink-0" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 10h14l2 1.5h4v2h-4l-1.5 1.5H12l-1 4H8l1-4H5l-2 2.5H2v-7.5z" />
      <path d="M9 7h5" />
    </svg>
  );
};

const ChakraIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg viewBox="0 0 24 24" className="w-6 h-6 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]" aria-hidden="true">
    <circle
      cx="12"
      cy="12"
      r="9"
      fill={active ? '#f59e0b' : 'rgba(15, 23, 42, 0.55)'}
      stroke={active ? '#fef3c7' : 'rgba(148, 163, 184, 0.4)'}
      strokeWidth="1.6"
    />
    <circle cx="12" cy="12" r="2.5" fill={active ? '#0b101d' : 'rgba(51, 65, 85, 0.5)'} />
    <path
      d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"
      stroke={active ? '#0b101d' : 'rgba(148, 163, 184, 0.45)'}
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

function formatClock(hoursFloat: number): string {
  const norm = ((hoursFloat % 24) + 24) % 24;
  const h = Math.floor(norm);
  const m = Math.floor((norm - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  settingsOpen,
  onStart,
  onResume,
  onRestart,
  onTitle,
  onToggleMute,
  onTogglePause,
  onOpenSettings,
  onCloseSettings,
  onToggleCameraMode,
  onUpdateSettings,
  onNextCutscene,
  onSkipCutscene,
  onBoardVehicle,
  onToggleFlight,
  onInteract,
  onCloseVenue,
  onBuyShopItem,
  onBuyFoodItem,
  onTrainGym,
  onRestSafehouse,
  onSelectWeapon,
}) => {
  const [ghostHp, setGhostHp] = useState(hud.hp);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const crosshairRef = React.useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setGhostHp(hud.hp);
    }, 240);
    return () => window.clearTimeout(timer);
  }, [hud.hp]);

  // Use F1 (never KeyH, which is bound to Vehicle Hover Assist)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'F1' && hud.phase === 'playing' && !hud.activeVenue) {
        e.preventDefault();
        setControlsCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.phase, hud.activeVenue]);

  useEffect(() => {
    if (hud.phase !== 'playing' || hud.activeVenue) return;
    const centerLocked = hud.pointerLocked || hud.cameraMode === 'first_person';
    if (crosshairRef.current) {
      crosshairRef.current.style.transform = 'translate3d(50vw, 50vh, 0) translate(-50%, -50%)';
    }
    if (centerLocked) return;

    const onPointerMove = (e: PointerEvent) => {
      if (crosshairRef.current) {
        crosshairRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
      }
    };
    window.addEventListener('pointermove', onPointerMove);
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [hud.phase, hud.activeVenue, hud.pointerLocked, hud.cameraMode]);

  // CINEMATIC STORY CUTSCENE OVERLAY
  if (hud.phase === 'cutscene' && hud.activeCutscene) {
    return (
      <>
        <CutsceneOverlay
          cutscene={hud.activeCutscene}
          onNext={onNextCutscene}
          onSkip={onSkipCutscene}
        />
        <SettingsModal
          open={settingsOpen}
          settings={hud.settings}
          onUpdate={onUpdateSettings}
          onClose={onCloseSettings}
        />
      </>
    );
  }

  // CINEMATIC OPEN-WORLD TITLE SCREEN
  if (hud.phase === 'title') {
    return (
      <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-6 md:p-14 bg-gradient-to-r from-[#060912]/85 via-[#060912]/35 to-transparent">
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-300 [text-shadow:0_2px_6px_rgba(0,0,0,0.9)]">
            Sector 08 · Bharat-2099
          </div>
          <div className="text-xs font-mono-tabular font-semibold text-cyan-300 bg-[#060912]/80 border border-slate-700/70 px-2.5 py-1 rounded">
            {formatClock(hud.timeOfDayHours)} · {hud.weather.toUpperCase()}
          </div>
        </div>

        <div className="max-w-lg pointer-events-auto">
          <h1
            className="font-display text-5xl md:text-7xl font-extrabold tracking-tight text-white leading-[0.95] [text-shadow:0_4px_18px_rgba(0,0,0,0.9)]"
            style={{ textWrap: 'balance' }}
          >
            SURYA NAGAR
            <span className="block text-amber-400 text-3xl md:text-4xl mt-1">2099</span>
          </h1>

          <p className="text-sm md:text-base text-slate-200 leading-relaxed mt-4 max-w-md [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
            Play as Aarav Verma in an open Indian sci-fi metropolis spanning Cyber-Ganga, Dal Lake, and Taj-2099. Pull high-stakes heists, outmaneuver witness-driven Surya Police patrols, and toggle any vehicle into VTOL flight with [G].
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-7">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="px-8 py-3.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-extrabold text-base tracking-wider uppercase shadow-[0_6px_24px_rgba(245,158,11,0.4)] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-200"
            >
              Start Story
            </button>
            <button
              type="button"
              data-testid="open-settings-btn"
              onClick={onOpenSettings}
              className="px-5 py-3.5 rounded bg-slate-950/85 hover:bg-slate-900 text-amber-200 text-sm font-semibold border border-amber-500/45 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="px-5 py-3.5 rounded bg-slate-950/85 hover:bg-slate-900 text-slate-100 text-sm font-semibold border border-slate-600/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {hud.muted ? 'Unmute Audio' : 'Mute Audio'}
            </button>
          </div>
        </div>

        <div className="text-xs md:text-sm text-slate-200 font-medium tracking-wide [text-shadow:0_2px_6px_rgba(0,0,0,0.95)]">
          Mouse Look · V 1st/3rd Person · WASD Move · Alt Roll · Space Jump/Vault · E Doors & Shops · LMB Fire/Combo · F Drive · [G] Flight
        </div>

        <SettingsModal
          open={settingsOpen}
          settings={hud.settings}
          onUpdate={onUpdateSettings}
          onClose={onCloseSettings}
        />
      </div>
    );
  }

  const policeLabel =
    hud.policeStage === 'investigating'
      ? 'Police Investigating Area'
      : hud.policeStage === 'searching'
        ? `Searching · Break LOS (${Math.ceil(hud.searchRemainingSec)}s)`
        : `Surya Police Pursuit · ${hud.policeActiveCount} Units`;

  const weatherLabel =
    hud.weather === 'rain' ? 'Rain' : hud.weather === 'overcast' ? 'Overcast' : 'Clear';

  const flightBadgeClass =
    hud.vehicleFlightMode === 'flying'
      ? 'bg-cyan-400 text-slate-950'
      : hud.vehicleFlightMode === 'takeoff' || hud.vehicleFlightMode === 'landing'
        ? 'bg-amber-400 text-slate-950'
        : 'bg-slate-800 text-slate-200';

  const hullPct =
    hud.vehicleMaxHull > 0
      ? Math.max(0, Math.min(100, (hud.vehicleHull / hud.vehicleMaxHull) * 100))
      : 100;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4 md:p-6 bg-gradient-to-t from-[#060912]/75 via-transparent to-transparent">
      {/* Subtle critical low HP peripheral vignette */}
      {hud.hp <= 30 && hud.phase === 'playing' && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 110px rgba(244, 63, 94, 0.6)',
          }}
        />
      )}

      {/* CURSOR-TRACKED TACTICAL CROSSHAIR & HIT MARKER */}
      {hud.phase === 'playing' && !hud.activeVenue && (
        <div
          ref={crosshairRef}
          data-testid="hud-crosshair"
          className="fixed left-0 top-0 pointer-events-none will-change-transform"
          style={{
            transform: 'translate3d(50vw, 50vh, 0) translate(-50%, -50%)',
          }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 32 32" className="w-7 h-7">
            <circle
              cx="16"
              cy="16"
              r={hud.inVehicle ? '2.2' : '1.7'}
              fill={hud.inVehicle ? '#22d3ee' : '#f8fafc'}
            />
            <path
              d="M16 5v4M16 23v4M5 16h4M23 16h4"
              stroke={hud.inVehicle ? 'rgba(34,211,238,0.85)' : 'rgba(248,250,252,0.82)'}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {hud.hitMarker && (
              <path
                d="M9 9l4 4M23 9l-4 4M9 23l4-4M23 23l-4-4"
                stroke="#f59e0b"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            )}
          </svg>
        </div>
      )}

      {/* TOP ROW: Quiet Header & GTA-Style Top-Right Wanted Stars + Cash */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <div className="flex flex-col items-start gap-1">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pointer-events-auto">
            <div className="text-[11px] font-mono-tabular font-semibold text-slate-200 bg-[#0b101d]/90 border border-slate-700/70 px-2.5 py-1 rounded whitespace-nowrap">
              {formatClock(hud.timeOfDayHours)} · {weatherLabel}
            </div>
            <button
              type="button"
              tabIndex={-1}
              data-testid="toggle-camera-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleCameraMode();
              }}
              title="Toggle First-Person / Third-Person Camera [V]"
              className={`text-[11px] font-semibold px-2.5 py-1 rounded border cursor-pointer whitespace-nowrap transition-colors ${
                hud.cameraMode === 'first_person'
                  ? 'bg-cyan-400 text-slate-950 border-cyan-300 font-bold'
                  : 'bg-[#0b101d]/90 hover:bg-slate-800 text-cyan-300 border-slate-700/70'
              }`}
            >
              {hud.cameraMode === 'first_person' ? '[V] 1st Person' : '[V] 3rd Person'}
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-settings-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSettings();
              }}
              className="text-[11px] font-semibold text-amber-200 bg-[#0b101d]/90 hover:bg-slate-800 border border-slate-700/70 px-2.5 py-1 rounded cursor-pointer whitespace-nowrap"
            >
              Settings
            </button>
          </div>
          {!hud.activeVenue && (
            <div
              data-testid="pointer-lock-hint"
              className="text-[11px] font-medium text-slate-200 bg-[#0b101d]/80 border border-slate-800/70 px-2 py-0.5 rounded hidden sm:block"
            >
              {hud.pointerLocked
                ? 'Mouse Look Active · Esc to Unlock'
                : 'Click view for Mouse Look · V Camera'}
            </div>
          )}
        </div>

        {hud.toastMessage && hud.phase === 'playing' && (
          <div className="fixed top-28 sm:top-5 left-1/2 -translate-x-1/2 z-20 bg-slate-950/92 border-b-2 border-amber-400 px-4 py-1.5 text-xs sm:text-sm font-semibold text-amber-100 shadow-[0_6px_18px_rgba(0,0,0,0.75)] whitespace-nowrap max-w-[92vw] truncate">
            {hud.toastMessage}
          </div>
        )}

        {/* Top-Right GTA Wanted & Cash Cluster */}
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2 sm:gap-3">
            <div
              className="flex items-center gap-1"
              data-testid="wanted-stars"
              aria-label={`Wanted level ${hud.wantedStars} of 5`}
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <ChakraIcon key={star} active={star <= hud.wantedStars} />
              ))}
            </div>

            <div className="flex items-center gap-1.5 pointer-events-auto ml-1">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                aria-label={hud.muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
                title="Mute [M]"
                className="w-7 h-7 rounded-full bg-slate-950/85 hover:bg-slate-800 text-slate-200 flex items-center justify-center cursor-pointer transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  {hud.muted ? (
                    <path d="M23 9l-6 6M17 9l6 6" stroke="#f43f5e" />
                  ) : (
                    <path d="M15.5 8.5a5 5 0 010 7" stroke="#22d3ee" />
                  )}
                </svg>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTogglePause();
                }}
                aria-label="Pause game (P)"
                title="Pause [P]"
                className="w-7 h-7 rounded-full bg-slate-950/85 hover:bg-slate-800 text-slate-200 flex items-center justify-center cursor-pointer transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor">
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                aria-label="Restart game (R)"
                title="Restart [R]"
                className="w-7 h-7 rounded-full bg-slate-950/85 hover:bg-slate-800 text-slate-200 flex items-center justify-center cursor-pointer transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </button>
            </div>
          </div>

          {hud.wantedStars === 0 && (hud.suspicionLevel > 0 || hud.activeWitnessCount > 0) && (
            <div
              data-testid="suspicion-alert"
              className="text-[11px] font-bold uppercase tracking-wider text-amber-300 bg-slate-950/90 px-2.5 py-0.5 rounded border border-amber-500/45"
            >
              Suspicious ({Math.round(hud.suspicionLevel)}%)
              {hud.activeWitnessCount > 0 ? ` · ${hud.activeWitnessCount} Witness` : ''}
            </div>
          )}

          {hud.wantedStars > 0 && (
            <div
              data-testid="police-pursuit-alert"
              className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded border bg-slate-950/90 ${
                hud.policeStage === 'searching'
                  ? 'text-amber-300 border-amber-500/45'
                  : hud.policeStage === 'investigating'
                    ? 'text-sky-300 border-sky-500/45'
                    : 'text-rose-400 border-rose-500/45'
              }`}
            >
              {policeLabel}
            </div>
          )}

          <div
            className="font-display text-2xl sm:text-3xl font-extrabold text-emerald-400 font-mono-tabular leading-none [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]"
            data-testid="hud-credits"
          >
            ₹{hud.credits}
          </div>
          <div className="text-xs font-semibold text-amber-300 bg-slate-950/80 px-2 py-0.5 rounded [text-shadow:0_2px_6px_rgba(0,0,0,0.95)]">
            {hud.district}
          </div>
        </div>
      </div>

      {/* BOTTOM CLUSTER: Radar + Vitals + Mission (Left) | Weapon Strip + Controls (Right) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        {/* Bottom-Left: GTA Radar + Flush Vitals + Prompts & Mission/Vehicle Telemetry */}
        <div className="flex items-end gap-3 sm:gap-4">
          <div className="flex flex-col items-center gap-1.5 shrink-0">
            {!hud.inVehicle && hud.nearbyPrompt && !hud.activeVenue && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="interact-prompt"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInteract();
                }}
                className="pointer-events-auto mb-0.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs px-3 py-1 rounded shadow-lg cursor-pointer whitespace-nowrap"
              >
                [E] {hud.nearbyPrompt.label}
              </button>
            )}

            {!hud.inVehicle && hud.nearbyVehicleName && !hud.activeVenue && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="board-vehicle-prompt"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onBoardVehicle();
                }}
                className="pointer-events-auto mb-0.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-3 py-1 rounded shadow-lg cursor-pointer whitespace-nowrap"
              >
                [F] Drive {hud.nearbyVehicleName}
              </button>
            )}

            <RadarMinimap
              playerX={hud.playerX}
              playerZ={hud.playerZ}
              playerHeading={hud.playerHeading}
              blips={hud.blips}
              searchCenterX={hud.searchCenterX}
              searchCenterZ={hud.searchCenterZ}
              searchRadius={hud.searchRadius}
              policeStage={hud.policeStage}
              waypointX={hud.missionState.waypointX}
              waypointZ={hud.missionState.waypointZ}
              isFreeRoam={hud.missionState.isFreeRoam}
            />

            {/* Flush Vitals hugging radar width: HP + Shield, then Stamina + Hunger */}
            <div className="w-[156px] flex flex-col gap-0.5 bg-slate-950/92 p-1 rounded-xs shadow-lg" aria-label="Player Vitals">
              <div className="grid grid-cols-2 gap-1">
                <div className="relative h-2 bg-slate-800 overflow-hidden" data-testid="hud-hp" title={`HP ${hud.hp}/${hud.maxHp}`}>
                  <div
                    className="absolute inset-y-0 left-0 bg-amber-300/60 transition-all duration-300"
                    style={{ width: `${Math.max(0, Math.min(100, (ghostHp / hud.maxHp) * 100))}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-emerald-400 transition-all duration-100"
                    style={{ width: `${Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100))}%` }}
                  />
                </div>
                <div className="relative h-2 bg-slate-800 overflow-hidden" title={`Shield ${hud.shield}/${hud.maxShield}`}>
                  <div
                    className="absolute inset-y-0 left-0 bg-cyan-400 transition-all duration-100"
                    style={{ width: `${Math.max(0, Math.min(100, (hud.shield / hud.maxShield) * 100))}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1">
                <div className="relative h-1.5 bg-slate-800 overflow-hidden" title={`Stamina ${hud.stamina}/${hud.maxStamina}`}>
                  <div
                    className="absolute inset-y-0 left-0 bg-sky-400 transition-all duration-100"
                    style={{ width: `${Math.max(0, Math.min(100, (hud.stamina / hud.maxStamina) * 100))}%` }}
                  />
                </div>
                <div className="relative h-1.5 bg-slate-800 overflow-hidden" title={`Hunger ${hud.hunger}/100`}>
                  <div
                    className="absolute inset-y-0 left-0 bg-amber-400 transition-all duration-100"
                    style={{ width: `${Math.max(0, Math.min(100, hud.hunger))}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Story Mission & Athletics/Flight Vehicle Telemetry beside radar */}
          <div className="pb-1 max-w-[260px] sm:max-w-xs bg-slate-950/85 border border-slate-800/80 px-3 py-2 rounded [text-shadow:0_2px_6px_rgba(0,0,0,0.95)]">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-400">
              <span data-testid="mission-code">
                {hud.missionState.code} · {hud.missionState.stepIndex + 1}/{hud.missionState.totalSteps}
              </span>
              {!hud.missionState.isFreeRoam && (
                <span className="font-mono-tabular text-cyan-300">
                  {hud.missionState.distanceMeters}m
                </span>
              )}
            </div>
            <div className="text-xs sm:text-sm font-semibold text-white leading-snug mt-0.5">
              {hud.missionState.stepLabel}
            </div>
            <div className="text-[11px] text-slate-300 leading-snug mt-0.5 hidden sm:block">
              {hud.missionState.stepDetail}
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] font-mono-tabular text-slate-300">
              <span data-testid="hud-strength" className="text-sky-300 font-semibold">
                STR Lv.{hud.strengthLevel}
              </span>
              <span>HP {hud.hp}/{hud.maxHp}</span>
              {hud.crouching && (
                <span className="text-amber-300 font-bold uppercase">Crouch</span>
              )}
              {hud.sprinting && !hud.inVehicle && (
                <span className="text-cyan-300 font-bold uppercase">Sprint</span>
              )}
              {hud.rolling && !hud.inVehicle && (
                <span className="text-amber-400 font-bold uppercase">Roll</span>
              )}
              {hud.swimming && !hud.inVehicle && (
                <span className="text-sky-300 font-bold uppercase">Swim</span>
              )}
              {hud.climbing && (
                <span className="text-emerald-300 font-bold uppercase">Vault</span>
              )}
              {hud.meleeComboStage > 0 && !hud.inVehicle && (
                <span className="text-rose-300 font-bold uppercase">
                  Combo x{hud.meleeComboStage}
                </span>
              )}
            </div>

            {hud.inVehicle && (
              <div className="mt-2 pt-2 border-t border-slate-800/90 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-xl font-extrabold text-cyan-300 font-mono-tabular leading-none">
                    {hud.speedKmh} <span className="text-[11px] font-semibold text-slate-300">KM/H</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      data-testid="vehicle-flight-mode"
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${flightBadgeClass}`}
                    >
                      {hud.vehicleFlightMode}
                    </span>
                    <span className="text-[11px] font-mono-tabular text-slate-200">
                      ALT {hud.vehicleAltitude}m
                    </span>
                    {hud.hoverLock && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-400 text-slate-950">
                        HOVER
                      </span>
                    )}
                  </div>
                </div>

                {/* Hull & Boost Bars */}
                <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono-tabular text-slate-300">
                  <div>
                    <div className="flex justify-between mb-0.5">
                      <span>HULL</span>
                      <span>{Math.round(hud.vehicleHull)}</span>
                    </div>
                    <div className="h-1.5 bg-slate-900 overflow-hidden rounded-xs">
                      <div
                        className={`h-full transition-all duration-100 ${
                          hullPct < 35 ? 'bg-rose-500' : hullPct < 65 ? 'bg-amber-400' : 'bg-emerald-400'
                        }`}
                        style={{ width: `${hullPct}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-0.5">
                      <span>BOOST</span>
                      <span>{Math.round(hud.boostCharge)}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-900 overflow-hidden rounded-xs">
                      <div
                        className="h-full bg-cyan-400 transition-all duration-100"
                        style={{ width: `${hud.boostCharge}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="toggle-flight-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleFlight();
                    }}
                    className="pointer-events-auto flex-1 text-[11px] font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 px-2 py-1 rounded cursor-pointer whitespace-nowrap"
                  >
                    {hud.vehicleFlightMode === 'ground' ? '[G] Fly' : '[G] Land'}
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onBoardVehicle();
                    }}
                    className="pointer-events-auto text-[11px] font-semibold text-slate-200 hover:text-amber-300 bg-slate-900 px-2.5 py-1 rounded cursor-pointer whitespace-nowrap"
                  >
                    [F] Exit
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom-Right: Minimal GTA Weapon Selector Strip + Quiet Controls Legend */}
        <div className="flex flex-col items-end gap-2">
          {!hud.inVehicle && (
            <div
              className="pointer-events-auto flex flex-wrap items-center justify-end gap-1"
              role="group"
              aria-label="Weapon Loadout"
              data-testid="weapon-dock"
            >
              {WEAPONS.map((w) => {
                const active = hud.activeWeapon === w.id;
                const unlocked = hud.unlockedWeapons.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`weapon-slot-${w.id}`}
                    aria-pressed={active}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectWeapon(w.id);
                    }}
                    title={unlocked ? w.name : `${w.name} — Buy at Shastra Armory`}
                    className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-slate-950/92 border-amber-400 text-white'
                        : unlocked
                          ? 'bg-slate-950/70 hover:bg-slate-950/90 border-transparent text-slate-300'
                          : 'bg-slate-950/45 border-transparent text-slate-500 opacity-60'
                    }`}
                  >
                    <span className="text-[11px] font-mono-tabular font-bold text-amber-400">
                      {w.slot}
                    </span>
                    <WeaponIcon id={w.id} active={active} />
                    <span className="text-xs font-semibold tracking-wide hidden sm:inline">
                      {w.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="hidden sm:flex items-center gap-2 pointer-events-auto bg-slate-950/85 px-2.5 py-1 rounded text-[11px] text-slate-200 [text-shadow:0_2px_6px_rgba(0,0,0,0.95)]">
            {!controlsCollapsed && (
              <span>
                {hud.inVehicle
                  ? 'Mouse Look · V Cockpit · W/S Thrust · A/D Steer · G Fly/Land · Space/C Alt · H Hover · LMB Cannon · F Exit'
                  : 'Mouse Look · V 1st/3rd Person · WASD Move · Shift Sprint · Alt Roll · Space Jump/Vault · C Crouch · E Interact · LMB Fire · F Drive'}
              </span>
            )}
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setControlsCollapsed((prev) => !prev);
              }}
              className="text-amber-300 hover:text-amber-200 font-semibold cursor-pointer"
            >
              {controlsCollapsed ? '[F1] Controls' : '[F1] Hide'}
            </button>
          </div>
        </div>
      </div>

      {/* INDOOR VENUE INTERACTION MODAL (Armory / Gym / Dhaba / Safe House) */}
      {hud.activeVenue && hud.phase === 'playing' && (
        <div className="fixed inset-0 z-20 bg-black/70 pointer-events-auto flex items-center justify-center p-4">
          <div
            data-testid="venue-modal"
            className="w-full max-w-lg bg-[#0b101d] border border-amber-500/45 rounded-lg p-6 shadow-2xl text-slate-100 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                  {hud.activeVenue === 'weapon_shop' && 'Arms & Defense'}
                  {hud.activeVenue === 'gym' && 'Athletic Conditioning'}
                  {hud.activeVenue === 'food_store' && 'Street Kitchen & Recovery'}
                  {hud.activeVenue === 'safehouse' && 'Personal Residence'}
                </div>
                <h2 className="font-display text-2xl font-extrabold text-white mt-0.5">
                  {hud.activeVenueName}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <div className="font-display text-xl font-extrabold text-emerald-400 font-mono-tabular">
                  ₹{hud.credits}
                </div>
                <button
                  type="button"
                  data-testid="close-venue-btn"
                  onClick={onCloseVenue}
                  className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 cursor-pointer"
                >
                  [E] Close
                </button>
              </div>
            </div>

            {/* Compact Live Stat Summary inside Venue */}
            <div className="grid grid-cols-4 gap-2 my-4 bg-slate-900/90 border border-slate-800 rounded p-2.5 text-center text-xs font-mono-tabular">
              <div>
                <div className="text-slate-400 text-[10px] uppercase">HP</div>
                <div className="text-emerald-400 font-bold">{hud.hp}/{hud.maxHp}</div>
              </div>
              <div>
                <div className="text-slate-400 text-[10px] uppercase">Shield</div>
                <div className="text-cyan-300 font-bold">{hud.shield}/{hud.maxShield}</div>
              </div>
              <div>
                <div className="text-slate-400 text-[10px] uppercase">Stamina</div>
                <div className="text-sky-300 font-bold">{hud.stamina}/{hud.maxStamina}</div>
              </div>
              <div>
                <div className="text-slate-400 text-[10px] uppercase">Hunger / STR</div>
                <div className="text-amber-300 font-bold">{hud.hunger}% · Lv.{hud.strengthLevel}</div>
              </div>
            </div>

            {/* WEAPON SHOP */}
            {hud.activeVenue === 'weapon_shop' && (
              <div className="flex flex-col gap-2.5">
                {WEAPON_SHOP_ITEMS.map((item) => {
                  const owned = item.weaponId
                    ? hud.unlockedWeapons.includes(item.weaponId)
                    : false;
                  const canAfford = hud.credits >= item.price;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 bg-slate-900/85 border border-slate-800 rounded p-3"
                    >
                      <div>
                        <div className="text-sm font-bold text-white">{item.name}</div>
                        <div className="text-xs text-slate-400 mt-0.5">{item.desc}</div>
                      </div>
                      <button
                        type="button"
                        disabled={owned || !canAfford}
                        data-testid={`shop-item-${item.id}`}
                        onClick={() => onBuyShopItem(item.id)}
                        className={`px-3.5 py-2 rounded text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                          owned
                            ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-700/50 cursor-default'
                            : canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {owned ? 'Owned' : `Buy ₹${item.price}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* GYM */}
            {hud.activeVenue === 'gym' && (
              <div className="flex flex-col gap-2.5">
                {GYM_EXERCISES.map((ex) => {
                  const canTrain =
                    hud.credits >= ex.price && hud.stamina >= ex.staminaCost;
                  return (
                    <div
                      key={ex.id}
                      className="flex items-center justify-between gap-3 bg-slate-900/85 border border-slate-800 rounded p-3"
                    >
                      <div>
                        <div className="text-sm font-bold text-white">{ex.name}</div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {ex.desc} · Cost: -{ex.staminaCost} Stamina
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canTrain}
                        data-testid={`gym-item-${ex.id}`}
                        onClick={() => onTrainGym(ex.id)}
                        className={`px-3.5 py-2 rounded text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                          canTrain
                            ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Train ₹{ex.price}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* FOOD STORE */}
            {hud.activeVenue === 'food_store' && (
              <div className="flex flex-col gap-2.5">
                {FOOD_MENU_ITEMS.map((item) => {
                  const canAfford = hud.credits >= item.price;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 bg-slate-900/85 border border-slate-800 rounded p-3"
                    >
                      <div>
                        <div className="text-sm font-bold text-white">{item.name}</div>
                        <div className="text-xs text-slate-400 mt-0.5">{item.desc}</div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        data-testid={`food-item-${item.id}`}
                        onClick={() => onBuyFoodItem(item.id)}
                        className={`px-3.5 py-2 rounded text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                          canAfford
                            ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Eat ₹{item.price}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* SAFE HOUSE */}
            {hud.activeVenue === 'safehouse' && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3 bg-slate-900/85 border border-slate-800 rounded p-3.5">
                  <div>
                    <div className="text-sm font-bold text-white">Rest & Full Recovery</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Restore 100% HP, Stamina, Hunger, and Energy Shield.
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="safehouse-heal"
                    onClick={() => onRestSafehouse('heal')}
                    className="px-4 py-2 rounded bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Rest (Free)
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 bg-slate-900/85 border border-slate-800 rounded p-3.5">
                  <div>
                    <div className="text-sm font-bold text-white">Lay Low · Evade Police</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Clear all Wanted Chakras and call off Surya Police patrols.
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="safehouse-laylow"
                    onClick={() => onRestSafehouse('lay_low')}
                    className="px-4 py-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {hud.wantedStars > 0 ? 'Clear Wanted' : 'Stay Low'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PAUSED MODAL */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-20 bg-black/70 pointer-events-auto flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#0b101d] border border-amber-500/40 rounded-lg p-6 shadow-2xl text-center">
            <h2 className="font-display text-2xl font-bold text-amber-50">Paused</h2>
            <p className="text-xs text-slate-400 mt-1">
              {hud.district} · ₹{hud.credits}
            </p>
            <div className="flex flex-col gap-2.5 mt-6">
              <button
                type="button"
                onClick={onResume}
                className="w-full py-2.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="w-full py-2.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-200 font-medium text-sm border border-amber-500/35 cursor-pointer"
              >
                Settings
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full py-2.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm border border-slate-700 cursor-pointer"
              >
                Restart
              </button>
              <button
                type="button"
                onClick={onTitle}
                className="w-full py-2.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 font-medium text-sm border border-slate-800 cursor-pointer"
              >
                Main Title
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER MODAL */}
      {hud.phase === 'gameover' && (
        <div className="fixed inset-0 z-20 bg-black/75 pointer-events-auto flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0b101d] border border-rose-500/45 rounded-lg p-6 shadow-2xl text-center">
            <h2 className="font-display text-3xl font-extrabold text-rose-400">
              {hud.outcome === 'mission_failed' ? 'Mission Failed' : 'Wasted'}
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              {hud.missionState.failReason ?? `Downed in ${hud.district}`}
            </p>

            <div className="grid grid-cols-3 gap-3 mt-5 bg-slate-900/90 border border-slate-800 rounded p-3.5">
              <div>
                <div className="text-[11px] text-slate-400">Cash</div>
                <div className="font-display text-lg font-bold text-emerald-400 font-mono-tabular">
                  ₹{hud.credits}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Contracts</div>
                <div className="font-display text-lg font-bold text-cyan-300 font-mono-tabular">
                  {hud.missionsCompleted}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Units</div>
                <div className="font-display text-lg font-bold text-slate-100 font-mono-tabular">
                  {hud.dronesDestroyed}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="flex-1 py-2.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
              >
                Respawn
              </button>
              <button
                type="button"
                onClick={onTitle}
                className="flex-1 py-2.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm border border-slate-700 cursor-pointer"
              >
                Main Title
              </button>
            </div>
          </div>
        </div>
      )}

      <SettingsModal
        open={settingsOpen}
        settings={hud.settings}
        onUpdate={onUpdateSettings}
        onClose={onCloseSettings}
      />
    </div>
  );
};
