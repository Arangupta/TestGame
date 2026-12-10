import React from 'react';
import type { HudSnapshot, WeaponId } from '../game/types';
import { WEAPONS } from '../game/worldData';

interface InventoryModalProps {
  open: boolean;
  hud: HudSnapshot;
  isTouchDevice: boolean;
  onSelectWeapon: (id: WeaponId) => void;
  onClose: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  open,
  hud,
  isTouchDevice,
  onSelectWeapon,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 bg-black/75 pointer-events-auto flex items-center justify-center p-3 sm:p-4">
      <div
        data-testid="inventory-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="inventory-modal-title"
        className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto bg-[#0b101d] border border-cyan-500/40 rounded-lg p-4 sm:p-6 shadow-2xl text-slate-100"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-3.5">
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">
              Aarav Verma · Loadout & Gear
            </div>
            <h2 id="inventory-modal-title" className="font-display text-xl font-bold text-white">
              Inventory
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="font-display text-base sm:text-lg font-extrabold text-emerald-400 font-mono-tabular">
              ₹{hud.credits}
            </span>
            <button
              type="button"
              data-testid="close-inventory-btn"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-[36px] px-4 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider cursor-pointer whitespace-nowrap shrink-0"
            >
              {isTouchDevice ? 'Done' : '[I] Done'}
            </button>
          </div>
        </div>

        {/* Vitals & Combat Attributes */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 bg-slate-900/85 border border-slate-800 rounded p-3 text-xs font-mono-tabular">
          <div>
            <div className="text-[10px] uppercase text-slate-400">Health</div>
            <div className="text-emerald-400 font-bold text-sm">
              {hud.hp}/{hud.maxHp}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-400">Energy Shield</div>
            <div className="text-cyan-300 font-bold text-sm">
              {hud.shield}/{hud.maxShield}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-400">Stamina / Hunger</div>
            <div className="text-sky-300 font-bold text-sm">
              {hud.stamina}/{hud.maxStamina} · {hud.hunger}%
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-400">Conditioning</div>
            <div className="text-amber-300 font-bold text-sm">
              STR Lv.{hud.strengthLevel} · {hud.damageMultiplier.toFixed(2)}x DMG
            </div>
          </div>
        </div>

        {/* Weapons & Loadout */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
            <span>Weapons & Tactical Gear</span>
            <span className="font-mono-tabular text-slate-400">
              {hud.unlockedWeapons.length}/{WEAPONS.length} Unlocked
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {WEAPONS.map((w) => {
              const unlocked = hud.unlockedWeapons.includes(w.id);
              const active = hud.activeWeapon === w.id;
              return (
                <div
                  key={w.id}
                  className={`flex items-center justify-between gap-3 rounded border p-3 ${
                    active
                      ? 'bg-slate-900 border-amber-400/75'
                      : unlocked
                        ? 'bg-slate-900/75 border-slate-800'
                        : 'bg-slate-950/60 border-slate-800/60 opacity-65'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-bold text-white">
                      <span className="font-mono-tabular text-xs text-amber-400">[{w.slot}]</span>
                      <span className="truncate">{w.name}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 truncate">{w.role}</div>
                    <div className="text-[11px] font-mono-tabular text-slate-300 mt-1">
                      DMG {w.damage} · RNG {w.range}m · CD {w.cooldown.toFixed(2)}s
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!unlocked}
                    data-testid={`inv-equip-${w.id}`}
                    onClick={() => onSelectWeapon(w.id)}
                    className={`min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded text-xs font-bold whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-amber-500 text-slate-950 cursor-default'
                        : unlocked
                          ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {active ? 'Equipped' : unlocked ? 'Equip' : 'Locked'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Collectibles, Vehicle & Campaign Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4 text-xs">
          <div className="bg-slate-900/75 border border-slate-800 rounded p-3">
            <div className="text-[10px] uppercase tracking-wider text-fuchsia-300 font-semibold">
              Relics & Exploration
            </div>
            <div className="font-mono-tabular text-base font-bold text-white mt-0.5">
              {hud.relicsCollected} / {hud.totalRelics} Relics
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 truncate">{hud.district}</div>
          </div>

          <div className="bg-slate-900/75 border border-slate-800 rounded p-3">
            <div className="text-[10px] uppercase tracking-wider text-cyan-300 font-semibold">
              Active Transport
            </div>
            <div className="font-bold text-sm text-white mt-0.5 truncate">
              {hud.inVehicle ? hud.vehicleName : 'On Foot'}
            </div>
            <div className="font-mono-tabular text-[11px] text-slate-400 mt-0.5 truncate">
              {hud.inVehicle
                ? `Hull ${Math.round(hud.vehicleHull)}/${hud.vehicleMaxHull} · ${hud.vehicleFlightMode.toUpperCase()}`
                : `${hud.outfitName} · +${hud.speedBonus.toFixed(1)} m/s`}
            </div>
          </div>

          <div className="bg-slate-900/75 border border-slate-800 rounded p-3">
            <div className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
              Campaign Record
            </div>
            <div className="font-mono-tabular text-sm font-bold text-white mt-0.5">
              {hud.missionsCompleted} Contracts · Score {hud.score}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 truncate">
              {hud.missionState.code}: {hud.missionState.title}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
