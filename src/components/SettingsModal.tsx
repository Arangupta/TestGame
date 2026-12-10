import React from 'react';
import type { GameSettings, TimeMode, WaterQuality, WeatherKind } from '../game/types';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  isTouchDevice?: boolean;
  onUpdate: (partial: Partial<GameSettings>) => void;
  onClose: () => void;
}

const TIME_OPTIONS: { value: TimeMode; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'day', label: 'Day' },
  { value: 'dusk', label: 'Dusk' },
  { value: 'night', label: 'Night' },
];

const WEATHER_OPTIONS: { value: WeatherKind; label: string }[] = [
  { value: 'clear', label: 'Clear' },
  { value: 'overcast', label: 'Overcast' },
  { value: 'rain', label: 'Rain' },
];

const WATER_OPTIONS: { value: WaterQuality; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'ultra', label: 'Ultra' },
];

const TRAFFIC_OPTIONS: { value: GameSettings['trafficDensity']; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  isTouchDevice = false,
  onUpdate,
  onClose,
}) => {
  if (!open) return null;

  const btnMinH = isTouchDevice ? 'min-h-[44px]' : 'min-h-[34px]';

  return (
    <div className="fixed inset-0 z-40 bg-black/75 pointer-events-auto flex items-center justify-center p-3 sm:p-4">
      <div
        data-testid="settings-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-[#0b101d] border border-amber-500/45 rounded-lg p-4 sm:p-6 shadow-2xl text-slate-100"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-3.5">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
              World & Controls
            </div>
            <h2 id="settings-modal-title" className="font-display text-xl font-bold text-white">
              Settings
            </h2>
          </div>

          <button
            type="button"
            data-testid="close-settings-btn"
            onClick={onClose}
            className={`${btnMinH} px-4 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider cursor-pointer whitespace-nowrap shrink-0`}
          >
            Done
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          {/* Time of Day */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Time of Day
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {TIME_OPTIONS.map((opt) => {
                const active = settings.timeMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    data-testid={`setting-time-${opt.value}`}
                    aria-pressed={active}
                    onClick={() => onUpdate({ timeMode: opt.value })}
                    className={`${btnMinH} py-1.5 rounded text-xs font-semibold border cursor-pointer transition-colors ${
                      active
                        ? 'bg-amber-500 border-amber-400 text-slate-950 font-bold'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Weather */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Weather
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {WEATHER_OPTIONS.map((opt) => {
                const active = settings.weather === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    data-testid={`setting-weather-${opt.value}`}
                    aria-pressed={active}
                    onClick={() => onUpdate({ weather: opt.value })}
                    className={`${btnMinH} py-1.5 rounded text-xs font-semibold border cursor-pointer transition-colors ${
                      active
                        ? 'bg-cyan-400 border-cyan-300 text-slate-950 font-bold'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Master Volume */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              <label htmlFor="settings-volume">Master Volume</label>
              <span className="font-mono-tabular text-amber-300">
                {Math.round(settings.masterVolume * 100)}%
              </span>
            </div>
            <input
              id="settings-volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.masterVolume}
              onChange={(e) => onUpdate({ masterVolume: Number(e.target.value) })}
              className="w-full h-8 accent-amber-400 cursor-pointer"
            />
          </div>

          {/* Camera Sensitivity */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              <label htmlFor="settings-sensitivity">Camera Sensitivity</label>
              <span className="font-mono-tabular text-cyan-300">
                {settings.mouseSensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              id="settings-sensitivity"
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={settings.mouseSensitivity}
              onChange={(e) => onUpdate({ mouseSensitivity: Number(e.target.value) })}
              className="w-full h-8 accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Dynamic Shadows */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Dynamic Shadows
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                aria-pressed={settings.shadows}
                onClick={() => onUpdate({ shadows: true })}
                className={`${btnMinH} py-1.5 rounded text-xs font-semibold border cursor-pointer ${
                  settings.shadows
                    ? 'bg-emerald-400 border-emerald-300 text-slate-950 font-bold'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                On
              </button>
              <button
                type="button"
                aria-pressed={!settings.shadows}
                onClick={() => onUpdate({ shadows: false })}
                className={`${btnMinH} py-1.5 rounded text-xs font-semibold border cursor-pointer ${
                  !settings.shadows
                    ? 'bg-amber-500 border-amber-400 text-slate-950 font-bold'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                Off
              </button>
            </div>
          </div>

          {/* Traffic Density */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Traffic Density
            </div>
            <div className="grid grid-cols-3 gap-1">
              {TRAFFIC_OPTIONS.map((opt) => {
                const active = settings.trafficDensity === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdate({ trafficDensity: opt.value })}
                    className={`${btnMinH} py-1.5 rounded text-[11px] font-semibold border cursor-pointer ${
                      active
                        ? 'bg-amber-500 border-amber-400 text-slate-950 font-bold'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Water Shader Quality */}
          <div className="sm:col-span-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Water Quality
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {WATER_OPTIONS.map((opt) => {
                const active = (settings.waterQuality ?? 'high') === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    data-testid={`setting-water-${opt.value}`}
                    aria-pressed={active}
                    onClick={() => onUpdate({ waterQuality: opt.value })}
                    className={`${btnMinH} py-1.5 rounded text-xs font-semibold border cursor-pointer transition-colors ${
                      active
                        ? 'bg-cyan-400 border-cyan-300 text-slate-950 font-bold'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
