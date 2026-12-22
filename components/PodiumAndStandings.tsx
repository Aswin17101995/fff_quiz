'use client';

import { useEffect } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  ArrowDown,
  ArrowUp,
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Medal,
  Minus,
  MinusCircle,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import { LANGUAGE_META } from '@/src/lib/i18n';
import { formatResponseTime } from '@/src/lib/scoring';
import type { PublicPlayerSnapshot, RoomStandingsPayload } from '@/src/lib/room-engine';

function getPodiumRankClasses(rank: number, isMe: boolean): string {
  if (rank === 1) {
    return isMe
      ? 'border-amber-400 bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-50/80 dark:from-amber-950/50 dark:via-yellow-950/30 dark:to-amber-950/40 ring-2 ring-[#2563EB]/60 shadow-sm'
      : 'border-amber-400/90 bg-gradient-to-r from-amber-50 via-yellow-50/90 to-amber-50/60 dark:from-amber-950/45 dark:via-yellow-950/25 dark:to-amber-950/35 shadow-sm';
  }
  if (rank === 2) {
    return isMe
      ? 'border-slate-400 bg-slate-100/90 dark:bg-slate-800/80 ring-2 ring-[#2563EB]/60'
      : 'border-slate-300 dark:border-slate-600 bg-slate-50/90 dark:bg-slate-800/55';
  }
  if (rank === 3) {
    return isMe
      ? 'border-orange-400/80 bg-orange-50/80 dark:bg-orange-950/35 ring-2 ring-[#2563EB]/60'
      : 'border-orange-300/80 dark:border-orange-800/70 bg-orange-50/60 dark:bg-orange-950/25';
  }
  return isMe
    ? 'border-[#2563EB] bg-[#2563EB]/8 dark:bg-[#2563EB]/15'
    : 'border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#161B22]';
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow-sm shrink-0">
        <Crown className="h-4 w-4 fill-current" />
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-300 dark:bg-slate-600 text-slate-900 dark:text-white shrink-0">
        <Medal className="h-4 w-4" />
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-orange-300 dark:bg-orange-700 text-slate-950 dark:text-white shrink-0">
        <Medal className="h-4 w-4" />
      </span>
    );
  }
  return (
    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 font-mono text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200 shrink-0">
      {rank}
    </span>
  );
}

interface DualStandingsViewProps {
  standings: RoomStandingsPayload;
  mePlayerId?: string | null;
  youLabel?: string;
}

export function DualStandingsView({
  standings,
  mePlayerId,
  youLabel = 'You',
}: DualStandingsViewProps) {
  const qLangMeta = LANGUAGE_META[standings.questionLanguage] ?? LANGUAGE_META.en;

  return (
    <div className="space-y-6">
      {/* Question Summary Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-5 sm:p-6 flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#2563EB]/10 text-[#1D4ED8] dark:text-[#93C5FD] text-xs font-bold tabular-nums">
              Question {standings.questionNumber}
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold">
              {qLangMeta.nativeLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-[#059669] dark:text-[#6EE7B7]">
              <Users className="w-3.5 h-3.5" />
              {standings.submittedCount} submitted
            </span>
            {standings.unansweredCount > 0 && (
              <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <MinusCircle className="w-3.5 h-3.5" />
                {standings.unansweredCount} unanswered
              </span>
            )}
          </div>
        </div>

        <p className="text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-100 line-clamp-2">
          {standings.questionTitle}
        </p>
      </motion.div>

      {/* Side-by-Side Desktop / Stacked Mobile Dual Leaderboards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* LEFT: Current Question Top 10 */}
        <motion.section
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
          aria-label={`Question ${standings.questionNumber} Top 10 Standings`}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#2563EB] shrink-0" />
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate">
                  Question {standings.questionNumber} – Top 10 Standings
                </h2>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Current question only · Correct first, then fastest time
              </p>
            </div>
            <span className="font-mono text-xs font-bold tabular-nums px-2 py-1 rounded-md bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
              {standings.currentQuestionTop10.length}
            </span>
          </div>

          <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800/80 grid grid-cols-[minmax(0,1fr)_auto_auto] gap-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <span>Rank &amp; Player</span>
            <span className="text-right w-18">Time Taken</span>
            <span className="text-right w-24">Answer Status</span>
          </div>

          <div className="p-3 space-y-2">
            {standings.currentQuestionTop10.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                No player records for this question yet.
              </p>
            ) : (
              standings.currentQuestionTop10.map((row, idx) => {
                const isMe = Boolean(mePlayerId && row.playerId === mePlayerId);
                return (
                  <motion.div
                    key={row.playerId}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.035 }}
                    className={`rounded-xl border px-3 py-2.5 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 ${getPodiumRankClasses(row.rank, isMe)}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <RankBadge rank={row.rank} />
                      <PlayerAvatar config={row.avatarConfig} size={32} className="hidden sm:block shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`truncate ${
                              row.rank === 1
                                ? 'text-sm sm:text-base font-extrabold text-slate-950 dark:text-white'
                                : 'text-xs sm:text-sm font-bold text-slate-900 dark:text-white'
                            }`}
                          >
                            {row.nickname}
                          </span>
                          {isMe && (
                            <span className="text-[10px] font-bold text-[#1D4ED8] dark:text-[#93C5FD] shrink-0">
                              ({youLabel})
                            </span>
                          )}
                        </div>
                        {row.rank === 1 && row.status === 'answered' && row.isCorrect && (
                          <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                            Fastest Finger
                          </span>
                        )}
                      </div>
                    </div>

                    <span className="font-mono text-xs sm:text-sm font-bold tabular-nums text-slate-800 dark:text-slate-100 text-right w-18 whitespace-nowrap">
                      {formatResponseTime(row.responseTimeMs)}
                    </span>

                    <div className="flex justify-end w-24 shrink-0">
                      {row.status === 'unanswered' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-semibold whitespace-nowrap">
                          <MinusCircle className="w-3 h-3" />
                          <span>Unanswered</span>
                        </span>
                      ) : row.isCorrect ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#059669]/15 text-[#047857] dark:text-[#6EE7B7] text-[11px] font-bold whitespace-nowrap">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Correct</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E11D48]/15 text-[#BE123C] dark:text-[#FDA4AF] text-[11px] font-bold whitespace-nowrap">
                          <XCircle className="w-3 h-3" />
                          <span>Incorrect</span>
                        </span>
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </motion.section>

        {/* RIGHT: Overall Game Top 10 */}
        <motion.section
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          aria-label="Overall Top 10 Standings"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#D97706] shrink-0" />
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate">
                  Overall Top 10 Standings
                </h2>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Questions 1–{standings.questionNumber} · Points, then correct, then fastest total time
              </p>
            </div>
            <span className="font-mono text-xs font-bold tabular-nums px-2 py-1 rounded-md bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
              {standings.overallTop10.length}
            </span>
          </div>

          <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800/80 grid grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:grid-cols-[minmax(0,1fr)_3.25rem_3.25rem_4.5rem_4.75rem] gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <span>Rank &amp; Player</span>
            <span className="text-center hidden sm:block">Correct</span>
            <span className="text-center hidden sm:block">Wrong</span>
            <span className="text-right">Points</span>
            <span className="text-right">Avg. Time</span>
          </div>

          <div className="p-3 space-y-2">
            {standings.overallTop10.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                No overall standings available yet.
              </p>
            ) : (
              standings.overallTop10.map((row, idx) => {
                const isMe = Boolean(mePlayerId && row.playerId === mePlayerId);
                const delta = row.previousRank - row.rank;
                return (
                  <motion.div
                    key={row.playerId}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.035 }}
                    className={`rounded-xl border px-3 py-2.5 grid grid-cols-[minmax(0,1fr)_auto_auto] sm:grid-cols-[minmax(0,1fr)_3.25rem_3.25rem_4.5rem_4.75rem] items-center gap-2 ${getPodiumRankClasses(row.rank, isMe)}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <RankBadge rank={row.rank} />
                      <PlayerAvatar config={row.avatarConfig} size={32} className="hidden sm:block shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`truncate ${
                              row.rank === 1
                                ? 'text-sm sm:text-base font-extrabold text-slate-950 dark:text-white'
                                : 'text-xs sm:text-sm font-bold text-slate-900 dark:text-white'
                            }`}
                          >
                            {row.nickname}
                          </span>
                          {isMe && (
                            <span className="text-[10px] font-bold text-[#1D4ED8] dark:text-[#93C5FD] shrink-0">
                              ({youLabel})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
                          <span className="sm:hidden">
                            <span className="text-[#059669] font-semibold">{row.correctCount}C</span>
                            {' / '}
                            <span className="text-[#E11D48] font-semibold">{row.incorrectCount}W</span>
                          </span>
                          {delta > 0 ? (
                            <span className="inline-flex items-center gap-0.5 text-[#059669] font-semibold">
                              <ArrowUp className="w-3 h-3" />+{delta}
                            </span>
                          ) : delta < 0 ? (
                            <span className="inline-flex items-center gap-0.5 text-[#E11D48] font-semibold">
                              <ArrowDown className="w-3 h-3" />{delta}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5">
                              <Minus className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className="hidden sm:block text-center font-mono text-xs font-bold tabular-nums text-[#059669] dark:text-[#6EE7B7]">
                      {row.correctCount}
                    </span>

                    <span className="hidden sm:block text-center font-mono text-xs font-bold tabular-nums text-[#E11D48] dark:text-[#FDA4AF]">
                      {row.incorrectCount}
                    </span>

                    <span className="text-right font-mono text-xs sm:text-sm font-extrabold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                      {row.score.toLocaleString()}
                    </span>

                    <span className="text-right font-mono text-[11px] sm:text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatResponseTime(row.avgResponseMs)}
                    </span>
                  </motion.div>
                );
              })
            )}
          </div>
        </motion.section>
      </div>
    </div>
  );
}

interface StandingsListProps {
  players: PublicPlayerSnapshot[];
  mePlayerId?: string | null;
  pointsLabel: string;
  youLabel: string;
  maxRows?: number;
}

export function StandingsList({
  players,
  mePlayerId,
  pointsLabel,
  youLabel,
  maxRows = 10,
}: StandingsListProps) {
  const visible = players.slice(0, maxRows);

  return (
    <div className="space-y-2.5">
      {visible.map((player) => {
        const delta = player.previousRank - player.rank;
        const isMe = Boolean(mePlayerId && player.playerId === mePlayerId);
        return (
          <motion.div
            key={player.playerId}
            layout
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-4 ${getPodiumRankClasses(player.rank, isMe)}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <RankBadge rank={player.rank} />
              <PlayerAvatar config={player.avatarConfig} size={40} />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                    {player.nickname}
                  </span>
                  {isMe && (
                    <span className="text-[11px] font-semibold text-[#1D4ED8] dark:text-[#93C5FD]">
                      ({youLabel})
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {player.correctCount} correct · {player.incorrectCount} incorrect ·{' '}
                  {formatResponseTime(player.avgResponseMs)} avg
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <span className="text-xs font-semibold tabular-nums inline-flex items-center gap-0.5 text-slate-500 dark:text-slate-400">
                {delta > 0 ? (
                  <>
                    <ArrowUp className="w-3.5 h-3.5 text-[#059669]" />
                    <span className="text-[#059669]">+{delta}</span>
                  </>
                ) : delta < 0 ? (
                  <>
                    <ArrowDown className="w-3.5 h-3.5 text-[#E11D48]" />
                    <span className="text-[#E11D48]">{delta}</span>
                  </>
                ) : (
                  <Minus className="w-3.5 h-3.5" />
                )}
              </span>

              <div className="text-right">
                <div className="font-mono text-base sm:text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                  {player.score.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{pointsLabel}</div>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

interface PodiumDisplayProps {
  players: PublicPlayerSnapshot[];
  title: string;
  pointsLabel: string;
}

export function PodiumDisplay({ players, title, pointsLabel }: PodiumDisplayProps) {
  const first = players[0];
  const second = players[1];
  const third = players[2];

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.6 },
      colors: ['#2563EB', '#059669', '#F59E0B', '#E11D48'],
    });
  }, []);

  const slots = [
    { place: 2, player: second, heightClass: 'h-32 sm:h-40', tone: 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white' },
    { place: 1, player: first, heightClass: 'h-44 sm:h-56', tone: 'bg-[#F59E0B] text-slate-950' },
    { place: 3, player: third, heightClass: 'h-24 sm:h-32', tone: 'bg-[#D97706]/30 dark:bg-[#B45309]/40 text-slate-900 dark:text-white' },
  ];

  return (
    <div className="space-y-8">
      <div className="text-center">
        <Award className="w-8 h-8 text-[#D97706] mx-auto mb-2" />
        <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
          {title}
        </h2>
      </div>

      <div className="max-w-2xl mx-auto grid grid-cols-3 gap-3 sm:gap-5 items-end pt-6">
        {slots.map((slot) => (
          <motion.div
            key={slot.place}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: slot.place === 1 ? 0.25 : slot.place === 2 ? 0.1 : 0 }}
            className="flex flex-col items-center"
          >
            {slot.player ? (
              <>
                <PlayerAvatar config={slot.player.avatarConfig} size={slot.place === 1 ? 82 : 62} />
                <p className="mt-2 font-bold text-sm sm:text-base text-slate-900 dark:text-white text-center truncate max-w-full px-1">
                  {slot.player.nickname}
                </p>
                <p className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-slate-600 dark:text-slate-300 mb-3">
                  {slot.player.score.toLocaleString()} {pointsLabel}
                </p>
              </>
            ) : (
              <div className="mb-3 h-16" />
            )}

            <div
              className={`w-full rounded-t-2xl flex items-center justify-center font-mono text-3xl sm:text-4xl font-extrabold tabular-nums ${slot.heightClass} ${slot.tone}`}
            >
              {slot.place}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
