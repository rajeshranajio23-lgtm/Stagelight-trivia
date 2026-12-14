import React from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Mic,
  RotateCcw,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  AnswerRecord,
  Difficulty,
  GroundingSource,
  HostPersona,
} from '../types/trivia';
import { DIFFICULTY_MULTIPLIERS } from '../data/hosts';
import { HostAvatar } from './HostAvatar';

interface GameOverViewProps {
  host: HostPersona;
  topic: string;
  difficulty: Difficulty;
  rawScore: number;
  score: number;
  bestScore: number;
  bestStreak: number;
  records: AnswerRecord[];
  sources: GroundingSource[];
  isSpeakingTts: boolean;
  onSpeakSummary: (summaryText: string) => void;
  onOpenVoiceLounge: () => void;
  onPlayAgain: () => void;
  onChangeSetup: () => void;
}

export const GameOverView: React.FC<GameOverViewProps> = ({
  host,
  topic,
  difficulty,
  rawScore,
  score,
  bestScore,
  bestStreak,
  records,
  sources,
  isSpeakingTts,
  onSpeakSummary,
  onOpenVoiceLounge,
  onPlayAgain,
  onChangeSetup,
}) => {
  const correctCount = records.filter((r) => r.isCorrect).length;
  const totalCount = records.length;
  const accuracy =
    totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  const closingLine =
    accuracy >= 80
      ? `Commanding performance! You finished with ${score} points and ${correctCount} out of ${totalCount} right. That podium practically belongs to you.`
      : accuracy >= 50
        ? `Solid effort on ${topic}! You locked in ${correctCount} of ${totalCount} for ${score} points—plenty to build on for the rematch.`
        : `Well, ${topic} threw a few curveballs tonight! ${score} points on the board—step back up whenever you are ready for redemption.`;

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-8 space-y-8">
      {/* Final Scoreboard Hero */}
      <section className="rounded-2xl border border-white/10 bg-[#162032] p-8 space-y-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-5">
            <HostAvatar host={host} sizeClass="h-20 w-20" />
            <div className="space-y-2">
              <p className="text-xs font-medium text-amber-400">
                Final Broadcast Scorecard · {topic} · {difficulty}
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold text-slate-50">
                Show Complete
              </h1>
              <p className="max-w-2xl text-sm sm:text-base text-slate-300 leading-relaxed">
                <span className="font-semibold text-slate-100">
                  {host.name}:
                </span>{' '}
                &ldquo;{closingLine}&rdquo;
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onSpeakSummary(closingLine)}
              disabled={isSpeakingTts}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0b1120] px-4 py-2.5 text-sm font-medium text-slate-100 hover:bg-white/5 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Volume2 className="h-4 w-4 text-amber-400" />
              <span>{isSpeakingTts ? 'Speaking...' : 'Hear Verdict'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenVoiceLounge}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-slate-50 hover:bg-white/15 transition-colors cursor-pointer"
            >
              <Mic className="h-4 w-4 text-amber-400" />
              <span>Debrief Live</span>
            </button>

            <button
              type="button"
              onClick={onPlayAgain}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Play Again</span>
            </button>
          </div>
        </div>

        {/* 4-Column Score Strip */}
        <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-6 sm:grid-cols-4">
          <div className="rounded-xl bg-[#0b1120] border border-white/10 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-slate-400">Final Score</p>
              {score > 0 && score >= bestScore ? (
                <span className="text-xs font-semibold text-amber-300">
                  Personal Best
                </span>
              ) : (
                <span className="text-xs text-slate-400 font-mono tabular-nums">
                  Best: {bestScore}
                </span>
              )}
            </div>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-amber-400 tabular-nums">
              {score} pts
            </p>
            <p className="mt-1 font-mono text-xs text-slate-400 tabular-nums">
              {rawScore} raw × {DIFFICULTY_MULTIPLIERS[difficulty]}× ({difficulty})
            </p>
          </div>
          <div className="rounded-xl bg-[#0b1120] border border-white/10 p-4">
            <p className="text-xs text-slate-400">Accuracy</p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-slate-50 tabular-nums">
              {accuracy}%
            </p>
          </div>
          <div className="rounded-xl bg-[#0b1120] border border-white/10 p-4">
            <p className="text-xs text-slate-400">Correct Answers</p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-slate-50 tabular-nums">
              {correctCount} / {totalCount}
            </p>
          </div>
          <div className="rounded-xl bg-[#0b1120] border border-white/10 p-4">
            <p className="text-xs text-slate-400">Best Streak</p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-emerald-400 tabular-nums">
              {bestStreak}
            </p>
          </div>
        </div>
      </section>

      {/* Round-by-Round Review */}
      <section className="rounded-2xl border border-white/10 bg-[#162032] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <h2 className="text-xl font-bold text-slate-50">
            Question Breakdown
          </h2>
          <button
            type="button"
            onClick={onChangeSetup}
            className="text-sm font-medium text-amber-400 hover:text-amber-300 hover:underline cursor-pointer"
          >
            Switch Host or Topic
          </button>
        </div>

        <div className="divide-y divide-white/10">
          {records.map((rec, i) => (
            <div key={rec.questionId} className="py-4 first:pt-0 last:pb-0 space-y-2">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-100">
                    <span className="font-mono text-slate-400 mr-2 tabular-nums">
                      0{i + 1}.
                    </span>
                    {rec.question}
                  </p>
                  <p className="text-xs text-slate-400">
                    Answer:{' '}
                    <span className="text-slate-200 font-medium">
                      {rec.options[rec.correctIndex]}
                    </span>
                    {!rec.isCorrect && rec.selectedIndex !== null && (
                      <>
                        {' · '}Your pick:{' '}
                        <span className="text-red-300">
                          {rec.options[rec.selectedIndex]}
                        </span>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {rec.isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      +{rec.pointsEarned}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-400">
                      <XCircle className="h-4 w-4" />
                      +0
                    </span>
                  )}
                </div>
              </div>
              {rec.explanation && (
                <p className="text-xs leading-relaxed text-slate-400">
                  {rec.explanation}
                </p>
              )}
            </div>
          ))}
        </div>

        {sources.length > 0 && (
          <div className="border-t border-white/10 pt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
            <span className="font-semibold text-slate-200">
              Google Search Sources Used:
            </span>
            {sources.map((src) => (
              <a
                key={src.uri}
                href={src.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-amber-300 hover:underline truncate max-w-[260px]"
              >
                <span className="truncate">{src.title}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};
