'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  Diamond,
  Moon,
  Pencil,
  Play,
  RotateCcw,
  Square,
  Sun,
  Triangle,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { AvatarPickerModal } from '@/components/AvatarPickerModal';
import { TimerRing } from '@/components/TimerRing';
import { LANGUAGE_META, pickLocalizedOptions, pickLocalizedText } from '@/src/lib/i18n';
import { calculateScore, formatResponseTime } from '@/src/lib/scoring';
import { playSound } from '@/src/lib/sound';
import type { AvatarConfig, LanguageCode, LocalizedOptions, LocalizedText } from '@/src/db/schema';

interface LocalQuestion {
  id: number;
  questionNumber: number;
  category: string;
  language: LanguageCode;
  timeLimitSec: number;
  correctIndex: number;
  prompt: LocalizedText;
  options: LocalizedOptions;
  explanation: LocalizedText;
}

interface LocalQuizMeta {
  id: number;
  title: LocalizedText;
  description: LocalizedText;
  sourceLanguages: LanguageCode[];
}

interface LocalQuizSummary {
  id: number;
  title: LocalizedText;
  description: LocalizedText;
  sourceLanguages: LanguageCode[];
  questionCount: number;
}

interface AnswerLog {
  questionNumber: number;
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  basePoints: number;
  speedBonus: number;
  points: number;
  elapsedMs: number | null;
}

const OPTION_STYLES = [
  { key: '1', icon: Triangle, bg: 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white border-[#1D4ED8]' },
  { key: '2', icon: Diamond, bg: 'bg-[#059669] hover:bg-[#047857] text-white border-[#047857]' },
  { key: '3', icon: Circle, bg: 'bg-[#D97706] hover:bg-[#B45309] text-white border-[#B45309]' },
  { key: '4', icon: Square, bg: 'bg-[#E11D48] hover:bg-[#BE123C] text-white border-[#BE123C]' },
];

type Phase = 'select' | 'countdown' | 'question' | 'reveal' | 'summary';

function LocalPlayInner() {
  const searchParams = useSearchParams();
  const initialQuizId = searchParams.get('quizId');

  const { t, theme, toggleTheme, muted, toggleMute, avatar, setAvatar, saveProfileToServer, user, nickname } = useApp();
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);

  const [quizzes, setQuizzes] = useState<LocalQuizSummary[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [phase, setPhase] = useState<Phase>('select');
  const [activeQuiz, setActiveQuiz] = useState<LocalQuizMeta | null>(null);
  const [questions, setQuestions] = useState<LocalQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [phaseEndsAtMs, setPhaseEndsAtMs] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [totalScore, setTotalScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [lastResult, setLastResult] = useState<AnswerLog | null>(null);
  const [history, setHistory] = useState<AnswerLog[]>([]);
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  const questionStartRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const autoStartedRef = useRef(false);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimer();
  }, []);

  const beginQuestion = useCallback(
    (index: number, list: LocalQuestion[]) => {
      clearTimer();
      const q = list[index];
      if (!q) {
        setPhase('summary');
        setPhaseEndsAtMs(null);
        playSound('podium', muted);
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (!reduced) {
          confetti({
            particleCount: 85,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#2563EB', '#059669', '#F59E0B', '#E11D48'],
          });
        }
        return;
      }

      setQIdx(index);
      setSelectedIdx(null);
      setLastResult(null);
      setPhase('countdown');
      const countdownEnd = Date.now() + 2400;
      setPhaseEndsAtMs(countdownEnd);
      playSound('tick', muted);

      timerRef.current = window.setTimeout(() => {
        const start = Date.now();
        questionStartRef.current = start;
        setPhase('question');
        setPhaseEndsAtMs(start + q.timeLimitSec * 1000);
        playSound('go', muted);

        timerRef.current = window.setTimeout(() => {
          const timeoutEntry: AnswerLog = {
            questionNumber: q.questionNumber,
            selectedIndex: null,
            correctIndex: q.correctIndex,
            isCorrect: false,
            basePoints: 0,
            speedBonus: 0,
            points: 0,
            elapsedMs: null,
          };
          setLastResult(timeoutEntry);
          setHistory((prev) => [...prev, timeoutEntry]);
          setStreak(0);
          setPhase('reveal');
          setPhaseEndsAtMs(null);
          playSound('wrong', muted);
        }, q.timeLimitSec * 1000);
      }, 2400);
    },
    [muted]
  );

  const startQuiz = useCallback(
    async (quizId: number) => {
      clearTimer();
      setLoadingQuiz(true);
      try {
        const res = await fetch(`/api/quizzes/${quizId}`);
        if (!res.ok) return;
        const data = (await res.json()) as {
          quiz: LocalQuizMeta;
          questions: LocalQuestion[];
        };
        setActiveQuiz(data.quiz);
        setQuestions(data.questions);
        setTotalScore(0);
        setCorrectCount(0);
        setStreak(0);
        setBestStreak(0);
        setHistory([]);
        beginQuestion(0, data.questions);
      } finally {
        setLoadingQuiz(false);
      }
    },
    [beginQuestion]
  );

  useEffect(() => {
    let active = true;
    fetch('/api/quizzes')
      .then(async (res) => {
        if (!res.ok || !active) return;
        const data = (await res.json()) as { quizzes: LocalQuizSummary[] };
        if (active) setQuizzes(data.quizzes ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!initialQuizId || autoStartedRef.current) return;
    const parsed = Number.parseInt(initialQuizId, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      autoStartedRef.current = true;
      queueMicrotask(() => {
        void startQuiz(parsed);
      });
    }
  }, [initialQuizId, startQuiz]);

  const handleSelectOption = useCallback(
    (optionIndex: number) => {
      if (phase !== 'question' || selectedIdx !== null) return;
      const q = questions[qIdx];
      if (!q) return;

      clearTimer();
      const elapsedMs = Math.max(0, Date.now() - questionStartRef.current);
      const isCorrect = optionIndex === q.correctIndex;
      const scored = calculateScore(isCorrect, elapsedMs, q.timeLimitSec);

      const entry: AnswerLog = {
        questionNumber: q.questionNumber,
        selectedIndex: optionIndex,
        correctIndex: q.correctIndex,
        isCorrect: scored.isCorrect,
        basePoints: scored.basePoints,
        speedBonus: scored.speedBonus,
        points: scored.points,
        elapsedMs: scored.elapsedMs,
      };

      setSelectedIdx(optionIndex);
      setLastResult(entry);
      setHistory((prev) => [...prev, entry]);
      setTotalScore((prev) => prev + scored.points);
      if (isCorrect) {
        setCorrectCount((prev) => prev + 1);
        setStreak((prev) => {
          const next = prev + 1;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
        playSound('correct', muted);
      } else {
        setStreak(0);
        playSound('wrong', muted);
      }

      setPhase('reveal');
      setPhaseEndsAtMs(null);
    },
    [muted, phase, qIdx, questions, selectedIdx]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (phase === 'question' && (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4')) {
        void handleSelectOption(Number.parseInt(e.key, 10) - 1);
      } else if (phase === 'reveal' && e.key === 'Enter') {
        beginQuestion(qIdx + 1, questions);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [beginQuestion, handleSelectOption, phase, qIdx, questions]);

  const currentQuestion = questions[qIdx] ?? null;
  const currentQuestionLang: LanguageCode = currentQuestion?.language ?? 'en';
  const localizedPrompt = currentQuestion ? pickLocalizedText(currentQuestion.prompt, currentQuestionLang) : null;
  const localizedOptions = currentQuestion ? pickLocalizedOptions(currentQuestion.options, currentQuestionLang) : null;
  const localizedExplanation = currentQuestion?.explanation
    ? pickLocalizedText(currentQuestion.explanation, currentQuestionLang)
    : null;
  const answeredLogs = history.filter((h) => h.elapsedMs !== null);
  const avgMs =
    answeredLogs.length > 0
      ? Math.round(answeredLogs.reduce((sum, h) => sum + (h.elapsedMs ?? 0), 0) / answeredLogs.length)
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] dark:bg-[#0D1117]">
      <header className="sticky top-0 z-30 h-14 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0D1117]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-4xl items-center justify-between gap-3 px-4">
          <Link
            href="/"
            className="text-sm font-bold text-slate-900 dark:text-white whitespace-nowrap"
          >
            {t.brand}
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-sm font-bold tabular-nums text-[#2563EB] mr-1">
              {totalScore.toLocaleString()}
            </span>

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

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-8 flex flex-col">
        <AnimatePresence mode="wait">
          {phase === 'select' && (
            <motion.section
              key="select"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
                    Local Practice Mode
                  </h1>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    Play immediately with the same 500 + 500 speed bonus timer—no sign-in or room code needed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAvatarPickerOpen(true)}
                  aria-label="Change avatar"
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#161B22] px-3 py-2 hover:border-[#2563EB] transition-colors cursor-pointer"
                >
                  <PlayerAvatar config={avatar} size={40} />
                  <div className="text-left">
                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-tight">
                      {nickname || 'Player'}
                    </div>
                    <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2563EB] dark:text-[#93C5FD]">
                      <Pencil className="w-2.5 h-2.5" />
                      <span>Change avatar</span>
                    </div>
                  </div>
                </button>
              </div>

              {loadingList ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {[1, 2].map((n) => (
                    <div key={n} className="h-44 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {quizzes.map((quiz) => (
                    <article
                      key={quiz.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-6 flex flex-col justify-between gap-5"
                    >
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {quiz.questionCount} {t.hero.questionsCount} ·{' '}
                          {quiz.sourceLanguages.map((l) => LANGUAGE_META[l].nativeLabel).join(', ')}
                        </p>
                        <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                          {pickLocalizedText(quiz.title, 'en').text}
                        </h2>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {pickLocalizedText(quiz.description, 'en').text}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={loadingQuiz}
                        onClick={() => void startQuiz(quiz.id)}
                        className="w-full h-11 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>Play now</span>
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </motion.section>
          )}

          {phase === 'countdown' && currentQuestion && (
            <motion.section
              key="countdown"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center py-20 text-center"
            >
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-3">
                {t.room.questionOf} {qIdx + 1} / {questions.length} · {currentQuestion.category}
              </p>
              <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white mb-8">
                {t.room.getReady}
              </h1>
              <TimerRing endsAtMs={phaseEndsAtMs} durationSec={3} serverOffsetMs={0} size={128} />
            </motion.section>
          )}

          {(phase === 'question' || phase === 'reveal') &&
            currentQuestion &&
            localizedPrompt &&
            localizedOptions && (
              <motion.section
                key={`local-q-${qIdx}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex-1 flex flex-col gap-5"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {t.room.questionOf} {qIdx + 1} / {questions.length} · {currentQuestion.category}
                      {streak > 1 ? ` · ${streak} ${t.room.streak}` : ''}
                    </p>
                    <span className="px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      {LANGUAGE_META[currentQuestionLang].nativeLabel}
                    </span>
                  </div>
                  {phase === 'question' && (
                    <TimerRing
                      endsAtMs={phaseEndsAtMs}
                      durationSec={currentQuestion.timeLimitSec}
                      serverOffsetMs={0}
                      size={72}
                    />
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-5 sm:p-7">
                  <h1 className="text-xl sm:text-2xl font-bold leading-snug text-slate-900 dark:text-white">
                    {localizedPrompt.text}
                  </h1>
                </div>

                {phase === 'reveal' && lastResult && (
                  <div
                    className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
                      lastResult.isCorrect
                        ? 'border-[#059669]/40 bg-[#059669]/10 text-[#065F46] dark:text-[#6EE7B7]'
                        : 'border-[#E11D48]/40 bg-[#E11D48]/10 text-[#9F1239] dark:text-[#FDA4AF]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {lastResult.isCorrect ? (
                        <CheckCircle2 className="w-7 h-7 shrink-0" />
                      ) : (
                        <XCircle className="w-7 h-7 shrink-0" />
                      )}
                      <div>
                        <div className="text-base font-bold">
                          {lastResult.selectedIndex === null
                            ? t.room.noAnswer
                            : lastResult.isCorrect
                              ? t.room.youAreRight
                              : t.room.youAreWrong}
                        </div>
                        <div className="text-xs tabular-nums">
                          {lastResult.isCorrect
                            ? `${t.room.basePoints} +${lastResult.basePoints} · ${t.room.speedBonus} +${lastResult.speedBonus} · ${formatResponseTime(lastResult.elapsedMs)}`
                            : formatResponseTime(lastResult.elapsedMs)}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono text-2xl font-extrabold tabular-nums">
                      +{lastResult.points}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-1">
                  {localizedOptions.options.map((text, idx) => {
                    const style = OPTION_STYLES[idx]!;
                    const Icon = style.icon;
                    const isChosen = selectedIdx === idx;
                    const isCorrect = phase === 'reveal' && currentQuestion.correctIndex === idx;

                    let visualClass = style.bg;
                    if (phase === 'reveal') {
                      if (isCorrect) {
                        visualClass = 'bg-[#059669] text-white border-[#047857] ring-4 ring-[#059669]/35';
                      } else if (isChosen) {
                        visualClass = 'bg-[#E11D48] text-white border-[#BE123C] opacity-90';
                      } else {
                        visualClass =
                          'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-transparent opacity-60';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={phase !== 'question'}
                        onClick={() => handleSelectOption(idx)}
                        className={`min-h-[92px] sm:min-h-[108px] rounded-2xl border-2 px-5 py-4 text-left flex items-center gap-4 transition-transform active:scale-[0.98] disabled:cursor-default cursor-pointer ${visualClass}`}
                      >
                        <span className="h-10 w-10 rounded-xl bg-black/15 flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </span>
                        <span className="flex-1 text-base sm:text-lg font-bold leading-snug break-words">
                          {text}
                        </span>
                        <span className="font-mono text-xs font-bold opacity-80 shrink-0">
                          {isCorrect ? <CheckCircle2 className="w-5 h-5" /> : style.key}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {phase === 'question' && (
                  <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                    {t.room.keyboardHint}
                  </p>
                )}

                {phase === 'reveal' && (
                  <div className="space-y-4">
                    {localizedExplanation?.text && (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-4 text-sm text-slate-700 dark:text-slate-300">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {t.room.explanationLabel}:{' '}
                        </span>
                        {localizedExplanation.text}
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => beginQuestion(qIdx + 1, questions)}
                        className="px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                      >
                        <span>
                          {qIdx + 1 < questions.length ? t.room.nextQuestion : t.room.showPodium}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </motion.section>
            )}

          {phase === 'summary' && activeQuiz && (
            <motion.section
              key="summary"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-xl mx-auto w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-8 text-center space-y-6"
            >
              <Award className="w-10 h-10 text-[#D97706] mx-auto" />
              <PlayerAvatar config={avatar} size={88} className="mx-auto" />
              <div>
                <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  {totalScore.toLocaleString()} {t.room.points}
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {pickLocalizedText(activeQuiz.title, 'en').text}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {correctCount}/{questions.length}
                  </div>
                  <p className="text-xs text-slate-500">{t.leaderboard.accuracy}</p>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatResponseTime(avgMs)}
                  </div>
                  <p className="text-xs text-slate-500">{t.leaderboard.avgSpeed}</p>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {bestStreak}
                  </div>
                  <p className="text-xs text-slate-500">{t.room.streak}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => void startQuiz(activeQuiz.id)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play again</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('select')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-semibold cursor-pointer"
                >
                  <span>Choose quiz</span>
                </button>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-slate-600 dark:text-slate-300 text-sm font-semibold"
                >
                  {t.room.backHome}
                </Link>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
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

export default function LocalPlayPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-slate-500">…</div>}>
      <LocalPlayInner />
    </Suspense>
  );
}
