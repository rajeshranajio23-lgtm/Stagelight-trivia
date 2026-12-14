import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-white/10 bg-[#162032] p-6 sm:p-8 shadow-2xl text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2
              id="rules-modal-title"
              className="text-2xl font-bold tracking-tight text-slate-50"
            >
              How Stagelight Trivia Works
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Scoring, host voices, fact verification, and keyboard shortcuts
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-300">
          <div>
            <h3 className="text-base font-semibold text-amber-400">
              1. Pick or Build Your Host
            </h3>
            <p className="mt-1">
              Choose from four distinct studio hosts or write your own custom
              personality and voice. Every question intro, answer quip, and
              audio line adapts to your host&apos;s character.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-amber-400">
              2. Scoring, Streaks &amp; Difficulty Multipliers
            </h3>
            <p className="mt-1">
              Each correct answer awards <span className="font-mono text-slate-100">100</span>{' '}
              base points, plus up to <span className="font-mono text-slate-100">+50</span>{' '}
              speed bonus points when playing timed, and{' '}
              <span className="font-mono text-slate-100">+25</span> per consecutive
              streak. Your total is then scaled by the difficulty multiplier:{' '}
              <span className="font-mono text-slate-100">0.75×</span> for Easy,{' '}
              <span className="font-mono text-slate-100">1.0×</span> for Medium, and{' '}
              <span className="font-mono text-slate-100">1.5×</span> for Hard.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-amber-400">
              3. Live Voice Lounge &amp; Fact-Checking
            </h3>
            <p className="mt-1">
              Talk directly with your host in real time using the{' '}
              <span className="text-slate-100 font-medium">Talk to Host</span>{' '}
              mic button to ask for subtle hints or banter, and inspect the
              Google Search sources verifying every round.
            </p>
          </div>

          <div className="border-t border-white/10 pt-4">
            <h3 className="text-sm font-semibold text-slate-100">
              Keyboard Shortcuts
            </h3>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-300">
              <div className="flex items-center justify-between rounded-md bg-white/5 px-3 py-2">
                <span>Select Answer</span>
                <span className="font-mono text-amber-300">1 – 4 / A – D</span>
              </div>
              <div className="flex items-center justify-between rounded-md bg-white/5 px-3 py-2">
                <span>Next Question</span>
                <span className="font-mono text-amber-300">Enter / Space</span>
              </div>
              <div className="flex items-center justify-between rounded-md bg-white/5 px-3 py-2">
                <span>Replay Host Voice</span>
                <span className="font-mono text-amber-300">R</span>
              </div>
              <div className="flex items-center justify-between rounded-md bg-white/5 px-3 py-2">
                <span>Close Dialog</span>
                <span className="font-mono text-amber-300">Esc</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-semibold text-slate-950 bg-amber-400 rounded-lg hover:bg-amber-300 transition-colors cursor-pointer"
          >
            Back to Show
          </button>
        </div>
      </div>
    </div>
  );
};
