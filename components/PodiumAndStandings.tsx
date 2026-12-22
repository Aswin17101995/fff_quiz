'use client';

import { useEffect } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { ArrowDown, ArrowUp, Award, Minus } from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import { LANGUAGE_META } from '@/src/lib/i18n';
import { formatResponseTime } from '@/src/lib/scoring';
import type { PublicPlayerSnapshot } from '@/src/lib/room-engine';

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
  maxRows = 12,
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
            className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-4 ${
              isMe
                ? 'border-[#2563EB] bg-[#2563EB]/8 dark:bg-[#2563EB]/15'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-7 font-mono text-base font-bold tabular-nums text-slate-700 dark:text-slate-200 shrink-0">
                #{player.rank}
              </span>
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
                  {LANGUAGE_META[player.language].nativeLabel} · {formatResponseTime(player.totalResponseMs)}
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
