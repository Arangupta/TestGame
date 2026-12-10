import React from 'react';
import type { ActiveCutsceneSnapshot } from '../game/types';

interface CutsceneOverlayProps {
  cutscene: ActiveCutsceneSnapshot;
  isTouchDevice?: boolean;
  onNext: () => void;
  onSkip: () => void;
}

export const CutsceneOverlay: React.FC<CutsceneOverlayProps> = ({
  cutscene,
  isTouchDevice = false,
  onNext,
  onSkip,
}) => {
  const isLastBeat = cutscene.beatIndex + 1 >= cutscene.totalBeats;

  return (
    <div
      data-testid="cutscene-overlay"
      className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between"
    >
      {/* Top Cinema Letterbox Bar */}
      <div className="bg-[#050811] border-b border-amber-500/25 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 md:px-10 md:py-4 flex items-center justify-between gap-3 pointer-events-auto">
        <div className="min-w-0">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400 truncate">
            Surya Nagar 2099 · Story Scene
          </div>
          <h2 className="font-display text-sm sm:text-base md:text-xl font-bold text-white truncate">
            {cutscene.title}
          </h2>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <span
            data-testid="cutscene-beat-counter"
            className="text-xs font-mono-tabular font-semibold text-slate-300 bg-slate-900 border border-slate-700/80 px-2.5 py-1 rounded whitespace-nowrap"
          >
            {cutscene.beatIndex + 1} / {cutscene.totalBeats}
          </span>
          <button
            type="button"
            data-testid="skip-cutscene-btn"
            onClick={onSkip}
            className="min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold border border-slate-700 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            {isTouchDevice ? 'Skip' : 'Skip Cutscene [Esc]'}
          </button>
        </div>
      </div>

      {/* Bottom Cinema Letterbox Bar & Dialogue */}
      <div className="bg-[#050811] border-t border-amber-500/25 px-4 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-12 md:pt-5 md:pb-6 pointer-events-auto">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span
                data-testid="cutscene-speaker"
                className="font-display text-base md:text-lg font-extrabold text-amber-400 tracking-wide"
              >
                {cutscene.speaker}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                {cutscene.speakerRole}
              </span>
            </div>

            <button
              type="button"
              data-testid="next-cutscene-btn"
              onClick={onNext}
              className="min-h-[44px] sm:min-h-0 px-4 py-2 sm:py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-extrabold text-xs uppercase tracking-wider cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              {isTouchDevice
                ? isLastBeat
                  ? 'Continue'
                  : 'Next'
                : isLastBeat
                  ? '[Space] Continue'
                  : '[Space] Next'}
            </button>
          </div>

          <p
            data-testid="cutscene-dialogue"
            className="mt-2.5 text-sm md:text-base text-slate-100 leading-relaxed"
          >
            {cutscene.dialogue}
          </p>

          {/* Animated Beat Progress Bar */}
          <div className="mt-3.5 h-1 w-full bg-slate-800 overflow-hidden rounded-full">
            <div
              className="h-full bg-amber-400 transition-[width] duration-100"
              style={{
                width: `${Math.max(0, Math.min(100, cutscene.progress * 100))}%`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
