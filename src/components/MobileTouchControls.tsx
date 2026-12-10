import React, { useEffect, useRef, useState } from 'react';
import type { HudSnapshot, WeaponId } from '../game/types';
import { cycleWeapon, getWeaponSpec } from '../game/worldData';

export interface MobileTouchControlsProps {
  hud: HudSnapshot;
  isCompactPhone: boolean;
  isShortLandscape: boolean;
  onVirtualMove: (x: number, y: number, sprint: boolean) => void;
  onVirtualFire: (active: boolean) => void;
  onVirtualAim: (active: boolean) => void;
  onTouchLookDelta: (dx: number, dy: number) => void;
  onSelectWeapon: (id: WeaponId) => void;
  onJump: () => void;
  onRoll: () => void;
  onCrouch: () => void;
  onBoardVehicle: () => void;
  onToggleFlight: () => void;
  onToggleHover: () => void;
  onInteract: () => void;
  onSurrender: () => void;
  onVehicleControls: (opts: {
    ascend?: boolean;
    descend?: boolean;
    boost?: boolean;
    handbrake?: boolean;
  }) => void;
}

export const MobileTouchControls: React.FC<MobileTouchControlsProps> = ({
  hud,
  isCompactPhone,
  isShortLandscape,
  onVirtualMove,
  onVirtualFire,
  onVirtualAim,
  onTouchLookDelta,
  onSelectWeapon,
  onJump,
  onRoll,
  onCrouch,
  onBoardVehicle,
  onToggleFlight,
  onToggleHover,
  onInteract,
  onSurrender,
  onVehicleControls,
}) => {
  const [sprintLock, setSprintLock] = useState(false);
  const [aimLock, setAimLock] = useState(false);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
  const [fireActive, setFireActive] = useState(false);

  const joyPointerIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const firePointerIdRef = useRef<number | null>(null);
  const fireLastPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const sprintLockRef = useRef(sprintLock);
  sprintLockRef.current = sprintLock;

  const compactPortrait = isCompactPhone && !isShortLandscape;
  const joyMaxRadius = isShortLandscape ? 30 : compactPortrait ? 32 : 40;

  // Release virtual held inputs cleanly on unmount or vehicle switch
  useEffect(() => {
    return () => {
      onVirtualMove(0, 0, false);
      onVirtualFire(false);
      onVirtualAim(false);
      onVehicleControls({ ascend: false, descend: false, boost: false, handbrake: false });
    };
  }, [onVirtualMove, onVirtualFire, onVirtualAim, onVehicleControls]);

  useEffect(() => {
    if (hud.inVehicle) {
      setSprintLock(false);
      setAimLock(false);
      onVirtualAim(false);
    } else {
      onVehicleControls({ ascend: false, descend: false, boost: false, handbrake: false });
    }
  }, [hud.inVehicle, onVehicleControls, onVirtualAim]);

  useEffect(() => {
    if (hud.activeWeapon === 'fists' && aimLock) {
      setAimLock(false);
      onVirtualAim(false);
    }
  }, [hud.activeWeapon, aimLock, onVirtualAim]);

  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    const dx = clientX - joyOriginRef.current.x;
    const dy = clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(joyMaxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 0 ? Math.sin(angle) * clampedDist : 0;
    setKnobOffset({ x: kx, y: ky });

    const normX = kx / joyMaxRadius;
    // Screen +Y is down, while forward movement +Y is up
    const normY = -ky / joyMaxRadius;
    const mag = Math.hypot(normX, normY);
    const deadzone = 0.14;
    if (mag < deadzone) {
      onVirtualMove(0, 0, false);
    } else {
      const scaled = (mag - deadzone) / (1 - deadzone);
      const vx = (normX / mag) * scaled;
      const vy = (normY / mag) * scaled;
      const autoSprint = scaled > 0.84 || sprintLockRef.current;
      onVirtualMove(vx, vy, autoSprint);
    }
  };

  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    if (joyPointerIdRef.current !== null) return;
    joyPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);

    const rect = joyBaseRef.current?.getBoundingClientRect();
    if (rect) {
      joyOriginRef.current = {
        x: rect.left + rect.width * 0.5,
        y: rect.top + rect.height * 0.5,
      };
    } else {
      joyOriginRef.current = { x: e.clientX, y: e.clientY };
    }
    setJoyActive(true);
    updateJoystickFromClient(e.clientX, e.clientY);
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerIdRef.current) return;
    e.stopPropagation();
    updateJoystickFromClient(e.clientX, e.clientY);
  };

  const handleJoyPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerIdRef.current) return;
    e.stopPropagation();
    joyPointerIdRef.current = null;
    setJoyActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onVirtualMove(0, 0, false);
  };

  const handleFirePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    if (firePointerIdRef.current !== null) return;
    firePointerIdRef.current = e.pointerId;
    fireLastPosRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    setFireActive(true);
    onVirtualFire(true);
  };

  const handleFirePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== firePointerIdRef.current) return;
    e.stopPropagation();
    const dx = e.clientX - fireLastPosRef.current.x;
    const dy = e.clientY - fireLastPosRef.current.y;
    fireLastPosRef.current = { x: e.clientX, y: e.clientY };
    if (dx !== 0 || dy !== 0) {
      onTouchLookDelta(dx * 1.4, dy * 1.2);
    }
  };

  const handleFirePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== firePointerIdRef.current) return;
    e.stopPropagation();
    firePointerIdRef.current = null;
    setFireActive(false);
    onVirtualFire(false);
  };

  const handleCycleWeapon = (e: React.PointerEvent<HTMLButtonElement> | React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const next = cycleWeapon(hud.activeWeapon, 1, hud.unlockedWeapons);
    onSelectWeapon(next);
  };

  const handleToggleAim = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (hud.activeWeapon === 'fists') return;
    const next = !aimLock;
    setAimLock(next);
    onVirtualAim(next);
  };

  const airborne = hud.inVehicle && hud.vehicleFlightMode !== 'ground';
  const activeWeaponSpec = getWeaponSpec(hud.activeWeapon);

  const joySizeClass = isShortLandscape
    ? 'w-[88px] h-[88px]'
    : compactPortrait
      ? 'w-[96px] h-[96px]'
      : 'w-[124px] h-[124px]';

  const knobSizeClass = isShortLandscape
    ? 'w-9 h-9'
    : compactPortrait
      ? 'w-10 h-10'
      : 'w-12 h-12';

  const fireSizeClass = isShortLandscape
    ? 'w-14 h-14'
    : compactPortrait
      ? 'w-[58px] h-[58px]'
      : 'w-16 h-16';
  const gapClass = isShortLandscape || compactPortrait ? 'gap-1.5' : 'gap-2';

  const interactionBusy = Boolean(hud.activeInteraction) || hud.arrestStage === 'busted';

  const leftSecondaryButtons = !hud.inVehicle ? (
    <button
      type="button"
      data-testid="touch-sprint-btn"
      disabled={interactionBusy}
      onPointerDown={(e) => {
        if (interactionBusy) return;
        e.stopPropagation();
        setSprintLock((prev) => !prev);
      }}
      className={`touch-game-surface min-w-[48px] min-h-[44px] px-2.5 rounded-xl border text-[11px] font-bold uppercase tracking-wide backdrop-blur-md transition-colors ${
        interactionBusy ? 'opacity-40 pointer-events-none ' : ''
      }${
        sprintLock || hud.sprinting
          ? 'bg-cyan-400 text-slate-950 border-cyan-200'
          : 'bg-slate-950/75 text-slate-200 border-white/20'
      }`}
    >
      Sprint
    </button>
  ) : (
    <>
      <button
        type="button"
        data-testid="touch-boost-btn"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          onVehicleControls({ boost: true });
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          onVehicleControls({ boost: false });
        }}
        onPointerCancel={() => onVehicleControls({ boost: false })}
        className="touch-game-surface min-w-[48px] min-h-[44px] px-2.5 rounded-xl border bg-cyan-500/90 active:bg-cyan-300 text-slate-950 border-cyan-200 text-[11px] font-extrabold uppercase tracking-wide"
      >
        Boost
      </button>
      {!airborne && (
        <button
          type="button"
          data-testid="touch-brake-btn"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            onVehicleControls({ handbrake: true });
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            onVehicleControls({ handbrake: false });
          }}
          onPointerCancel={() => onVehicleControls({ handbrake: false })}
          className="touch-game-surface min-w-[48px] min-h-[44px] px-2.5 rounded-xl border bg-slate-950/75 active:bg-rose-500 text-slate-100 border-white/20 text-[11px] font-bold uppercase tracking-wide backdrop-blur-md"
        >
          Brake
        </button>
      )}
    </>
  );

  return (
    <div
      data-testid="mobile-touch-controls"
      className="fixed inset-x-0 bottom-0 z-20 pointer-events-none flex items-end justify-between pl-[max(0.65rem,env(safe-area-inset-left))] pr-[max(0.65rem,env(safe-area-inset-right))] pb-[max(0.65rem,env(safe-area-inset-bottom))] select-none"
    >
      {/* LEFT THUMB ZONE: Analog Joystick + Sprint / Boost / Brake */}
      <div
        className={`pointer-events-auto flex ${
          compactPortrait ? 'flex-col-reverse items-start' : 'items-end'
        } ${gapClass}`}
      >
        <div
          ref={joyBaseRef}
          data-testid="touch-joystick"
          onPointerDown={handleJoyPointerDown}
          onPointerMove={handleJoyPointerMove}
          onPointerUp={handleJoyPointerUp}
          onPointerCancel={handleJoyPointerUp}
          className={`touch-game-surface relative rounded-full border backdrop-blur-md transition-colors flex items-center justify-center ${joySizeClass} ${
            joyActive
              ? 'bg-slate-950/75 border-amber-400/70'
              : 'bg-slate-950/55 border-white/20'
          }`}
          aria-label={hud.inVehicle ? 'Drive & Steer Joystick' : 'Move Joystick'}
        >
          <span className="absolute top-1 text-[9px] font-bold text-slate-300/70 pointer-events-none">
            {hud.inVehicle ? 'GAS' : '▲'}
          </span>
          <span className="absolute bottom-1 text-[9px] font-bold text-slate-300/70 pointer-events-none">
            {hud.inVehicle ? 'REV' : '▼'}
          </span>
          <span className="absolute left-1.5 text-[9px] font-bold text-slate-300/70 pointer-events-none">
            ◄
          </span>
          <span className="absolute right-1.5 text-[9px] font-bold text-slate-300/70 pointer-events-none">
            ►
          </span>

          <div
            className={`${knobSizeClass} rounded-full border shadow-lg pointer-events-none flex items-center justify-center ${
              joyActive
                ? 'bg-amber-400/90 border-amber-200 text-slate-950'
                : 'bg-slate-800/90 border-white/30 text-white'
            }`}
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
          >
            <div className="w-3 h-3 rounded-full bg-current opacity-80" />
          </div>
        </div>

        <div className={`flex ${compactPortrait ? 'flex-row items-center' : 'flex-col pb-0.5'} ${gapClass}`}>
          {leftSecondaryButtons}
        </div>
      </div>

      {/* RIGHT THUMB ZONE: Contextual Prompts + Weapon Switch + Combat/Flight/Movement Action Cluster */}
      <div className={`flex flex-col items-end ${gapClass} pointer-events-auto`}>
        {/* Contextual Interact, Surrender & Vehicle Boarding Buttons */}
        <div className="flex flex-wrap justify-end gap-1.5 max-w-[54vw]">
          {hud.canSurrender && (
            <button
              type="button"
              data-testid="touch-surrender-btn"
              onClick={onSurrender}
              className="touch-game-surface min-h-[44px] px-3 rounded-xl bg-amber-400 active:bg-amber-300 text-slate-950 font-extrabold text-xs shadow-lg whitespace-nowrap"
            >
              Surrender
            </button>
          )}
          {hud.nearbyPrompt && (!hud.inVehicle || hud.nearbyPrompt.kind === 'service_station') && (
            <button
              type="button"
              data-testid="touch-interact-btn"
              onClick={onInteract}
              className="touch-game-surface min-h-[44px] px-3.5 rounded-xl bg-cyan-400 active:bg-cyan-300 text-slate-950 font-extrabold text-xs shadow-lg whitespace-nowrap"
            >
              {hud.nearbyPrompt.label}
            </button>
          )}
          {!hud.inVehicle && hud.nearbyVehicleName && (
            <button
              type="button"
              data-testid="touch-drive-btn"
              onClick={onBoardVehicle}
              className="touch-game-surface min-h-[44px] px-3.5 rounded-xl bg-amber-500 active:bg-amber-400 text-slate-950 font-extrabold text-xs shadow-lg whitespace-nowrap"
            >
              Drive {hud.nearbyVehicleName}
            </button>
          )}
        </div>

        {/* Action Cluster */}
        {!hud.inVehicle ? (
          <div className={`flex items-end ${gapClass} ${interactionBusy ? 'opacity-40 pointer-events-none' : ''}`}>
            {/* Utility 2x2 grid: Weapon + Aim / Crouch + Roll */}
            <div className={`flex flex-col items-end ${gapClass}`}>
              <div className={`flex items-center ${gapClass}`}>
                <button
                  type="button"
                  data-testid="touch-weapon-cycle-btn"
                  disabled={interactionBusy}
                  onClick={handleCycleWeapon}
                  className="touch-game-surface min-w-[54px] min-h-[44px] px-2 rounded-xl border bg-slate-950/80 active:bg-amber-400 active:text-slate-950 text-amber-300 border-amber-400/45 text-[10px] font-bold uppercase backdrop-blur-md flex flex-col items-center justify-center leading-tight"
                >
                  <span className="text-[8px] text-slate-400">Gear</span>
                  <span className="truncate max-w-[54px]">{activeWeaponSpec.name.split(' ')[0]}</span>
                </button>
                {hud.activeWeapon !== 'fists' && (
                  <button
                    type="button"
                    data-testid="touch-aim-btn"
                    disabled={interactionBusy}
                    onPointerDown={handleToggleAim}
                    className={`touch-game-surface min-w-[46px] min-h-[44px] px-2 rounded-xl border text-[10px] font-bold uppercase backdrop-blur-md transition-colors ${
                      aimLock || hud.aiming
                        ? 'bg-amber-400 text-slate-950 border-amber-200'
                        : 'bg-slate-950/75 text-amber-200 border-amber-400/40'
                    }`}
                  >
                    Aim
                  </button>
                )}
              </div>
              <div className={`flex ${gapClass}`}>
                <button
                  type="button"
                  data-testid="touch-crouch-btn"
                  disabled={interactionBusy}
                  onClick={onCrouch}
                  className={`touch-game-surface min-w-[48px] min-h-[44px] px-2 rounded-xl border text-[10px] font-bold uppercase backdrop-blur-md transition-colors ${
                    hud.crouching
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-slate-950/75 text-slate-100 border-white/20'
                  }`}
                >
                  Crouch
                </button>
                <button
                  type="button"
                  data-testid="touch-roll-btn"
                  disabled={interactionBusy}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onRoll();
                  }}
                  className="touch-game-surface min-w-[46px] min-h-[44px] px-2 rounded-xl border bg-slate-950/75 active:bg-amber-400 active:text-slate-950 text-slate-100 border-white/20 text-[10px] font-bold uppercase backdrop-blur-md"
                >
                  Roll
                </button>
              </div>
            </div>

            {/* Jump + Primary Fire/Melee CTA */}
            <div className={`flex flex-col items-end ${gapClass}`}>
              <button
                type="button"
                data-testid="touch-jump-btn"
                disabled={interactionBusy}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onJump();
                }}
                className="touch-game-surface min-w-[54px] min-h-[44px] px-2.5 rounded-xl border bg-slate-950/75 active:bg-cyan-400 active:text-slate-950 text-cyan-200 border-cyan-400/40 text-xs font-bold uppercase backdrop-blur-md"
              >
                Jump
              </button>

              <button
                type="button"
                data-testid="touch-fire-btn"
                disabled={interactionBusy}
                onPointerDown={handleFirePointerDown}
                onPointerMove={handleFirePointerMove}
                onPointerUp={handleFirePointerUp}
                onPointerCancel={handleFirePointerUp}
                className={`touch-game-surface ${fireSizeClass} rounded-full border-2 font-display font-extrabold text-xs uppercase tracking-wider shadow-xl transition-transform flex items-center justify-center ${
                  fireActive
                    ? 'bg-rose-500 border-amber-200 text-white scale-95'
                    : 'bg-amber-500/90 border-amber-200/80 text-slate-950'
                }`}
              >
                {hud.activeWeapon === 'fists' ? 'Strike' : 'Fire'}
              </button>
            </div>
          </div>
        ) : (
          <div className={`flex items-end ${gapClass}`}>
            {/* Flight & Exit controls */}
            <div className={`flex flex-col ${gapClass}`}>
              {airborne && (
                <button
                  type="button"
                  data-testid="touch-hover-btn"
                  onClick={onToggleHover}
                  className={`touch-game-surface min-w-[50px] min-h-[44px] px-2 rounded-xl border text-[10px] font-bold uppercase backdrop-blur-md ${
                    hud.hoverLock
                      ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                      : 'bg-slate-950/75 text-slate-100 border-white/20'
                  }`}
                >
                  Hover
                </button>
              )}
              <button
                type="button"
                data-testid="touch-exit-vehicle-btn"
                onClick={onBoardVehicle}
                className="touch-game-surface min-w-[50px] min-h-[44px] px-2 rounded-xl border bg-slate-950/75 active:bg-rose-500 text-slate-100 border-white/20 text-[10px] font-bold uppercase backdrop-blur-md"
              >
                Exit
              </button>
            </div>

            {airborne && (
              <div className={`flex flex-col ${gapClass}`}>
                <button
                  type="button"
                  data-testid="touch-ascend-btn"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    onVehicleControls({ ascend: true });
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    onVehicleControls({ ascend: false });
                  }}
                  onPointerCancel={() => onVehicleControls({ ascend: false })}
                  className="touch-game-surface min-w-[50px] min-h-[44px] px-2 rounded-xl border bg-slate-950/75 active:bg-cyan-400 active:text-slate-950 text-cyan-200 border-cyan-400/40 text-[10px] font-bold uppercase backdrop-blur-md"
                >
                  Up ▲
                </button>
                <button
                  type="button"
                  data-testid="touch-descend-btn"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    onVehicleControls({ descend: true });
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    onVehicleControls({ descend: false });
                  }}
                  onPointerCancel={() => onVehicleControls({ descend: false })}
                  className="touch-game-surface min-w-[50px] min-h-[44px] px-2 rounded-xl border bg-slate-950/75 active:bg-amber-400 active:text-slate-950 text-amber-200 border-amber-400/40 text-[10px] font-bold uppercase backdrop-blur-md"
                >
                  Down ▼
                </button>
              </div>
            )}

            <div className={`flex flex-col items-end ${gapClass}`}>
              <button
                type="button"
                data-testid="touch-flight-btn"
                onClick={onToggleFlight}
                className={`touch-game-surface min-w-[54px] min-h-[44px] px-2.5 rounded-xl border text-xs font-extrabold uppercase ${
                  airborne
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-cyan-400 text-slate-950 border-cyan-200'
                }`}
              >
                {airborne ? 'Land' : 'Fly'}
              </button>

              <button
                type="button"
                data-testid="touch-vehicle-fire-btn"
                onPointerDown={handleFirePointerDown}
                onPointerMove={handleFirePointerMove}
                onPointerUp={handleFirePointerUp}
                onPointerCancel={handleFirePointerUp}
                className={`touch-game-surface ${fireSizeClass} rounded-full border-2 font-display font-extrabold text-xs uppercase tracking-wider shadow-xl transition-transform flex items-center justify-center ${
                  fireActive
                    ? 'bg-rose-500 border-amber-200 text-white scale-95'
                    : 'bg-amber-500/90 border-amber-200/80 text-slate-950'
                }`}
              >
                Fire
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
