import React, { useEffect, useRef, useState } from 'react';
import type { HudSnapshot } from '../game/types';

export interface MobileTouchControlsProps {
  hud: HudSnapshot;
  isCompactPhone: boolean;
  onVirtualMove: (x: number, y: number, sprint: boolean) => void;
  onVirtualFire: (active: boolean) => void;
  onTouchLookDelta: (dx: number, dy: number) => void;
  onJump: () => void;
  onRoll: () => void;
  onCrouch: () => void;
  onBoardVehicle: () => void;
  onToggleFlight: () => void;
  onToggleHover: () => void;
  onInteract: () => void;
  onVehicleControls: (opts: {
    ascend?: boolean;
    descend?: boolean;
    boost?: boolean;
    handbrake?: boolean;
  }) => void;
}

const JOYSTICK_MAX_RADIUS = 40;

export const MobileTouchControls: React.FC<MobileTouchControlsProps> = ({
  hud,
  isCompactPhone,
  onVirtualMove,
  onVirtualFire,
  onTouchLookDelta,
  onJump,
  onRoll,
  onCrouch,
  onBoardVehicle,
  onToggleFlight,
  onToggleHover,
  onInteract,
  onVehicleControls,
}) => {
  const [sprintLock, setSprintLock] = useState(false);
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

  // Release virtual held inputs cleanly on unmount or vehicle switch
  useEffect(() => {
    return () => {
      onVirtualMove(0, 0, false);
      onVirtualFire(false);
      onVehicleControls({ ascend: false, descend: false, boost: false, handbrake: false });
    };
  }, [onVirtualMove, onVirtualFire, onVehicleControls]);

  useEffect(() => {
    if (hud.inVehicle) {
      setSprintLock(false);
    } else {
      onVehicleControls({ ascend: false, descend: false, boost: false, handbrake: false });
    }
  }, [hud.inVehicle, onVehicleControls]);

  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    const dx = clientX - joyOriginRef.current.x;
    const dy = clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(JOYSTICK_MAX_RADIUS, dist);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 0 ? Math.sin(angle) * clampedDist : 0;
    setKnobOffset({ x: kx, y: ky });

    const normX = kx / JOYSTICK_MAX_RADIUS;
    // Screen +Y is down, while forward movement +Y is up
    const normY = -ky / JOYSTICK_MAX_RADIUS;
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

  const airborne = hud.inVehicle && hud.vehicleFlightMode !== 'ground';

  return (
    <div
      data-testid="mobile-touch-controls"
      className="fixed inset-x-0 bottom-0 z-20 pointer-events-none flex items-end justify-between px-3 sm:px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] select-none"
    >
      {/* LEFT THUMB ZONE: Floating Analog Joystick + Sprint / Brake Quick Controls */}
      <div className="flex items-end gap-2.5 pointer-events-auto">
        <div
          ref={joyBaseRef}
          data-testid="touch-joystick"
          onPointerDown={handleJoyPointerDown}
          onPointerMove={handleJoyPointerMove}
          onPointerUp={handleJoyPointerUp}
          onPointerCancel={handleJoyPointerUp}
          className={`touch-game-surface relative rounded-full border backdrop-blur-md transition-colors flex items-center justify-center ${
            isCompactPhone ? 'w-[108px] h-[108px]' : 'w-[124px] h-[124px]'
          } ${
            joyActive
              ? 'bg-slate-950/75 border-amber-400/70'
              : 'bg-slate-950/55 border-white/20'
          }`}
          aria-label={hud.inVehicle ? 'Drive & Steer Joystick' : 'Move Joystick'}
        >
          {/* Directional guide ticks */}
          <span className="absolute top-1.5 text-[9px] font-bold text-slate-300/70 pointer-events-none">
            {hud.inVehicle ? 'GAS' : '▲'}
          </span>
          <span className="absolute bottom-1.5 text-[9px] font-bold text-slate-300/70 pointer-events-none">
            {hud.inVehicle ? 'REV' : '▼'}
          </span>
          <span className="absolute left-2 text-[9px] font-bold text-slate-300/70 pointer-events-none">
            ◄
          </span>
          <span className="absolute right-2 text-[9px] font-bold text-slate-300/70 pointer-events-none">
            ►
          </span>

          {/* Inner thumb knob */}
          <div
            className={`w-12 h-12 rounded-full border shadow-lg pointer-events-none flex items-center justify-center ${
              joyActive
                ? 'bg-amber-400/90 border-amber-200 text-slate-950'
                : 'bg-slate-800/90 border-white/30 text-white'
            }`}
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
          >
            <div className="w-3.5 h-3.5 rounded-full bg-current opacity-80" />
          </div>
        </div>

        {/* Left Secondary Thumb Buttons */}
        <div className="flex flex-col gap-2 pb-1">
          {!hud.inVehicle ? (
            <button
              type="button"
              data-testid="touch-sprint-btn"
              onPointerDown={(e) => {
                e.stopPropagation();
                setSprintLock((prev) => !prev);
              }}
              className={`touch-game-surface min-w-[44px] min-h-[44px] px-2.5 rounded-xl border text-[11px] font-bold uppercase tracking-wide backdrop-blur-md transition-colors ${
                sprintLock || hud.sprinting
                  ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                  : 'bg-slate-950/70 text-slate-200 border-white/20'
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
                className="touch-game-surface min-w-[48px] min-h-[44px] px-2.5 rounded-xl border bg-cyan-500/85 active:bg-cyan-300 text-slate-950 border-cyan-200 text-[11px] font-extrabold uppercase tracking-wide"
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
          )}
        </div>
      </div>

      {/* RIGHT THUMB ZONE: Contextual Prompts + Combat/Flight/Movement Action Cluster */}
      <div className="flex flex-col items-end gap-2 pointer-events-auto">
        {/* Contextual Interact & Vehicle Boarding Buttons */}
        <div className="flex flex-wrap justify-end gap-1.5">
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
          <div className="flex items-end gap-2">
            {/* Utility column: Crouch & Roll */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                data-testid="touch-crouch-btn"
                onClick={onCrouch}
                className={`touch-game-surface min-w-[48px] min-h-[44px] px-2.5 rounded-xl border text-[11px] font-bold uppercase backdrop-blur-md transition-colors ${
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
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onRoll();
                }}
                className="touch-game-surface min-w-[48px] min-h-[44px] px-2.5 rounded-xl border bg-slate-950/75 active:bg-amber-400 active:text-slate-950 text-slate-100 border-white/20 text-[11px] font-bold uppercase backdrop-blur-md"
              >
                Roll
              </button>
            </div>

            {/* Jump + Primary Fire/Melee CTA */}
            <div className="flex flex-col items-end gap-2">
              <button
                type="button"
                data-testid="touch-jump-btn"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onJump();
                }}
                className="touch-game-surface min-w-[54px] min-h-[44px] px-3 rounded-xl border bg-slate-950/75 active:bg-cyan-400 active:text-slate-950 text-cyan-200 border-cyan-400/40 text-xs font-bold uppercase backdrop-blur-md"
              >
                Jump
              </button>

              <button
                type="button"
                data-testid="touch-fire-btn"
                onPointerDown={handleFirePointerDown}
                onPointerMove={handleFirePointerMove}
                onPointerUp={handleFirePointerUp}
                onPointerCancel={handleFirePointerUp}
                className={`touch-game-surface w-16 h-16 rounded-full border-2 font-display font-extrabold text-xs uppercase tracking-wider shadow-xl transition-transform flex items-center justify-center ${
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
          <div className="flex items-end gap-2">
            {/* Flight & Exit controls */}
            <div className="flex flex-col gap-2">
              {airborne && (
                <button
                  type="button"
                  data-testid="touch-hover-btn"
                  onClick={onToggleHover}
                  className={`touch-game-surface min-w-[52px] min-h-[44px] px-2.5 rounded-xl border text-[11px] font-bold uppercase backdrop-blur-md ${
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
                className="touch-game-surface min-w-[52px] min-h-[44px] px-2.5 rounded-xl border bg-slate-950/75 active:bg-rose-500 text-slate-100 border-white/20 text-[11px] font-bold uppercase backdrop-blur-md"
              >
                Exit
              </button>
            </div>

            {airborne && (
              <div className="flex flex-col gap-2">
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
                  className="touch-game-surface min-w-[52px] min-h-[44px] px-2.5 rounded-xl border bg-slate-950/75 active:bg-cyan-400 active:text-slate-950 text-cyan-200 border-cyan-400/40 text-[11px] font-bold uppercase backdrop-blur-md"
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
                  className="touch-game-surface min-w-[52px] min-h-[44px] px-2.5 rounded-xl border bg-slate-950/75 active:bg-amber-400 active:text-slate-950 text-amber-200 border-amber-400/40 text-[11px] font-bold uppercase backdrop-blur-md"
                >
                  Down ▼
                </button>
              </div>
            )}

            <div className="flex flex-col items-end gap-2">
              <button
                type="button"
                data-testid="touch-flight-btn"
                onClick={onToggleFlight}
                className={`touch-game-surface min-w-[58px] min-h-[44px] px-3 rounded-xl border text-xs font-extrabold uppercase ${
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
                className={`touch-game-surface w-16 h-16 rounded-full border-2 font-display font-extrabold text-xs uppercase tracking-wider shadow-xl transition-transform flex items-center justify-center ${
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
