'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Circle,
  Diamond,
  Lock,
  Square,
  Triangle,
  Volume2,
  VolumeX,
  XCircle,
  Sun,
  Moon,
  Trophy,
  WifiOff,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { useRoomStream } from '@/hooks/useRoomStream';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { TimerRing } from '@/components/TimerRing';
import { PodiumDisplay, StandingsList } from '@/components/PodiumAndStandings';
import { apiFetch } from '@/src/lib/api-client';
import { LANGUAGE_META, pickLocalizedOptions, pickLocalizedText } from '@/src/lib/i18n';
import { playSound } from '@/src/lib/sound';
import type { LanguageCode } from '@/src/db/schema';
import type { RoomSnapshot } from '@/src/lib/room-engine';

const OPTION_STYLES = [
  {
    key: '1',
    letter: 'A',
    icon: Triangle,
    bg: 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white border-[#1D4ED8]',
  },
  {
    key: '2',
    letter: 'B',
    icon: Diamond,
    bg: 'bg-[#059669] hover:bg-[#047857] text-white border-[#047857]',
  },
  {
    key: '3',
    letter: 'C',
    icon: Circle,
    bg: 'bg-[#D97706] hover:bg-[#B45309] text-white border-[#B45309]',
  },
  {
    key: '4',
    letter: 'D',
    icon: Square,
    bg: 'bg-[#E11D48] hover:bg-[#BE123C] text-white border-[#BE123C]',
  },
];

export default function PlayRoomPage() {
  const params = useParams<{ code: string }>();
  const code = (params?.code ?? '').toUpperCase();
  const {
    lang,
    setLang,
    t,
    theme,
    toggleTheme,
    muted,
    toggleMute,
    nickname,
    setNickname,
    avatar,
    user,
  } = useApp();

  const { snapshot, connected, notFound, kicked, serverOffsetMs, reconnect, applySnapshot } =
    useRoomStream(code, 'player');

  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localSelectedOption, setLocalSelectedOption] = useState<number | null>(null);
  const [answerError, setAnswerError] = useState('');
  const lastPhaseRef = useRef<string>('');
  const lastQRef = useRef<number>(-1);

  const needsJoin = snapshot !== null && snapshot.me === null;

  // Reset local option when question changes & trigger sound cues
  useEffect(() => {
    if (!snapshot) return;
    if (snapshot.currentQuestionIndex !== lastQRef.current) {
      lastQRef.current = snapshot.currentQuestionIndex;
      setLocalSelectedOption(null);
      setAnswerError('');
    }
    if (snapshot.phase !== lastPhaseRef.current) {
      lastPhaseRef.current = snapshot.phase;
      if (snapshot.phase === 'countdown') playSound('tick', muted);
      else if (snapshot.phase === 'question') playSound('go', muted);
      else if (snapshot.phase === 'locked') playSound('lock', muted);
      else if (snapshot.phase === 'reveal') {
        const myAns = snapshot.me?.myAnswer;
        if (myAns?.isCorrect) playSound('correct', muted);
        else playSound('wrong', muted);
      } else if (snapshot.phase === 'podium') playSound('podium', muted);
    }
  }, [snapshot, muted]);

  const handleSubmitAnswer = useCallback(
    async (optionIndex: number) => {
      if (!snapshot || snapshot.phase !== 'question') return;
      if (localSelectedOption !== null || snapshot.me?.myAnswer) return;
      setLocalSelectedOption(optionIndex);
      setSubmitting(true);
      setAnswerError('');
      playSound('select', muted);

      try {
        const res = await apiFetch(`/api/rooms/${code}/answer`, {
          method: 'POST',
          body: JSON.stringify({ optionIndex }),
        });
        if (!res.ok) {
          const data = (await res.json()) as { code?: string };
          if (data.code === 'ALREADY_ANSWERED') setAnswerError(t.errors.alreadyAnswered);
          else if (data.code === 'LATE_ANSWER') setAnswerError(t.errors.lateAnswer);
          else setAnswerError(t.errors.generic);
        }
      } catch {
        setAnswerError(t.errors.generic);
      } finally {
        setSubmitting(false);
      }
    },
    [code, localSelectedOption, muted, snapshot, t.errors]
  );

  // Keyboard shortcuts 1–4 for lightning-fast answers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (snapshot?.phase !== 'question') return;
      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        const idx = Number.parseInt(e.key, 10) - 1;
        void handleSubmitAnswer(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSubmitAnswer, snapshot?.phase]);

  const handleJoinFromLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');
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
          language: lang,
          avatarConfig: avatar,
        }),
      });
      const data = (await res.json()) as {
        code?: string;
        error?: string;
        snapshot?: RoomSnapshot;
      };
      if (!res.ok) {
        if (data.code === 'ROOM_FULL') setJoinError(t.errors.roomFull);
        else if (data.code === 'NICKNAME_PROFANITY') setJoinError(t.errors.nicknameProfanity);
        else setJoinError(data.error || t.errors.generic);
        return;
      }
      if (data.snapshot) {
        applySnapshot(data.snapshot);
      }
      reconnect();
    } catch {
      setJoinError(t.errors.generic);
    } finally {
      setJoining(false);
    }
  };

  const handleLanguageChange = async (nextLang: LanguageCode) => {
    setLang(nextLang);
    if (snapshot?.me) {
      await apiFetch(`/api/rooms/${code}/profile`, {
        method: 'POST',
        body: JSON.stringify({ language: nextLang }),
      }).catch(() => {});
    }
  };

  if (notFound) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t.errors.roomNotFound}</h1>
        <Link
          href="/"
          className="mt-6 px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold"
        >
          {t.room.backHome}
        </Link>
      </div>
    );
  }

  if (kicked) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <XCircle className="w-10 h-10 text-[#E11D48] mb-3" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Removed from room {code}
        </h1>
        <Link
          href="/"
          className="mt-6 px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold"
        >
          {t.room.backHome}
        </Link>
      </div>
    );
  }

  const activeLang: LanguageCode = snapshot?.me?.language ?? lang;
  const q = snapshot?.currentQuestion ?? null;
  const localizedPrompt = q ? pickLocalizedText(q.prompt, activeLang) : null;
  const localizedOptions = q ? pickLocalizedOptions(q.options, activeLang) : null;
  const localizedExplanation = q?.explanation ? pickLocalizedText(q.explanation, activeLang) : null;
  const chosenIdx = snapshot?.me?.myAnswer?.optionIndex ?? localSelectedOption;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] dark:bg-[#0D1117]">
      {/* Compact Sticky Mobile Top Bar (<10% height) */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0D1117]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-4xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="font-mono text-sm font-bold tracking-wider text-slate-900 dark:text-white whitespace-nowrap"
            >
              {code}
            </Link>
            <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 whitespace-nowrap">
              {connected ? (
                <span>{t.room.connected}</span>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>{t.room.reconnecting}</span>
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {snapshot?.me && (
              <span className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white mr-1">
                {snapshot.me.score.toLocaleString()}
              </span>
            )}
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? t.room.unmuteSound : t.room.muteSound}
              className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? t.theme.dark : t.theme.light}
              className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-6 flex flex-col">
        {!snapshot ? (
          <div className="flex-1 flex items-center justify-center text-sm text-slate-500">…</div>
        ) : needsJoin ? (
          <div className="max-w-md w-full mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-6 sm:p-8 mt-6">
            <p className="text-xs font-mono font-bold text-[#2563EB] mb-2">{code}</p>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {pickLocalizedText(snapshot.quizTitle, activeLang).text}
            </h1>
            {snapshot.isRanked && !user && (
              <div className="mt-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start justify-between gap-3">
                <span>{t.room.rankedSignInNotice}</span>
                <Link
                  href="/host"
                  className="font-semibold underline shrink-0"
                >
                  {t.nav.signIn}
                </Link>
              </div>
            )}

            <form onSubmit={handleJoinFromLink} className="mt-6 space-y-4">
              <div className="flex items-center gap-3">
                <PlayerAvatar config={avatar} size={48} />
                <input
                  type="text"
                  maxLength={24}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder={t.hero.nicknamePlaceholder}
                  className="flex-1 h-12 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['en', 'ta', 'hi'] as LanguageCode[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    className={`h-10 rounded-lg text-xs font-semibold border cursor-pointer ${
                      lang === l
                        ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#1D4ED8] dark:text-[#93C5FD]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {LANGUAGE_META[l].nativeLabel}
                  </button>
                ))}
              </div>

              {joinError && <p className="text-xs font-medium text-[#E11D48]">{joinError}</p>}

              <button
                type="submit"
                disabled={joining}
                className="w-full h-12 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
              >
                {joining ? '…' : t.hero.joinButton}
              </button>
            </form>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {/* LOBBY */}
            {snapshot.phase === 'lobby' && (
              <motion.section
                key="lobby"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-6 sm:p-8 text-center">
                  <PlayerAvatar config={snapshot.me!.avatarConfig} size={84} className="mx-auto" />
                  <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
                    {snapshot.me!.nickname}
                  </h1>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {t.room.waitingForHost}
                  </p>

                  {snapshot.isRanked && (
                    <p className="mt-3 text-xs font-medium text-[#1D4ED8] dark:text-[#93C5FD]">
                      {user ? t.room.rankedActive : t.room.rankedSignInNotice}
                    </p>
                  )}

                  <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-3">
                      {t.room.changeLanguage}
                    </p>
                    <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                      {(['en', 'ta', 'hi'] as LanguageCode[]).map((l) => (
                        <button
                          key={l}
                          type="button"
                          onClick={() => void handleLanguageChange(l)}
                          className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                            activeLang === l
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {LANGUAGE_META[l].nativeLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3 tabular-nums">
                    {t.room.playersJoined}: {snapshot.playerCount}/{snapshot.maxPlayers}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {snapshot.players.map((p) => (
                      <div
                        key={p.playerId}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-3 flex items-center gap-2.5 min-w-0"
                      >
                        <PlayerAvatar config={p.avatarConfig} size={36} />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {p.nickname}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {LANGUAGE_META[p.language].short}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.section>
            )}

            {/* COUNTDOWN */}
            {snapshot.phase === 'countdown' && (
              <motion.section
                key="countdown"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col items-center justify-center py-20 text-center"
              >
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-4">
                  {t.room.questionOf} {snapshot.currentQuestionIndex + 1} / {snapshot.totalQuestions}
                </p>
                <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white mb-8">
                  {t.room.getReady}
                </h1>
                <TimerRing
                  endsAtMs={snapshot.phaseEndsAtMs}
                  durationSec={3}
                  serverOffsetMs={serverOffsetMs}
                  size={128}
                />
              </motion.section>
            )}

            {/* ACTIVE QUESTION / LOCKED / REVEAL */}
            {(snapshot.phase === 'question' ||
              snapshot.phase === 'locked' ||
              snapshot.phase === 'reveal') &&
              q &&
              localizedPrompt &&
              localizedOptions && (
                <motion.section
                  key={`q-${snapshot.currentQuestionIndex}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex-1 flex flex-col gap-5"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                        {t.room.questionOf} {snapshot.currentQuestionIndex + 1} /{' '}
                        {snapshot.totalQuestions} · {q.category}
                      </p>
                      {(localizedPrompt.isFallback || localizedOptions.isFallback) && (
                        <p className="mt-1 text-xs text-amber-700 dark:text-amber-300 inline-flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>
                            {t.room.fallbackShown} (
                            {LANGUAGE_META[localizedPrompt.sourceLang].nativeLabel})
                          </span>
                        </p>
                      )}
                    </div>

                    {snapshot.phase === 'question' ? (
                      <TimerRing
                        endsAtMs={snapshot.phaseEndsAtMs}
                        durationSec={q.timeLimitSec}
                        serverOffsetMs={serverOffsetMs}
                        size={72}
                      />
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <Lock className="w-4 h-4" />
                        <span>{t.room.timeUp}</span>
                      </span>
                    )}
                  </div>

                  {/* Question Prompt Card */}
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-5 sm:p-7">
                    <h1 className="text-xl sm:text-2xl font-bold leading-snug text-slate-900 dark:text-white">
                      {localizedPrompt.text}
                    </h1>
                  </div>

                  {/* Reveal Result Banner */}
                  {snapshot.phase === 'reveal' && (
                    <div
                      className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
                        snapshot.me?.myAnswer?.isCorrect
                          ? 'border-[#059669]/40 bg-[#059669]/10 text-[#065F46] dark:text-[#6EE7B7]'
                          : 'border-[#E11D48]/40 bg-[#E11D48]/10 text-[#9F1239] dark:text-[#FDA4AF]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {snapshot.me?.myAnswer?.isCorrect ? (
                          <CheckCircle2 className="w-7 h-7 shrink-0" />
                        ) : (
                          <XCircle className="w-7 h-7 shrink-0" />
                        )}
                        <div>
                          <div className="text-base font-bold">
                            {!snapshot.me?.myAnswer
                              ? t.room.noAnswer
                              : snapshot.me.myAnswer.isCorrect
                                ? t.room.youAreRight
                                : t.room.youAreWrong}
                          </div>
                          {snapshot.me?.myAnswer?.isCorrect && (
                            <div className="text-xs tabular-nums">
                              {t.room.basePoints} +{snapshot.me.myAnswer.basePoints} ·{' '}
                              {t.room.speedBonus} +{snapshot.me.myAnswer.speedBonus}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-2xl font-extrabold tabular-nums">
                          +{snapshot.me?.myAnswer?.points ?? 0}
                        </div>
                        <div className="text-xs tabular-nums">
                          {t.room.yourRank} #{snapshot.me?.rank ?? '-'}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Large Touch-Friendly Answer Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-1">
                    {localizedOptions.options.map((optionText, idx) => {
                      const style = OPTION_STYLES[idx]!;
                      const Icon = style.icon;
                      const isChosen = chosenIdx === idx;
                      const isCorrectOption = snapshot.phase === 'reveal' && q.correctIndex === idx;
                      const lockedState =
                        snapshot.phase !== 'question' || chosenIdx !== null || submitting;

                      let visualClass = style.bg;
                      if (snapshot.phase === 'reveal') {
                        if (isCorrectOption) {
                          visualClass = 'bg-[#059669] text-white border-[#047857] ring-4 ring-[#059669]/35';
                        } else if (isChosen && !isCorrectOption) {
                          visualClass = 'bg-[#E11D48] text-white border-[#BE123C] opacity-90';
                        } else {
                          visualClass =
                            'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-transparent opacity-60';
                        }
                      } else if (chosenIdx !== null && !isChosen) {
                        visualClass =
                          'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-transparent opacity-60';
                      } else if (isChosen && snapshot.phase === 'question') {
                        visualClass = `${style.bg} ring-4 ring-slate-900/30 dark:ring-white/40`;
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={lockedState}
                          onClick={() => void handleSubmitAnswer(idx)}
                          className={`min-h-[92px] sm:min-h-[108px] rounded-2xl border-2 px-5 py-4 text-left flex items-center gap-4 transition-transform active:scale-[0.98] disabled:cursor-default cursor-pointer ${visualClass}`}
                        >
                          <span className="h-10 w-10 rounded-xl bg-black/15 flex items-center justify-center shrink-0">
                            <Icon className="w-5 h-5" />
                          </span>
                          <span className="flex-1 text-base sm:text-lg font-bold leading-snug break-words">
                            {optionText}
                          </span>
                          <span className="font-mono text-xs font-bold opacity-80 shrink-0">
                            {isCorrectOption ? (
                              <CheckCircle2 className="w-5 h-5" />
                            ) : (
                              style.key
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {snapshot.phase === 'question' && chosenIdx !== null && (
                    <p className="text-center text-sm font-medium text-slate-700 dark:text-slate-300 mt-1">
                      {t.room.answerLocked}
                    </p>
                  )}

                  {answerError && (
                    <p role="alert" className="text-center text-xs font-semibold text-[#E11D48]">
                      {answerError}
                    </p>
                  )}

                  {snapshot.phase === 'question' && chosenIdx === null && (
                    <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                      {t.room.keyboardHint}
                    </p>
                  )}

                  {snapshot.phase === 'reveal' && localizedExplanation?.text && (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-4 text-sm text-slate-700 dark:text-slate-300">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {t.room.explanationLabel}:{' '}
                      </span>
                      {localizedExplanation.text}
                    </div>
                  )}
                </motion.section>
              )}

            {/* STANDINGS */}
            {snapshot.phase === 'standings' && (
              <motion.section
                key="standings"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                    {t.room.standings}
                  </h1>
                  <span className="font-mono text-sm font-bold text-[#2563EB]">
                    {t.room.yourRank} #{snapshot.me?.rank ?? '-'}
                  </span>
                </div>
                <StandingsList
                  players={snapshot.players}
                  mePlayerId={snapshot.me?.playerId}
                  pointsLabel={t.room.points}
                  youLabel={t.room.you}
                />
              </motion.section>
            )}

            {/* PODIUM / ENDED */}
            {(snapshot.phase === 'podium' || snapshot.phase === 'ended') && (
              <motion.section
                key="podium"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-8"
              >
                <PodiumDisplay
                  players={snapshot.players}
                  title={t.room.podiumTitle}
                  pointsLabel={t.room.points}
                />
                <StandingsList
                  players={snapshot.players}
                  mePlayerId={snapshot.me?.playerId}
                  pointsLabel={t.room.points}
                  youLabel={t.room.you}
                />
                <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                  <Link
                    href="/leaderboard"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#2563EB] text-white text-sm font-semibold"
                  >
                    <Trophy className="w-4 h-4" />
                    <span>{t.room.viewLeaderboard}</span>
                  </Link>
                  <Link
                    href="/"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-semibold"
                  >
                    {t.room.backHome}
                  </Link>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        )}
      </main>
    </div>
  );
}
