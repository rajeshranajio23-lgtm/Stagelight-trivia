import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mic,
  Search,
  Volume2,
  VolumeX,
  XCircle,
  ArrowRight,
  Clock,
  Flame,
  Sparkles,
} from 'lucide-react';
import {
  AnswerRecord,
  Difficulty,
  GroundingSource,
  HostPersona,
  TriviaQuestion,
} from '../types/trivia';
import { DIFFICULTY_MULTIPLIERS } from '../data/hosts';
import { HostAvatar } from './HostAvatar';

interface LiveStageViewProps {
  host: HostPersona;
  topic: string;
  difficulty: Difficulty;
  questions: TriviaQuestion[];
  currentIndex: number;
  score: number;
  bestScore: number;
  streak: number;
  timedMode: boolean;
  timeRemaining: number;
  selectedOption: number | null;
  isRevealed: boolean;
  isSpeakingTts: boolean;
  ttsError: string | null;
  autoTts: boolean;
  sfxMuted: boolean;
  lastAnswerRecord: AnswerRecord | null;
  authToken: string;
  onUnauthorized: () => void;
  onSelectAnswer: (index: number) => void;
  onNextQuestion: () => void;
  onReplayHostVoice: () => void;
  onToggleAutoTts: () => void;
  onToggleSfxMute: () => void;
  onOpenVoiceLounge: () => void;
  onSpeakText: (text: string) => void;
  onAskAgent: (questionText: string) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const LiveStageView: React.FC<LiveStageViewProps> = ({
  host,
  topic,
  difficulty,
  questions,
  currentIndex,
  score,
  bestScore,
  streak,
  timedMode,
  timeRemaining,
  selectedOption,
  isRevealed,
  isSpeakingTts,
  ttsError,
  autoTts,
  sfxMuted,
  lastAnswerRecord,
  authToken,
  onUnauthorized,
  onSelectAnswer,
  onNextQuestion,
  onReplayHostVoice,
  onToggleAutoTts,
  onToggleSfxMute,
  onOpenVoiceLounge,
  onSpeakText,
  onAskAgent,
}) => {
  const question = questions[currentIndex];
  const [factPrompt, setFactPrompt] = useState('');
  const [factLoading, setFactLoading] = useState(false);
  const [factReply, setFactReply] = useState<string | null>(null);
  const [factSources, setFactSources] = useState<GroundingSource[]>([]);
  const [factError, setFactError] = useState<string | null>(null);

  useEffect(() => {
    setFactPrompt('');
    setFactReply(null);
    setFactSources([]);
    setFactError(null);
  }, [currentIndex]);

  // Keyboard shortcuts: 1-4 / A-D to answer, Enter/Space for next, R to replay voice
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (!isRevealed) {
        const keyMap: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
          a: 0,
          b: 1,
          c: 2,
          d: 3,
        };
        const idx = keyMap[e.key.toLowerCase()];
        if (idx !== undefined) {
          e.preventDefault();
          onSelectAnswer(idx);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onNextQuestion();
      }

      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        onReplayHostVoice();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRevealed, onSelectAnswer, onNextQuestion, onReplayHostVoice]);

  if (!question) return null;

  const isCorrect = lastAnswerRecord?.isCorrect ?? false;
  const hostLine = isRevealed
    ? isCorrect
      ? question.hostCorrectQuip
      : question.hostWrongQuip
    : question.hostIntro;

  const handleFactCheckSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = factPrompt.trim();
    if (!query || factLoading) return;

    setFactLoading(true);
    setFactError(null);
    try {
      const res = await fetch('/api/trivia/factcheck', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          question: question.question,
          correctAnswer: question.options[question.correctIndex],
          userPrompt: query,
          hostName: host.name,
          hostPersonality: host.personalityPrompt,
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Fact-check request failed.');
      }
      setFactReply(data.reply);
      setFactSources(data.sources || []);
      if (autoTts && data.reply) {
        onSpeakText(data.reply);
      }
    } catch (err) {
      setFactError(
        err instanceof Error ? err.message : 'Unable to fact-check right now.'
      );
    } finally {
      setFactLoading(false);
    }
  };

  const displaySources =
    factSources.length > 0 ? factSources : question.sources ?? [];

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-6 space-y-6">
      {/* Unobtrusive Top HUD */}
      <section
        aria-label="Game status"
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#162032] px-5 py-3.5"
      >
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-300">
          <span className="font-mono font-semibold text-slate-50 tabular-nums">
            Question {currentIndex + 1} / {questions.length}
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="truncate max-w-[260px] text-slate-200">
            {question.category || topic}
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="text-slate-400 font-mono tabular-nums">
            {difficulty} ({DIFFICULTY_MULTIPLIERS[difficulty]}×)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          {timedMode && (
            <div
              className={`inline-flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums ${
                !isRevealed && timeRemaining <= 6
                  ? 'text-red-400'
                  : 'text-slate-200'
              }`}
            >
              <Clock className="h-4 w-4 text-amber-400" />
              <span>{isRevealed ? 'Locked' : `${timeRemaining}s`}</span>
            </div>
          )}

          <div className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-slate-200 tabular-nums">
            <Flame className="h-4 w-4 text-amber-400" />
            <span>Streak: {streak}</span>
          </div>

          <div className="flex items-center gap-3 font-mono tabular-nums">
            <div className="text-sm sm:text-base font-bold text-amber-400">
              <span className="text-slate-400 font-medium mr-1.5">Score:</span>
              <span>{score} pts</span>
            </div>
            {isRevealed && lastAnswerRecord && lastAnswerRecord.pointsEarned > 0 && (
              <span className="text-xs font-semibold text-emerald-400">
                (+{lastAnswerRecord.pointsEarned})
              </span>
            )}
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <div className="text-xs font-medium text-slate-400">
              Best: <span className="text-slate-200">{bestScore} pts</span>
            </div>
          </div>

          <div className="flex items-center gap-2 border-l border-white/10 pl-4">
            <button
              type="button"
              onClick={onToggleAutoTts}
              title={
                autoTts
                  ? 'Auto host voice is on'
                  : 'Auto host voice is off'
              }
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                autoTts
                  ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
                  : 'border-white/10 bg-[#0b1120] text-slate-400 hover:text-slate-200'
              }`}
            >
              {autoTts ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>Host Voice</span>
            </button>

            <button
              type="button"
              onClick={onToggleSfxMute}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                !sfxMuted
                  ? 'border-white/15 bg-[#0b1120] text-slate-200 hover:bg-white/5'
                  : 'border-white/10 bg-[#0b1120] text-slate-500'
              }`}
            >
              {sfxMuted ? 'SFX Off' : 'SFX On'}
            </button>
          </div>
        </div>
      </section>

      {/* Main Arena: Host Podium + Question Board */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Host Podium (Left 4 cols) */}
        <aside className="lg:col-span-4 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#162032] p-6 space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <HostAvatar host={host} sizeClass="h-16 w-16" />
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold text-slate-50">
                  {host.name}
                </h2>
                <p className="truncate text-xs text-slate-400">
                  {host.archetype}
                </p>
              </div>
            </div>

            {/* Host Dialogue Card */}
            <div className="rounded-xl border border-white/10 bg-[#0b1120] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                <span>
                  {isRevealed ? 'Host Reaction' : 'Host Intro'}
                </span>
                {isSpeakingTts && (
                  <span className="inline-flex items-center gap-1 font-medium text-amber-400">
                    <Volume2 className="h-3.5 w-3.5" />
                    Speaking
                  </span>
                )}
              </div>
              <p className="text-sm leading-relaxed text-slate-100">
                &ldquo;{hostLine.replace(/<[^>]+>/g, '')}&rdquo;
              </p>

              {isRevealed && question.funFact && (
                <div className="border-t border-white/10 pt-3">
                  <p className="text-xs font-medium text-amber-400 mb-1">
                    Studio Note
                  </p>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {question.funFact}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onReplayHostVoice}
              disabled={isSpeakingTts}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#0b1120] px-4 py-2.5 text-sm font-medium text-slate-100 hover:bg-white/5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isSpeakingTts ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                  <span>Host Speaking...</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4 text-amber-400" />
                  <span>Replay Host Voice</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenVoiceLounge}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-4 py-2.5 text-sm font-semibold text-slate-50 hover:bg-white/15 transition-colors cursor-pointer"
            >
              <Mic className="h-4 w-4 text-amber-400" />
              <span>Talk to {host.name} Live</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const prompt = isRevealed
                  ? `Explain this trivia question and why "${question.options[question.correctIndex]}" is the right answer: ${question.question}`
                  : `Please answer and explain this question: ${question.question} (Options: ${question.options.join(', ')})`;
                onAskAgent(prompt);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-sm font-semibold text-amber-300 hover:bg-amber-400/20 transition-colors cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>Ask AI Agent</span>
            </button>

            {ttsError && (
              <p className="text-xs text-amber-300 leading-snug pt-1">
                {ttsError}
              </p>
            )}
          </div>
        </aside>

        {/* Question & Answers (Right 8 cols) */}
        <section className="lg:col-span-8 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#162032] p-6 sm:p-8 space-y-6">
          <div className="space-y-6">
            <h1 className="text-2xl sm:text-3xl font-bold leading-snug text-slate-50">
              {question.question}
            </h1>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {question.options.map((optionText, idx) => {
                const isSelected = selectedOption === idx;
                const isRightOption = idx === question.correctIndex;

                let cardStyle =
                  'border-white/15 bg-[#0b1120] text-slate-100 hover:border-amber-400/70 hover:bg-[#131d33]';
                let badgeStyle =
                  'bg-white/10 text-slate-200 border border-white/10';
                let statusLabel: string | null = null;

                if (isRevealed) {
                  if (isRightOption) {
                    cardStyle =
                      'border-emerald-400 bg-emerald-950/50 text-emerald-50';
                    badgeStyle =
                      'bg-emerald-500 text-slate-950 border-emerald-400';
                    statusLabel = 'Correct';
                  } else if (isSelected && !isRightOption) {
                    cardStyle = 'border-red-400 bg-red-950/50 text-red-100';
                    badgeStyle = 'bg-red-500 text-white border-red-400';
                    statusLabel = 'Your Pick';
                  } else {
                    cardStyle =
                      'border-white/5 bg-[#0b1120]/50 text-slate-500';
                    badgeStyle =
                      'bg-white/5 text-slate-500 border-white/5';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isRevealed}
                    onClick={() => onSelectAnswer(idx)}
                    className={`flex min-h-[72px] items-center justify-between gap-4 rounded-xl border p-4 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                      !isRevealed ? 'cursor-pointer active:scale-[0.99]' : 'cursor-default'
                    } ${cardStyle}`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-bold ${badgeStyle}`}
                      >
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="text-sm sm:text-base font-medium leading-snug">
                        {optionText}
                      </span>
                    </div>

                    {isRevealed && isRightOption && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 shrink-0">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{statusLabel}</span>
                      </span>
                    )}
                    {isRevealed && isSelected && !isRightOption && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-300 shrink-0">
                        <XCircle className="h-4 w-4" />
                        <span>{statusLabel}</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reveal Explanation + Next Question Action */}
          {isRevealed && (
            <div className="space-y-5 border-t border-white/10 pt-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    {isCorrect ? (
                      <span className="inline-flex flex-wrap items-center gap-1.5 text-emerald-400">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>
                          Correct · +{lastAnswerRecord?.pointsEarned ?? 0} pts
                        </span>
                        {lastAnswerRecord && (
                          <span className="font-mono text-xs font-normal text-emerald-300/80 tabular-nums">
                            (({lastAnswerRecord.basePoints} base +{' '}
                            {lastAnswerRecord.speedBonus} speed
                            {lastAnswerRecord.streakBonus > 0
                              ? ` + ${lastAnswerRecord.streakBonus} streak`
                              : ''}
                            ) × {lastAnswerRecord.multiplier}×)
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-red-400">
                        <XCircle className="h-4 w-4" />
                        {selectedOption === null
                          ? "Time's Up · +0 pts"
                          : 'Incorrect · +0 pts'}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {question.explanation}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onNextQuestion}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>
                    {currentIndex + 1 >= questions.length
                      ? 'See Final Score'
                      : 'Next Question'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Search Grounding & Live Fact-Check Panel */}
              <div className="rounded-xl border border-white/10 bg-[#0b1120] p-4 space-y-3">
                <form
                  onSubmit={handleFactCheckSubmit}
                  className="flex flex-col gap-2 sm:flex-row"
                >
                  <input
                    type="text"
                    value={factPrompt}
                    onChange={(e) => setFactPrompt(e.target.value)}
                    placeholder={`Ask ${host.name} to double-check or explain more via Google Search...`}
                    className="flex-1 rounded-lg border border-white/15 bg-[#162032] px-3.5 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={factLoading || !factPrompt.trim()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-100 hover:bg-white/15 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {factLoading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
                        <span>Checking...</span>
                      </>
                    ) : (
                      <>
                        <Search className="h-3.5 w-3.5 text-amber-400" />
                        <span>Fact-Check</span>
                      </>
                    )}
                  </button>
                </form>

                {factError && (
                  <p className="text-xs text-red-300">{factError}</p>
                )}

                {factReply && (
                  <div className="rounded-lg bg-[#162032] p-3 text-xs sm:text-sm text-slate-200 leading-relaxed border border-white/10">
                    <span className="font-semibold text-amber-400">
                      {host.name}:{' '}
                    </span>
                    {factReply}
                  </div>
                )}

                {displaySources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-slate-400">
                    <span className="font-medium text-slate-300">
                      Verified Sources:
                    </span>
                    {displaySources.slice(0, 4).map((src) => (
                      <a
                        key={src.uri}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 hover:underline truncate max-w-[220px]"
                      >
                        <span className="truncate">{src.title}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};
