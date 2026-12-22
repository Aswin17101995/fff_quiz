'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Link2,
  Lock,
  Moon,
  Play,
  RotateCcw,
  Sun,
  Trophy,
  UserX,
  Users,
  Volume2,
  VolumeX,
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

const emptySubscribe = () => () => {};

function isLoopbackOrigin(rawOrigin: string): boolean {
  try {
    const { hostname } = new URL(rawOrigin);
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1' || hostname === '[::1]';
  } catch {
    return false;
  }
}

function isNonShareableDevOrigin(rawOrigin: string): boolean {
  try {
    const { hostname } = new URL(rawOrigin);
    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname === '[::1]' ||
      hostname.startsWith('ais-dev-')
    );
  } catch {
    return false;
  }
}

function normalizeCustomOrigin(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export default function BigScreenHostPage() {
  const params = useParams<{ code: string }>();
  const code = (params?.code ?? '').toUpperCase();
  const { lang, setLang, t, theme, toggleTheme, muted, toggleMute } = useApp();

  const { snapshot, notFound, serverOffsetMs, answeredCount } = useRoomStream(code, 'host');
  const [copied, setCopied] = useState(false);
  const [showLatencyInfo, setShowLatencyInfo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [controlError, setControlError] = useState('');
  const [lanUrls, setLanUrls] = useState<string[]>([]);
  const [selectedOrigin, setSelectedOrigin] = useState('');
  const [showLinkEditor, setShowLinkEditor] = useState(false);
  const [draftOrigin, setDraftOrigin] = useState('');
  const [linkError, setLinkError] = useState('');
  const origin = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => ''
  );
  const lastPhaseRef = useRef('');

  useEffect(() => {
    if (!origin || !isLoopbackOrigin(origin)) return;
    let cancelled = false;
    fetch('/api/network', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { lanUrls?: string[] };
        if (cancelled) return;
        const urls = Array.isArray(data.lanUrls) ? data.lanUrls : [];
        setLanUrls(urls);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [origin]);

  useEffect(() => {
    if (!snapshot) return;
    if (snapshot.phase !== lastPhaseRef.current) {
      lastPhaseRef.current = snapshot.phase;
      if (snapshot.phase === 'countdown') playSound('tick', muted);
      else if (snapshot.phase === 'question') playSound('go', muted);
      else if (snapshot.phase === 'locked') playSound('lock', muted);
      else if (snapshot.phase === 'podium') playSound('podium', muted);
    }
  }, [snapshot, muted]);

  const sendControl = async (
    action: 'start' | 'lock' | 'reveal' | 'standings' | 'next' | 'podium' | 'end' | 'kick',
    targetPlayerId?: string
  ) => {
    setBusy(true);
    setControlError('');
    try {
      const res = await apiFetch(`/api/rooms/${code}/control`, {
        method: 'POST',
        body: JSON.stringify({ action, targetPlayerId }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setControlError(data.error || t.errors.generic);
      }
    } catch {
      setControlError(t.errors.generic);
    } finally {
      setBusy(false);
    }
  };

  const detectedLanOrigin = origin && isLoopbackOrigin(origin) ? lanUrls[0] ?? '' : '';
  const effectiveOrigin = selectedOrigin || detectedLanOrigin || origin;
  const joinUrl = effectiveOrigin ? `${effectiveOrigin}/play/${code}` : `/play/${code}`;
  const showMobileUrlWarning = Boolean(effectiveOrigin) && isNonShareableDevOrigin(effectiveOrigin);

  const applyCustomOrigin = (e: React.FormEvent) => {
    e.preventDefault();
    setLinkError('');
    if (!draftOrigin.trim()) {
      setSelectedOrigin('');
      setShowLinkEditor(false);
      return;
    }
    const normalized = normalizeCustomOrigin(draftOrigin);
    if (!normalized) {
      setLinkError('Enter a valid URL such as http://192.168.1.10:3000');
      return;
    }
    setSelectedOrigin(normalized);
    setDraftOrigin(normalized);
    setShowLinkEditor(false);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  if (notFound) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{t.errors.roomNotFound}</h1>
        <Link href="/host" className="mt-6 px-6 py-3 rounded-xl bg-[#2563EB] text-white font-semibold">
          {t.nav.host}
        </Link>
      </div>
    );
  }

  const q = snapshot?.currentQuestion ?? null;
  const localizedPrompt = q ? pickLocalizedText(q.prompt, lang) : null;
  const localizedOptions = q ? pickLocalizedOptions(q.options, lang) : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] dark:bg-[#0D1117]">
      <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] px-6 flex items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Link href="/host" className="text-base font-bold text-slate-900 dark:text-white whitespace-nowrap">
            {t.brand}
          </Link>
          <span className="font-mono text-lg font-extrabold tracking-widest text-[#2563EB]">
            {code}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {(['en', 'ta', 'hi'] as LanguageCode[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                  lang === l
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {LANGUAGE_META[l].short}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowLatencyInfo((v) => !v)}
            className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
            aria-label="Latency info"
          >
            <Info className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleMute}
            className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
            aria-label={muted ? t.room.unmuteSound : t.room.muteSound}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
            aria-label={theme === 'light' ? t.theme.dark : t.theme.light}
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {showLatencyInfo && (
        <div className="bg-blue-50 dark:bg-blue-950/40 border-b border-blue-200 dark:border-blue-900 px-6 py-3 text-xs text-blue-900 dark:text-blue-200">
          {t.room.latencyExplanation}
        </div>
      )}

      <main className="flex-1 mx-auto w-full max-w-6xl px-6 py-8 flex flex-col">
        {!snapshot ? (
          <div className="flex-1 flex items-center justify-center text-slate-500">…</div>
        ) : snapshot.phase === 'lobby' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Big Join Card + QR */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-8 text-center">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t.room.roomCode}
              </p>
              <div className="mt-2 font-mono text-5xl sm:text-6xl font-extrabold tracking-[0.2em] text-slate-900 dark:text-white">
                {code}
              </div>

              <div className="mt-6 flex justify-center">
                {effectiveOrigin && (
                  <img
                    src={`/api/qr?text=${encodeURIComponent(joinUrl)}`}
                    alt={`QR code to join room ${code}`}
                    width={196}
                    height={196}
                    className="rounded-xl border border-slate-200 bg-white p-2"
                  />
                )}
              </div>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                {t.room.scanToJoin}
              </p>

              {effectiveOrigin && (
                <p className="mt-2 font-mono text-[11px] text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-900 rounded-lg px-3 py-2 break-all select-all">
                  {joinUrl}
                </p>
              )}

              {showMobileUrlWarning && (
                <div className="mt-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-left text-[11px] leading-relaxed text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    This link cannot be opened on a phone. Change it to your Wi-Fi IP (for example{' '}
                    <span className="font-mono">http://192.168.1.10:3000</span>) or a public URL.
                  </span>
                </div>
              )}

              <div className="mt-3 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLinkError('');
                    setDraftOrigin(effectiveOrigin);
                    setShowLinkEditor((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] dark:text-[#93C5FD] hover:underline cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Change QR link for mobile</span>
                </button>

                {showLinkEditor && (
                  <form
                    onSubmit={applyCustomOrigin}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 text-left space-y-2.5"
                  >
                    <label
                      htmlFor="qr-origin-input"
                      className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Mobile base URL (same Wi-Fi or public URL)
                    </label>
                    <input
                      id="qr-origin-input"
                      type="text"
                      value={draftOrigin}
                      onChange={(e) => setDraftOrigin(e.target.value)}
                      placeholder="http://192.168.1.10:3000"
                      className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161B22] px-3 font-mono text-xs text-slate-900 dark:text-white"
                    />
                    {lanUrls.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {lanUrls.map((url) => (
                          <button
                            key={url}
                            type="button"
                            onClick={() => {
                              setSelectedOrigin(url);
                              setDraftOrigin(url);
                              setLinkError('');
                              setShowLinkEditor(false);
                            }}
                            className="px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161B22] font-mono text-[11px] text-slate-700 dark:text-slate-200 hover:border-[#2563EB] cursor-pointer"
                          >
                            {url}
                          </button>
                        ))}
                      </div>
                    )}
                    {linkError && (
                      <p className="text-[11px] font-medium text-[#E11D48]">{linkError}</p>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="flex-1 h-8 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                      >
                        Apply
                      </button>
                      {selectedOrigin && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrigin('');
                            setDraftOrigin(detectedLanOrigin || origin);
                            setLinkError('');
                            setShowLinkEditor(false);
                          }}
                          className="h-8 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset</span>
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </div>

              <button
                type="button"
                onClick={() => void copyLink()}
                className="mt-5 w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-[#059669]" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? t.room.copied : t.room.shareLink}</span>
              </button>

              {controlError && (
                <p role="alert" className="mt-3 text-xs font-medium text-[#E11D48]">
                  {controlError}
                </p>
              )}

              <button
                type="button"
                disabled={busy || snapshot.playerCount === 0}
                onClick={() => void sendControl('start')}
                className="mt-4 w-full h-14 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>{t.room.startGame}</span>
              </button>
            </div>

            {/* Live Lobby Players + Warnings */}
            <div className="lg:col-span-7 space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                  {pickLocalizedText(snapshot.quizTitle, lang).text}
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
                  {snapshot.totalQuestions} {t.hero.questionsCount} ·{' '}
                  {snapshot.isRanked ? t.hero.rankedLabel : t.hero.casualLabel} ·{' '}
                  {snapshot.sourceLanguages.map((l) => LANGUAGE_META[l].nativeLabel).join(', ')}
                </p>
              </div>

              {snapshot.isRanked && (
                <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/30 p-4 text-xs text-blue-900 dark:text-blue-200">
                  {t.room.rankedActive} · {t.room.rankedHostExcluded}
                </div>
              )}

              {snapshot.missingTranslations.length > 0 && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200">
                  <div className="font-semibold inline-flex items-center gap-1.5 mb-1">
                    <AlertTriangle className="w-4 h-4" />
                    <span>{t.room.missingTranslationWarning}</span>
                  </div>
                  <p>
                    {snapshot.missingTranslations
                      .map((w) => `Q${w.questionNumber} (${w.missingLanguages.join(', ')})`)
                      .join(' · ')}
                  </p>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    <span>{t.room.playersJoined}</span>
                  </h2>
                  <span className="font-mono text-sm font-bold tabular-nums text-slate-700 dark:text-slate-300">
                    {snapshot.playerCount}/{snapshot.maxPlayers}
                  </span>
                </div>

                {snapshot.players.length === 0 ? (
                  <p className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    {t.room.noPlayersYet}
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {snapshot.players.map((p) => (
                      <div
                        key={p.playerId}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PlayerAvatar config={p.avatarConfig} size={36} />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {p.nickname}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {LANGUAGE_META[p.language].short}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void sendControl('kick', p.playerId)}
                          title={t.room.removePlayer}
                          className="text-slate-400 hover:text-[#E11D48] p-1 cursor-pointer"
                        >
                          <UserX className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : snapshot.phase === 'countdown' ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
            <p className="text-lg font-semibold text-slate-500 mb-3">
              {t.room.questionOf} {snapshot.currentQuestionIndex + 1} / {snapshot.totalQuestions}
            </p>
            <h1 className="text-6xl font-extrabold text-slate-900 dark:text-white mb-10">
              {t.room.getReady}
            </h1>
            <TimerRing
              endsAtMs={snapshot.phaseEndsAtMs}
              durationSec={3}
              serverOffsetMs={serverOffsetMs}
              size={164}
            />
          </div>
        ) : (snapshot.phase === 'question' || snapshot.phase === 'locked' || snapshot.phase === 'reveal') &&
          q &&
          localizedPrompt &&
          localizedOptions ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-6">
              <div>
                <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  {t.room.questionOf} {snapshot.currentQuestionIndex + 1} / {snapshot.totalQuestions} ·{' '}
                  {q.category}
                </p>
                <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[#2563EB]">
                  {answeredCount} / {snapshot.playerCount} {t.room.answersIn}
                </p>
              </div>
              {snapshot.phase === 'question' ? (
                <TimerRing
                  endsAtMs={snapshot.phaseEndsAtMs}
                  durationSec={q.timeLimitSec}
                  serverOffsetMs={serverOffsetMs}
                  size={104}
                />
              ) : (
                <span className="inline-flex items-center gap-2 text-base font-bold text-slate-700 dark:text-slate-200">
                  <Lock className="w-5 h-5" />
                  {t.room.timeUp}
                </span>
              )}
            </div>

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-8 sm:p-10">
              <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight text-slate-900 dark:text-white">
                {localizedPrompt.text}
              </h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {localizedOptions.options.map((text, idx) => {
                const count = q.optionCounts?.[idx] ?? 0;
                const total = Math.max(1, answeredCount);
                const pct = snapshot.phase === 'reveal' ? Math.round((count / total) * 100) : 0;
                const isCorrect = snapshot.phase === 'reveal' && q.correctIndex === idx;
                const letter = ['A', 'B', 'C', 'D'][idx];

                return (
                  <div
                    key={idx}
                    className={`relative overflow-hidden rounded-2xl border-2 p-6 ${
                      isCorrect
                        ? 'border-[#059669] bg-[#059669]/10'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22]'
                    }`}
                  >
                    {snapshot.phase === 'reveal' && (
                      <div
                        className={`absolute inset-y-0 left-0 opacity-15 ${
                          isCorrect ? 'bg-[#059669]' : 'bg-slate-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    )}
                    <div className="relative flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-lg font-extrabold text-slate-500">
                          {letter}
                        </span>
                        <span className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                          {text}
                        </span>
                      </div>
                      {snapshot.phase === 'reveal' && (
                        <span className="font-mono text-base font-bold tabular-nums inline-flex items-center gap-1.5 text-slate-900 dark:text-white shrink-0">
                          {isCorrect && <CheckCircle2 className="w-5 h-5 text-[#059669]" />}
                          {count}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              {snapshot.phase === 'question' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void sendControl('lock')}
                  className="px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-900 dark:text-white cursor-pointer"
                >
                  {t.room.lockAnswers}
                </button>
              )}
              {snapshot.phase === 'reveal' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void sendControl(
                      snapshot.currentQuestionIndex + 1 < snapshot.totalQuestions
                        ? 'standings'
                        : 'podium'
                    )
                  }
                  className="px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>
                    {snapshot.currentQuestionIndex + 1 < snapshot.totalQuestions
                      ? t.room.showStandings
                      : t.room.showPodium}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ) : snapshot.phase === 'standings' ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
                {t.room.standings}
              </h1>
              <button
                type="button"
                disabled={busy}
                onClick={() => void sendControl('next')}
                className="px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{t.room.nextQuestion}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <StandingsList
              players={snapshot.players}
              pointsLabel={t.room.points}
              youLabel={t.room.you}
              maxRows={20}
            />
          </div>
        ) : (
          <div className="space-y-8">
            <PodiumDisplay
              players={snapshot.players}
              title={t.room.podiumTitle}
              pointsLabel={t.room.points}
            />
            <StandingsList
              players={snapshot.players}
              pointsLabel={t.room.points}
              youLabel={t.room.you}
              maxRows={25}
            />
            <div className="flex items-center justify-center gap-4 pt-4">
              <Link
                href="/leaderboard"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] text-white text-sm font-semibold"
              >
                <Trophy className="w-4 h-4" />
                <span>{t.room.viewLeaderboard}</span>
              </Link>
              <Link
                href="/host"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-semibold"
              >
                {t.room.playAgain}
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
