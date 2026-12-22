'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Trophy } from 'lucide-react';
import { useApp } from './AppProvider';
import { PlayerAvatar } from './PlayerAvatar';
import { apiFetch } from '@/src/lib/api-client';
import { LANGUAGE_META } from '@/src/lib/i18n';
import { formatResponseTime } from '@/src/lib/scoring';
import type { AvatarConfig, LanguageCode } from '@/src/db/schema';

interface LeaderboardRow {
  rank: number;
  userId: number;
  nickname: string;
  language: LanguageCode;
  avatarConfig: AvatarConfig;
  totalScore: number;
  correctCount: number;
  totalQuestions: number;
  avgResponseMs: number;
  matchesPlayed: number;
}

export function LeaderboardView() {
  const { t } = useApp();
  const [windowKey, setWindowKey] = useState<'all' | 'weekly' | 'daily'>('all');
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [myRank, setMyRank] = useState<LeaderboardRow | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (key: 'all' | 'weekly' | 'daily') => {
    setLoading(true);
    try {
      const res = await apiFetch(`/api/leaderboard?window=${key}`);
      if (res.ok) {
        const data = (await res.json()) as {
          rows: LeaderboardRow[];
          myRank: LeaderboardRow | null;
        };
        setRows(data.rows ?? []);
        setMyRank(data.myRank ?? null);
      }
    } catch {
      // non-fatal
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const fetchBoard = () => {
      apiFetch(`/api/leaderboard?window=${windowKey}`)
        .then(async (res) => {
          if (!res.ok || !active) return;
          const data = (await res.json()) as {
            rows: LeaderboardRow[];
            myRank: LeaderboardRow | null;
          };
          if (active) {
            setRows(data.rows ?? []);
            setMyRank(data.myRank ?? null);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    fetchBoard();
    const interval = window.setInterval(fetchBoard, 20_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [windowKey]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
          {([
            ['all', t.leaderboard.allTime],
            ['weekly', t.leaderboard.weekly],
            ['daily', t.leaderboard.daily],
          ] as const).map(([key, label]) => {
            const active = windowKey === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setWindowKey(key)}
                className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => void load(windowKey)}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{t.leaderboard.liveRefresh}</span>
        </button>
      </div>

      {myRank && (
        <div className="rounded-2xl border border-[#2563EB]/40 bg-[#2563EB]/5 dark:bg-[#2563EB]/10 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="font-mono text-2xl font-bold tabular-nums text-[#1D4ED8] dark:text-[#93C5FD]">
              #{myRank.rank}
            </span>
            <PlayerAvatar config={myRank.avatarConfig} size={46} />
            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.leaderboard.yourBest}
              </p>
              <p className="text-base font-bold text-slate-900 dark:text-white">
                {myRank.nickname}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {myRank.totalScore.toLocaleString()}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              {myRank.correctCount}/{myRank.totalQuestions} · {formatResponseTime(myRank.avgResponseMs)}
            </p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] overflow-hidden">
        {loading && rows.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">…</div>
        ) : rows.length === 0 ? (
          <div className="p-14 text-center flex flex-col items-center gap-3">
            <Trophy className="w-8 h-8 text-slate-400" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 max-w-md">
              {t.leaderboard.noScores}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 pl-6 pr-3 w-16">{t.leaderboard.rank}</th>
                  <th className="py-3.5 px-3">{t.leaderboard.player}</th>
                  <th className="py-3.5 px-3 hidden sm:table-cell">{t.leaderboard.language}</th>
                  <th className="py-3.5 px-3 text-right hidden md:table-cell">
                    {t.leaderboard.accuracy}
                  </th>
                  <th className="py-3.5 px-3 text-right hidden sm:table-cell">
                    {t.leaderboard.avgSpeed}
                  </th>
                  <th className="py-3.5 pl-3 pr-6 text-right">{t.leaderboard.score}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {rows.map((row) => {
                  const pct =
                    row.totalQuestions > 0
                      ? Math.round((row.correctCount / row.totalQuestions) * 100)
                      : 0;
                  return (
                    <tr
                      key={row.userId}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 pl-6 pr-3 font-mono font-bold tabular-nums text-slate-700 dark:text-slate-200">
                        {row.rank}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3">
                          <PlayerAvatar config={row.avatarConfig} size={36} />
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {row.nickname}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-600 dark:text-slate-400 hidden sm:table-cell">
                        {LANGUAGE_META[row.language].nativeLabel}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 hidden md:table-cell">
                        {pct}%
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 hidden sm:table-cell">
                        {formatResponseTime(row.avgResponseMs)}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {row.totalScore.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">{t.leaderboard.rulesNote}</p>
    </div>
  );
}
