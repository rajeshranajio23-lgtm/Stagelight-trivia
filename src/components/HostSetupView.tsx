import React, { useState } from 'react';
import {
  Film,
  Mic,
  Play,
  Sliders,
  Sparkles,
  UserPlus,
  Volume2,
  Loader2,
  Check,
} from 'lucide-react';
import {
  CompletedGameSummary,
  Difficulty,
  HostPersona,
  VoiceName,
} from '../types/trivia';
import {
  CURATED_TOPICS,
  DIFFICULTY_MULTIPLIERS,
  PRESET_HOSTS,
  STAGE_BACKDROP_URL,
  VOICE_OPTIONS,
} from '../data/hosts';
import { HostAvatar } from './HostAvatar';

interface HostSetupViewProps {
  selectedHost: HostPersona;
  customHost: HostPersona;
  topic: string;
  difficulty: Difficulty;
  questionCount: number;
  timedMode: boolean;
  autoTts: boolean;
  bestScore: number;
  recentGames: CompletedGameSummary[];
  isGenerating: boolean;
  errorMessage: string | null;
  onSelectHost: (host: HostPersona) => void;
  onUpdateCustomHost: (host: HostPersona) => void;
  onChangeTopic: (topic: string) => void;
  onChangeDifficulty: (difficulty: Difficulty) => void;
  onChangeCount: (count: number) => void;
  onChangeTimedMode: (timed: boolean) => void;
  onChangeAutoTts: (autoTts: boolean) => void;
  onClearHistory: () => void;
  authToken: string;
  onUnauthorized: () => void;
  onStartGame: () => void;
  onOpenVoiceLounge: () => void;
  onOpenAgent: () => void;
  onOpenStudio: () => void;
}

export const HostSetupView: React.FC<HostSetupViewProps> = ({
  selectedHost,
  customHost,
  topic,
  difficulty,
  questionCount,
  timedMode,
  autoTts,
  bestScore,
  recentGames,
  isGenerating,
  errorMessage,
  onSelectHost,
  onUpdateCustomHost,
  onChangeTopic,
  onChangeDifficulty,
  onChangeCount,
  onChangeTimedMode,
  onChangeAutoTts,
  onClearHistory,
  authToken,
  onUnauthorized,
  onStartGame,
  onOpenVoiceLounge,
  onOpenAgent,
  onOpenStudio,
}) => {
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const isCustomSelected = selectedHost.id === customHost.id;

  const handlePreviewVoice = async (host: HostPersona, e: React.MouseEvent) => {
    e.stopPropagation();
    if (previewingId) return;
    setPreviewingId(host.id);
    setPreviewError(null);

    try {
      const sampleLine = host.isCustom
        ? `Good evening! I am ${host.name}, and tonight we are putting your instincts to the test.`
        : `Welcome to Stagelight Trivia! I'm ${host.name}. Step up to the podium—let's see what you know.`;

      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          text: sampleLine,
          voiceName: host.voiceName,
          style: host.ttsStyle,
        }),
      });
      if (res.status === 401) {
        setPreviewingId(null);
        onUnauthorized();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not preview voice.');
      }
      const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
      audio.onended = () => setPreviewingId(null);
      audio.onerror = () => setPreviewingId(null);
      await audio.play();
    } catch (err) {
      setPreviewError(
        err instanceof Error ? err.message : 'Voice preview failed.'
      );
      setPreviewingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-8 space-y-8">
      {/* Studio Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#111827]">
        <img
          src={STAGE_BACKDROP_URL}
          alt="Stagelight Trivia television studio stage with walnut podiums"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b1120] via-[#0b1120]/85 to-[#0b1120]/45" />

        <div className="relative z-10 flex flex-col justify-between gap-6 p-8 lg:flex-row lg:items-end lg:p-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-medium tracking-wide text-amber-400">
              Live AI Quiz Broadcast · Search-Grounded Facts · Custom Host Voices
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-50 leading-[1.1]">
              Step up to the podium with a host of your own making
            </h1>
            <p className="text-base text-slate-300 leading-relaxed max-w-xl">
              Pick a signature quizmaster or invent your own. Every round is
              written and fact-checked with live Google Search, spoken aloud in
              character, and open to real-time voice banter.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenAgent}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-400/35 bg-[#162032]/90 px-4 py-2.5 text-sm font-medium text-amber-300 hover:bg-[#1e293b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>Ask AI Agent</span>
            </button>
            <button
              type="button"
              onClick={onOpenStudio}
              className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-[#162032]/90 px-4 py-2.5 text-sm font-medium text-slate-100 hover:bg-[#1e293b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Film className="h-4 w-4 text-amber-400" />
              <span>Media &amp; Flow Studio</span>
            </button>
            <button
              type="button"
              onClick={onOpenVoiceLounge}
              className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-[#162032]/90 px-4 py-2.5 text-sm font-medium text-slate-100 hover:bg-[#1e293b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Mic className="h-4 w-4 text-amber-400" />
              <span>Talk to Host Live</span>
            </button>
            <button
              type="button"
              onClick={onStartGame}
              disabled={isGenerating || !topic.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-6 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Preparing Show...</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>Start Game</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-950/50 px-5 py-4 text-sm text-red-200"
        >
          <span className="font-semibold text-red-100">Show Error: </span>
          {errorMessage}
        </div>
      )}

      {previewError && (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/40 bg-amber-950/40 px-5 py-3 text-sm text-amber-200"
        >
          {previewError}
        </div>
      )}

      {/* Main 2-Column Configuration Stage */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
        {/* Left Column: Host Personality Selection */}
        <section className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#162032] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-50">
                Choose Your AI Host
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Select a resident quizmaster or craft a custom host personality
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectHost(customHost)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isCustomSelected
                  ? 'bg-amber-400 text-slate-950'
                  : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Custom Personality</span>
            </button>
          </div>

          {/* 2x2 Preset Host Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {PRESET_HOSTS.map((host) => {
              const isSelected = selectedHost.id === host.id;
              const isPreviewing = previewingId === host.id;
              return (
                <div
                  key={host.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectHost(host)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectHost(host);
                    }
                  }}
                  className={`group relative flex flex-col justify-between rounded-xl border p-4 text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                    isSelected
                      ? 'border-amber-400 bg-[#1c2940] shadow-lg'
                      : 'border-white/10 bg-[#111827]/70 hover:border-white/25 hover:bg-[#192438]'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <HostAvatar host={host} sizeClass="h-16 w-16" />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate text-base font-bold text-slate-50">
                          {host.name}
                        </h3>
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 shrink-0">
                            <Check className="h-3.5 w-3.5" />
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {host.archetype} · Voice: {host.voiceName}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {host.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="text-xs text-slate-400 truncate max-w-[60%]">
                      {isSelected ? 'Selected for show' : 'Click to select'}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handlePreviewVoice(host, e)}
                      disabled={previewingId !== null}
                      className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isPreviewing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5 text-amber-400" />
                      )}
                      <span>{isPreviewing ? 'Speaking...' : 'Hear Voice'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Custom Host Personality Editor (expanded when Custom is active) */}
          {isCustomSelected && (
            <div className="rounded-xl border border-amber-400/40 bg-[#111827] p-5 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  <h3 className="text-base font-bold text-slate-50">
                    Custom Host Builder
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={(e) => handlePreviewVoice(customHost, e)}
                  disabled={previewingId !== null}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-white/10 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {previewingId === customHost.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-amber-400" />
                  )}
                  <span>Test Custom Voice</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="custom-host-name"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Host Name
                  </label>
                  <input
                    id="custom-host-name"
                    type="text"
                    value={customHost.name}
                    onChange={(e) =>
                      onUpdateCustomHost({
                        ...customHost,
                        name: e.target.value,
                      })
                    }
                    placeholder="e.g., Captain Vega"
                    className="w-full rounded-lg border border-white/15 bg-[#162032] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="custom-host-voice"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Studio Voice
                  </label>
                  <select
                    id="custom-host-voice"
                    value={customHost.voiceName}
                    onChange={(e) =>
                      onUpdateCustomHost({
                        ...customHost,
                        voiceName: e.target.value as VoiceName,
                      })
                    }
                    className="w-full rounded-lg border border-white/15 bg-[#162032] px-3 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                  >
                    {VOICE_OPTIONS.map((v) => (
                      <option key={v.value} value={v.value}>
                        {v.label} — {v.tone}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="custom-host-personality"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Personality &amp; Hosting Style
                </label>
                <textarea
                  id="custom-host-personality"
                  rows={2}
                  value={customHost.personalityPrompt}
                  onChange={(e) =>
                    onUpdateCustomHost({
                      ...customHost,
                      personalityPrompt: e.target.value,
                      ttsStyle: e.target.value,
                      tagline: e.target.value.slice(0, 90),
                    })
                  }
                  placeholder="Describe their humor, catchphrases, pacing, and how they react to right or wrong answers..."
                  className="w-full rounded-lg border border-white/15 bg-[#162032] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>
          )}
        </section>

        {/* Right Column: Show Configuration */}
        <section className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#162032] p-6 sm:p-8 space-y-6">
          <div className="space-y-6">
            <div className="flex items-center gap-2 border-b border-white/10 pb-4">
              <Sliders className="h-5 w-5 text-amber-400" />
              <div>
                <h2 className="text-2xl font-bold text-slate-50">
                  Show Settings
                </h2>
                <p className="text-sm text-slate-400">
                  Pick any topic—live Google Search verifies every question
                </p>
              </div>
            </div>

            {/* Topic Input & Quick Picks */}
            <div className="space-y-3">
              <label
                htmlFor="trivia-topic"
                className="block text-sm font-medium text-slate-200"
              >
                Trivia Topic
              </label>
              <input
                id="trivia-topic"
                type="text"
                value={topic}
                onChange={(e) => onChangeTopic(e.target.value)}
                placeholder="Enter any topic (e.g. 2026 Nobel Prizes, Jazz History...)"
                className="w-full rounded-lg border border-white/15 bg-[#0b1120] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
              <div className="flex flex-wrap gap-2 pt-1">
                {CURATED_TOPICS.map((presetTopic) => {
                  const active = topic === presetTopic;
                  return (
                    <button
                      key={presetTopic}
                      type="button"
                      onClick={() => onChangeTopic(presetTopic)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-400 text-slate-950 font-semibold'
                          : 'bg-[#0b1120] text-slate-300 border border-white/10 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {presetTopic}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty Segmented Control */}
            <div className="space-y-2">
              <span className="block text-sm font-medium text-slate-200">
                Difficulty
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0b1120] p-1 border border-white/10">
                {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => onChangeDifficulty(level)}
                    className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      difficulty === level
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {level}{' '}
                    <span className="font-mono opacity-80">
                      ({DIFFICULTY_MULTIPLIERS[level]}×)
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Question Count & Clock */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="block text-sm font-medium text-slate-200">
                  Questions
                </span>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0b1120] p-1 border border-white/10">
                  {[5, 8, 10].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => onChangeCount(num)}
                      className={`rounded-md py-2 text-xs font-mono font-semibold tabular-nums transition-colors cursor-pointer ${
                        questionCount === num
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-sm font-medium text-slate-200">
                  Shot Clock
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#0b1120] p-1 border border-white/10">
                  <button
                    type="button"
                    onClick={() => onChangeTimedMode(true)}
                    className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      timedMode
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    25s Timer
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeTimedMode(false)}
                    className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      !timedMode
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Untimed
                  </button>
                </div>
              </div>
            </div>

            {/* Auto-Speak Host Toggle */}
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b1120] px-4 py-3">
              <div>
                <p className="text-sm font-medium text-slate-100">
                  Auto-Speak Host Voice
                </p>
                <p className="text-xs text-slate-400">
                  Host reads questions and reacts aloud automatically
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoTts}
                onClick={() => onChangeAutoTts(!autoTts)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  autoTts ? 'bg-amber-400' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-slate-950 transition-transform ${
                    autoTts ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="border-t border-white/10 pt-5 space-y-3">
            <button
              type="button"
              onClick={onStartGame}
              disabled={isGenerating || !topic.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3.5 text-base font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Fact-Checking &amp; Writing Show...</span>
                </>
              ) : (
                <>
                  <Play className="h-5 w-5 fill-current" />
                  <span>Start Game with {selectedHost.name}</span>
                </>
              )}
            </button>
            <p className="text-center text-xs text-slate-400 tabular-nums">
              Host: {selectedHost.name} · {questionCount} Questions ·{' '}
              {difficulty} ({DIFFICULTY_MULTIPLIERS[difficulty]}×) · Starting
              Score: 0 pts
              {bestScore > 0 ? ` · Best: ${bestScore} pts` : ''}
            </p>
          </div>
        </section>
      </div>

      {/* Recent Shows Scoreboard */}
      {recentGames.length > 0 && (
        <section className="rounded-2xl border border-white/10 bg-[#162032] p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
            <div>
              <h2 className="text-xl font-bold text-slate-50">
                Recent Broadcasts
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                Personal Best: {bestScore} pts
              </p>
            </div>
            <button
              type="button"
              onClick={onClearHistory}
              className="text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              Clear History
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                  <th className="pb-2.5 pr-4">Topic</th>
                  <th className="pb-2.5 pr-4">Host</th>
                  <th className="pb-2.5 pr-4">Difficulty</th>
                  <th className="pb-2.5 pr-4 text-right">Accuracy</th>
                  <th className="pb-2.5 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {recentGames.map((g) => (
                  <tr key={g.id} className="text-slate-200">
                    <td className="py-3 pr-4 font-medium max-w-[260px] truncate">
                      {g.topic}
                    </td>
                    <td className="py-3 pr-4 text-slate-300 whitespace-nowrap">
                      {g.hostName}
                    </td>
                    <td className="py-3 pr-4 text-slate-400 whitespace-nowrap">
                      {g.difficulty}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-slate-300">
                      {g.correctCount}/{g.totalCount}
                    </td>
                    <td className="py-3 text-right font-mono font-bold tabular-nums text-amber-400">
                      {g.score} pts
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
};
