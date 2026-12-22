'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight, Pencil, Play, Radio, Trophy, Users } from 'lucide-react';
import { TopNav } from '@/components/TopNav';
import { ControlsStrip } from '@/components/ControlsStrip';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { AvatarPickerModal } from '@/components/AvatarPickerModal';
import { useApp } from '@/components/AppProvider';
import { apiFetch } from '@/src/lib/api-client';
import { LANGUAGE_META, pickLocalizedText } from '@/src/lib/i18n';
import type { AvatarConfig, LanguageCode, LocalizedText } from '@/src/db/schema';

interface PublicQuizItem {
  id: number;
  title: LocalizedText;
  description: LocalizedText;
  sourceLanguages: LanguageCode[];
  isRanked: boolean;
  questionCount: number;
}

interface ActiveRoomSummary {
  code: string;
  quizTitle: LocalizedText;
  playerCount: number;
  maxPlayers: number;
  phase: string;
  isRanked: boolean;
  sourceLanguages: LanguageCode[];
}

export default function HomePage() {
  const router = useRouter();
  const { t, nickname, setNickname, avatar, setAvatar, saveProfileToServer, user } = useApp();

  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);

  const [roomCode, setRoomCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);

  const [quizzes, setQuizzes] = useState<PublicQuizItem[]>([]);
  const [activeRooms, setActiveRooms] = useState<ActiveRoomSummary[]>([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(true);
  const [launchingQuizId, setLaunchingQuizId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [quizRes, roomRes] = await Promise.all([
          fetch('/api/quizzes'),
          fetch('/api/rooms'),
        ]);
        if (quizRes.ok && active) {
          const data = (await quizRes.json()) as { quizzes: PublicQuizItem[] };
          setQuizzes(data.quizzes ?? []);
        }
        if (roomRes.ok && active) {
          const data = (await roomRes.json()) as { rooms: ActiveRoomSummary[] };
          setActiveRooms(data.rooms ?? []);
        }
      } catch {
        // non-fatal
      } finally {
        if (active) setLoadingQuizzes(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const mapErrorCode = (code?: string, fallback?: string) => {
    switch (code) {
      case 'ROOM_NOT_FOUND':
        return t.errors.roomNotFound;
      case 'ROOM_FULL':
        return t.errors.roomFull;
      case 'NICKNAME_EMPTY':
        return t.errors.nicknameEmpty;
      case 'NICKNAME_TOO_LONG':
        return t.errors.nicknameLong;
      case 'NICKNAME_INVALID_CHARS':
        return t.errors.nicknameChars;
      case 'NICKNAME_PROFANITY':
        return t.errors.nicknameProfanity;
      case 'NICKNAME_EXISTS':
        return t.errors.nicknameExists;
      default:
        return fallback || t.errors.generic;
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');
    const code = roomCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      setJoinError(t.errors.invalidCode);
      return;
    }
    if (nickname.trim().length < 2) {
      setJoinError(t.errors.nicknameEmpty);
      return;
    }

    setJoining(true);
    try {
      const res = await apiFetch(`/api/rooms/${code}/join`, {
        method: 'POST',
        body: JSON.stringify({
          nickname: nickname.trim(),
          language: 'en',
          avatarConfig: avatar,
        }),
      });
      const data = (await res.json()) as { error?: string; code?: string };
      if (!res.ok) {
        setJoinError(mapErrorCode(data.code, data.error));
        return;
      }
      router.push(`/play/${code}`);
    } catch {
      setJoinError(t.errors.generic);
    } finally {
      setJoining(false);
    }
  };

  const handleLaunchQuiz = async (quiz: PublicQuizItem) => {
    if (!user) {
      router.push('/host');
      return;
    }
    setLaunchingQuizId(quiz.id);
    try {
      const res = await apiFetch('/api/rooms', {
        method: 'POST',
        body: JSON.stringify({
          quizId: quiz.id,
          isRanked: quiz.isRanked,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setJoinError(err.error || t.errors.generic);
        return;
      }
      const data = (await res.json()) as { code: string };
      router.push(`/host/${data.code}`);
    } catch {
      setJoinError(t.errors.generic);
    } finally {
      setLaunchingQuizId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopNav />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pb-20">
        <ControlsStrip />

        {/* 2-Column Hero Split */}
        <section className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] mb-3">
                Fastest Finger · Per-Question English &amp; Tamil
              </p>
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-slate-900 dark:text-white max-w-2xl">
                {t.hero.title}
              </h1>
              <p className="mt-5 text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
                {t.hero.subtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/play/local"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Play solo</span>
                </Link>
                <Link
                  href="/host"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{t.hero.hostCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/leaderboard"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Trophy className="w-4 h-4" />
                  <span>{t.nav.leaderboard}</span>
                </Link>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  500 + 500
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Base points plus speed bonus per correct answer
                </p>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  100
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Concurrent players per live SSE room
                </p>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  3
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Scripts synced on one shared server timer
                </p>
              </div>
            </div>
          </div>

          {/* Join Live Room Card */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {t.hero.joinTitle}
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                {t.hero.joinSubtitle}
              </p>

              <form onSubmit={handleJoin} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="room-code"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    {t.hero.roomCodeLabel}
                  </label>
                  <input
                    id="room-code"
                    type="text"
                    maxLength={6}
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    placeholder={t.hero.roomCodePlaceholder}
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-lg font-bold tracking-[0.22em] text-slate-900 dark:text-white uppercase placeholder:font-sans placeholder:tracking-normal placeholder:font-normal placeholder:text-sm"
                    autoComplete="off"
                  />
                </div>

                <div>
                  <label
                    htmlFor="nickname"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    {t.hero.nicknameLabel}
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setAvatarPickerOpen(true)}
                      aria-label="Choose avatar"
                      title="Change avatar"
                      className="relative shrink-0 rounded-full cursor-pointer group focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    >
                      <PlayerAvatar config={avatar} size={48} />
                      <span className="absolute -bottom-0.5 -right-0.5 h-5 w-5 rounded-full bg-[#2563EB] text-white inline-flex items-center justify-center ring-2 ring-white dark:ring-[#161B22] group-hover:scale-105 transition-transform">
                        <Pencil className="w-2.5 h-2.5" />
                      </span>
                    </button>
                    <input
                      id="nickname"
                      type="text"
                      maxLength={24}
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder={t.hero.nicknamePlaceholder}
                      className="flex-1 h-12 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-400">
                  Each question plays in its own configured language (English or Tamil). App controls stay in English.
                </div>

                {joinError && (
                  <p role="alert" className="text-xs font-medium text-[#E11D48] dark:text-[#FB7185]">
                    {joinError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={joining}
                  className="w-full h-12 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{joining ? '…' : t.hero.joinButton}</span>
                </button>
              </form>
            </div>

            <p className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t.hero.quickJoinNote}
            </p>
          </div>
        </section>

        {/* Active Live Rooms */}
        {activeRooms.length > 0 && (
          <section className="mt-14">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Radio className="w-4 h-4 text-[#E11D48]" />
                <span>Active rooms</span>
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeRooms.map((room) => {
                const title = pickLocalizedText(room.quizTitle, 'en').text;
                return (
                  <div
                    key={room.code}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-slate-900 dark:text-white">
                          {room.code}
                        </span>
                        <span className="tabular-nums inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {room.playerCount}/{room.maxPlayers}
                        </span>
                      </div>
                      <h3 className="mt-2 font-semibold text-slate-900 dark:text-white line-clamp-2">
                        {title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {room.isRanked ? t.hero.rankedLabel : t.hero.casualLabel} · {room.phase}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setRoomCode(room.code);
                        document.getElementById('nickname')?.focus();
                      }}
                      className="w-full py-2 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      Use code {room.code}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Featured Quizzes from PostgreSQL */}
        <section className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                {t.hero.featuredQuizzes}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {t.hero.latencyNote}
              </p>
            </div>
          </div>

          {loadingQuizzes ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-44 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {quizzes.map((quiz) => {
                const titleInfo = pickLocalizedText(quiz.title, 'en');
                const descInfo = pickLocalizedText(quiz.description, 'en');
                return (
                  <article
                    key={quiz.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-6 flex flex-col justify-between gap-5"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{quiz.isRanked ? t.hero.rankedLabel : t.hero.casualLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {quiz.questionCount} {t.hero.questionsCount}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {quiz.sourceLanguages.map((l) => LANGUAGE_META[l].nativeLabel).join(', ')}
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-lg font-bold text-slate-900 dark:text-white">
                        {titleInfo.text}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {descInfo.text}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/play/local?quizId=${quiz.id}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Play solo</span>
                        </Link>
                        <button
                          type="button"
                          disabled={launchingQuizId === quiz.id}
                          onClick={() => void handleLaunchQuiz(quiz)}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>
                            {launchingQuizId === quiz.id ? '…' : t.hero.hostThisQuiz}
                          </span>
                        </button>
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        SSE · 100 max
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <AvatarPickerModal
        open={avatarPickerOpen}
        value={avatar}
        onClose={() => setAvatarPickerOpen(false)}
        onSave={async (next: AvatarConfig) => {
          setAvatar(next);
          if (user) {
            await saveProfileToServer({ avatarConfig: next });
          }
        }}
      />
    </div>
  );
}
