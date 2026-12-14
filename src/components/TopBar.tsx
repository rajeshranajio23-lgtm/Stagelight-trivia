import React from 'react';
import { HelpCircle, LogOut } from 'lucide-react';
import { AuthUser } from '../types/trivia';

export type NavSection = 'setup' | 'stage' | 'agent' | 'studio' | 'lounge';

interface TopBarProps {
  activeSection: NavSection;
  hasActiveGame: boolean;
  user: AuthUser;
  onNavigate: (section: NavSection) => void;
  onOpenRules: () => void;
  onPrimaryAction: () => void;
  onSignOut: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  hasActiveGame,
  user,
  onNavigate,
  onOpenRules,
  onPrimaryAction,
  onSignOut,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0b1120]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('setup')}
          className="text-left font-display text-xl font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 hover:text-amber-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 rounded-sm"
        >
          Stagelight Trivia
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
        >
          <button
            type="button"
            onClick={() => onNavigate('setup')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 ${
              activeSection === 'setup'
                ? 'border-amber-400 text-slate-50'
                : 'border-transparent hover:text-slate-50 hover:border-white/25'
            }`}
          >
            Host Setup
          </button>
          <button
            type="button"
            onClick={() => onNavigate('stage')}
            disabled={!hasActiveGame}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 ${
              activeSection === 'stage'
                ? 'border-amber-400 text-slate-50'
                : hasActiveGame
                  ? 'border-transparent hover:text-slate-50 hover:border-white/25'
                  : 'border-transparent text-slate-500 cursor-not-allowed'
            }`}
          >
            Live Stage
          </button>
          <button
            type="button"
            onClick={() => onNavigate('agent')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 ${
              activeSection === 'agent'
                ? 'border-amber-400 text-slate-50'
                : 'border-transparent hover:text-slate-50 hover:border-white/25'
            }`}
          >
            AI Agent
          </button>
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 ${
              activeSection === 'studio'
                ? 'border-amber-400 text-slate-50'
                : 'border-transparent hover:text-slate-50 hover:border-white/25'
            }`}
          >
            Media Studio
          </button>
          <button
            type="button"
            onClick={() => onNavigate('lounge')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 ${
              activeSection === 'lounge'
                ? 'border-amber-400 text-slate-50'
                : 'border-transparent hover:text-slate-50 hover:border-white/25'
            }`}
          >
            Voice Lounge
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action + Help + Sign Out */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="px-4 py-2 text-sm font-semibold text-slate-950 bg-amber-400 rounded-lg hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 cursor-pointer"
          >
            {hasActiveGame ? 'New Show' : 'Start Show'}
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            title="How to Play"
            aria-label="How to Play"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#162032] text-slate-300 hover:text-white hover:border-white/30 transition-colors shrink-0 cursor-pointer"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onSignOut}
            title={`Signed in as ${user.identifier} — Sign out`}
            aria-label="Sign out"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#162032] text-slate-300 hover:text-white hover:border-white/30 transition-colors shrink-0 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
