'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileUp,
  Lock,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from './AppProvider';
import { apiFetch } from '@/src/lib/api-client';
import { LANGUAGE_META, pickLocalizedText } from '@/src/lib/i18n';
import {
  mergeMultilingualQuestions,
  parseQuestionText,
  type ImportSummaryStats,
  type MergedQuestionDraft,
} from '@/src/lib/pdf-parser';
import type { LanguageCode, LocalizedText } from '@/src/db/schema';

interface HostQuizRow {
  id: number;
  title: LocalizedText;
  description: LocalizedText;
  sourceLanguages: LanguageCode[];
  isRanked: boolean;
  isApproved: boolean;
  isSeeded: boolean;
  hostUserId: number | null;
  questionCount: number;
}

interface ExtractionNote {
  lang: LanguageCode;
  method: 'text' | 'ocr';
  reason?: string;
  count: number;
  rawTextPreview?: string;
  totalPages?: number;
}

export function HostStudio() {
  const router = useRouter();
  const {
    user,
    authLoading,
    needsInitialSetup,
    signInWithEmail,
    registerWithEmail,
    signOut,
    authError,
    clearAuthError,
    t,
  } = useApp();
  const hasHostAccess = Boolean(user);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submittingAuth, setSubmittingAuth] = useState(false);
  const [formError, setFormError] = useState('');
  const [tab, setTab] = useState<'library' | 'upload'>('library');

  // Library state
  const [quizzes, setQuizzes] = useState<HostQuizRow[]>([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(false);
  const [launchingId, setLaunchingId] = useState<number | null>(null);
  const [launchError, setLaunchError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [libraryMessage, setLibraryMessage] = useState('');

  // Upload & Parse state
  const [files, setFiles] = useState<Partial<Record<LanguageCode, File>>>({});
  const [previewUrls, setPreviewUrls] = useState<Partial<Record<LanguageCode, string>>>({});
  const [previewLang, setPreviewLang] = useState<LanguageCode>('en');
  const [previewTab, setPreviewTab] = useState<'pdf' | 'text'>('pdf');
  const [manualText, setManualText] = useState('');
  const [manualTextLang, setManualTextLang] = useState<LanguageCode>('en');
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState('');
  const [draftQuestions, setDraftQuestions] = useState<MergedQuestionDraft[]>([]);
  const [globalWarnings, setGlobalWarnings] = useState<string[]>([]);
  const [extractionNotes, setExtractionNotes] = useState<ExtractionNote[]>([]);
  const [summary, setSummary] = useState<ImportSummaryStats | null>(null);
  const [sourceLanguages, setSourceLanguages] = useState<LanguageCode[]>(['en']);
  const [chartTab, setChartTab] = useState<'category' | 'time' | 'language'>('category');

  // Save quiz metadata
  const [titleEn, setTitleEn] = useState('');
  const [titleTa, setTitleTa] = useState('');
  const [isRanked, setIsRanked] = useState(true);
  const [approvedChecked, setApprovedChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const loadQuizzes = useCallback(async () => {
    if (!hasHostAccess) return;
    try {
      const res = await apiFetch('/api/quizzes?scope=host');
      if (res.ok) {
        const data = (await res.json()) as { quizzes: HostQuizRow[] };
        setQuizzes(data.quizzes ?? []);
      }
    } catch {
      // non-fatal
    }
  }, [hasHostAccess]);

  useEffect(() => {
    if (!hasHostAccess) return;
    let active = true;
    apiFetch('/api/quizzes?scope=host')
      .then(async (res) => {
        if (!res.ok || !active) return;
        const data = (await res.json()) as { quizzes: HostQuizRow[] };
        if (active) setQuizzes(data.quizzes ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingQuizzes(false);
      });
    return () => {
      active = false;
    };
  }, [hasHostAccess]);

  useEffect(() => {
    return () => {
      Object.values(previewUrls).forEach((u) => {
        if (u) URL.revokeObjectURL(u);
      });
    };
  }, [previewUrls]);

  const handleFileSelect = (targetLang: LanguageCode, file: File | null) => {
    setParseError('');
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setParseError(t.errors.pdfTooLarge);
      return;
    }
    setFiles((prev) => ({ ...prev, [targetLang]: file }));
    const oldUrl = previewUrls[targetLang];
    if (oldUrl) URL.revokeObjectURL(oldUrl);
    const nextUrl = URL.createObjectURL(file);
    setPreviewUrls((prev) => ({ ...prev, [targetLang]: nextUrl }));
    setPreviewLang(targetLang);
  };

  const handleParse = async () => {
    setParseError('');
    setSaveMessage('');
    const present = (['en', 'ta'] as LanguageCode[]).filter((l) => files[l]);
    if (present.length === 0) {
      setParseError(t.errors.invalidPdf);
      return;
    }
    const fd = new FormData();
    for (const l of present) {
      fd.append(l, files[l]!);
    }

    setParsing(true);
    try {
      const res = await apiFetch('/api/quizzes/import-pdf', {
        method: 'POST',
        body: fd,
      });
      const data = (await res.json()) as {
        error?: string;
        questions?: MergedQuestionDraft[];
        globalWarnings?: string[];
        extractionNotes?: ExtractionNote[];
        summary?: ImportSummaryStats;
        sourceLanguages?: LanguageCode[];
      };
      if (!res.ok) {
        setParseError(data.error || t.errors.generic);
        return;
      }
      const notes = data.extractionNotes ?? [];
      const parsedQs = data.questions ?? [];
      setDraftQuestions(parsedQs);
      setGlobalWarnings(data.globalWarnings ?? []);
      setExtractionNotes(notes);
      setSummary(data.summary ?? null);
      setSourceLanguages(data.sourceLanguages ?? present);
      setApprovedChecked(false);

      const firstWithText = notes.find((n) => n.rawTextPreview?.trim());
      if (firstWithText?.rawTextPreview) {
        setManualText(firstWithText.rawTextPreview);
        setManualTextLang(firstWithText.lang);
      }
      if (parsedQs.length === 0) {
        setPreviewTab('text');
        setParseError(
          firstWithText?.rawTextPreview
            ? 'PDF text was read, but no questions matched the parser pattern. Review or adjust the extracted text below and click "Parse text".'
            : 'Could not read text from this PDF. If it is scanned/image-based, set GEMINI_API_KEY in .env for OCR fallback or paste the questions below.'
        );
      }
    } catch {
      setParseError(t.errors.generic);
    } finally {
      setParsing(false);
    }
  };

  const updateQuestionField = (
    idx: number,
    updater: (q: MergedQuestionDraft) => MergedQuestionDraft
  ) => {
    setDraftQuestions((prev) => prev.map((q, i) => (i === idx ? updater(q) : q)));
  };

  const handleParseManualText = () => {
    setParseError('');
    setSaveMessage('');
    const trimmed = manualText.trim();
    if (!trimmed) {
      setParseError('Paste question text before parsing.');
      return;
    }
    const parsed = parseQuestionText(trimmed, manualTextLang, false);
    if (parsed.length === 0) {
      setParseError(
        'No questions detected. Use "Q1. Question?" or "1. Question?", options "A) ... B) ... C) ... D) ...", and "Answer: B".'
      );
      return;
    }
    const merged = mergeMultilingualQuestions({ [manualTextLang]: parsed }, []);
    setDraftQuestions(merged.questions);
    setGlobalWarnings(merged.globalWarnings);
    setSummary(merged.summary);
    setSourceLanguages([manualTextLang]);
    setApprovedChecked(false);
  };

  const handleAddQuestion = () => {
    const nextNum =
      draftQuestions.length > 0
        ? Math.max(...draftQuestions.map((q) => q.questionNumber)) + 1
        : 1;
    setDraftQuestions((prev) => [
      ...prev,
      {
        questionNumber: nextNum,
        category: 'General',
        language: 'en',
        timeLimitSec: 60,
        correctIndex: 0,
        prompt: { en: '', ta: '', hi: '' },
        options: {
          en: ['', '', '', ''],
          ta: ['', '', '', ''],
          hi: ['', '', '', ''],
        },
        explanation: {},
        ocrFlagged: false,
        needsReview: false,
        flags: [],
      },
    ]);
  };

  const handleSaveQuiz = async () => {
    setParseError('');
    setSaveMessage('');
    if (!titleEn.trim() && !titleTa.trim()) {
      setParseError('Enter a quiz title in at least one language.');
      return;
    }
    if (draftQuestions.length === 0) {
      setParseError('Add at least one question before saving.');
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch('/api/quizzes', {
        method: 'POST',
        body: JSON.stringify({
          title: {
            ...(titleEn.trim() ? { en: titleEn.trim() } : {}),
            ...(titleTa.trim() ? { ta: titleTa.trim() } : {}),
          },
          description: {
            en: `${draftQuestions.length} question multilingual quiz`,
          },
          sourceLanguages: Array.from(
            new Set(draftQuestions.map((q) => q.language ?? 'en'))
          ) as LanguageCode[],
          isRanked,
          isApproved: approvedChecked,
          questions: draftQuestions.map((q) => ({
            ...q,
            language: q.language ?? 'en',
          })),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setParseError(data.error || t.errors.generic);
        return;
      }
      setSaveMessage(t.host.savedSuccess);
      await loadQuizzes();
      setTab('library');
    } catch {
      setParseError(t.errors.generic);
    } finally {
      setSaving(false);
    }
  };

  const launchRoom = async (quizId: number, ranked: boolean) => {
    setLaunchingId(quizId);
    setLaunchError('');
    try {
      const res = await apiFetch('/api/rooms', {
        method: 'POST',
        body: JSON.stringify({ quizId, isRanked: ranked }),
      });
      if (res.ok) {
        const data = (await res.json()) as { code: string };
        router.push(`/host/${data.code}`);
      } else {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setLaunchError(data.error || t.errors.generic);
      }
    } catch {
      setLaunchError(t.errors.generic);
    } finally {
      setLaunchingId(null);
    }
  };

  const handleDeleteQuiz = async (quizId: number) => {
    setDeletingId(quizId);
    setLaunchError('');
    setLibraryMessage('');
    try {
      const res = await apiFetch(`/api/quizzes/${quizId}`, {
        method: 'DELETE',
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setLaunchError(data.error || 'Unable to delete quiz.');
        return;
      }
      setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
      setConfirmDeleteId(null);
      setLibraryMessage('Quiz deleted.');
    } catch {
      setLaunchError('Unable to delete quiz.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    clearAuthError();
    if (!email.trim() || !password) {
      setFormError('Enter both email and password.');
      return;
    }
    setSubmittingAuth(true);
    try {
      const result =
        authMode === 'login'
          ? await signInWithEmail(email.trim(), password)
          : await registerWithEmail(email.trim(), password, displayName.trim() || undefined);
      if (!result.ok) {
        setFormError(result.error || 'Authentication failed.');
        if (result.code === 'PASSWORD_NOT_SET') {
          setAuthMode('register');
        }
        return;
      }
      setPassword('');
    } finally {
      setSubmittingAuth(false);
    }
  };

  if (authLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-12 text-center max-w-md mx-auto mt-8 text-sm text-slate-500">
        …
      </div>
    );
  }

  if (!hasHostAccess) {
    const displayedError = formError || authError;
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-8 sm:p-10 max-w-md mx-auto mt-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.host.title}</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {needsInitialSetup
              ? 'No host password is set in your users table yet. Set one below to start hosting.'
              : 'Sign in with your PostgreSQL users account email and password to host a quiz.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setAuthMode('login');
              setFormError('');
              clearAuthError();
            }}
            className={`py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              authMode === 'login'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('register');
              setFormError('');
              clearAuthError();
            }}
            className={`py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              authMode === 'register'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {needsInitialSetup ? 'Set Password' : 'Create Account'}
          </button>
        </div>

        <form onSubmit={handleAuthSubmit} className="space-y-4">
          {authMode === 'register' && (
            <label className="block space-y-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Name</span>
              <input
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Host name"
                className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm text-slate-900 dark:text-white"
              />
            </label>
          )}

          <label className="block space-y-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm text-slate-900 dark:text-white"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>Password</span>
            <input
              type="password"
              required
              autoComplete="off"
              minLength={authMode === 'register' ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={authMode === 'register' ? 'Minimum 8 characters' : 'Enter password'}
              className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm text-slate-900 dark:text-white"
            />
          </label>

          {displayedError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-900 dark:text-rose-200"
            >
              {displayedError}
            </p>
          )}

          <button
            type="submit"
            disabled={submittingAuth}
            className="w-full h-12 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
          >
            {submittingAuth
              ? 'Checking…'
              : authMode === 'login'
                ? 'Sign in & Open Host Studio'
                : needsInitialSetup
                  ? 'Save Password & Continue'
                  : 'Create Host Account'}
          </button>
        </form>
      </div>
    );
  }

  const chartData =
    summary === null
      ? []
      : chartTab === 'category'
        ? summary.byCategory
        : chartTab === 'time'
          ? summary.byTimeLimit
          : summary.byLanguage.map((l) => ({ name: l.label, count: l.count }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => setTab('library')}
            className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
              tab === 'library'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.host.libraryTab}
          </button>
          <button
            type="button"
            onClick={() => setTab('upload')}
            className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
              tab === 'upload'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.host.uploadTab}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-400 mr-1">{t.host.samplesHeading}:</span>
          {(['en', 'ta'] as LanguageCode[]).map((l) => (
            <a
              key={l}
              href={`/api/samples/${l}`}
              download
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-3 h-3" />
              <span>{LANGUAGE_META[l].short}</span>
            </a>
          ))}
        </div>
      </div>

      {saveMessage && (
        <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-xs font-semibold text-emerald-900 dark:text-emerald-200 inline-flex items-center gap-2 w-full">
          <CheckCircle2 className="w-4 h-4" />
          <span>{saveMessage}</span>
        </div>
      )}

      {user && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] px-4 py-3 text-xs text-slate-700 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
          <span>
            Signed in as <span className="font-semibold text-slate-900 dark:text-white">{user.displayName}</span>{' '}
            (<span className="font-mono">{user.email}</span>)
          </span>
          <button
            type="button"
            onClick={() => void signOut()}
            className="font-semibold text-[#2563EB] dark:text-[#93C5FD] underline cursor-pointer"
          >
            {t.nav.signOut}
          </button>
        </div>
      )}

      {libraryMessage && (
        <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-xs font-semibold text-emerald-900 dark:text-emerald-200 inline-flex items-center gap-2 w-full">
          <CheckCircle2 className="w-4 h-4" />
          <span>{libraryMessage}</span>
        </div>
      )}

      {launchError && (
        <div role="alert" className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs font-semibold text-rose-900 dark:text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{launchError}</span>
        </div>
      )}

      {tab === 'library' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {loadingQuizzes ? (
            <div className="col-span-full py-12 text-center text-sm text-slate-500">…</div>
          ) : quizzes.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-12 text-center text-sm text-slate-500">
              {t.host.noQuizzes}
            </div>
          ) : (
            quizzes.map((quiz) => (
              <article
                key={quiz.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {quiz.isApproved ? t.host.approvedReady : t.host.draftLabel} ·{' '}
                    <span className="tabular-nums">
                      {quiz.questionCount} {t.hero.questionsCount}
                    </span>{' '}
                    · {quiz.sourceLanguages.map((l) => LANGUAGE_META[l].nativeLabel).join(', ')}
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                    {pickLocalizedText(quiz.title, 'en').text}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-2">
                    {quiz.isApproved && (
                      <>
                        <button
                          type="button"
                          disabled={launchingId === quiz.id || deletingId === quiz.id}
                          onClick={() => void launchRoom(quiz.id, false)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>{t.host.casualMode}</span>
                        </button>
                        {quiz.isRanked && (
                          <button
                            type="button"
                            disabled={launchingId === quiz.id || deletingId === quiz.id}
                            onClick={() => void launchRoom(quiz.id, true)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>{t.host.rankedMode}</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {!quiz.isSeeded && user && quiz.hostUserId === user.id && (
                    confirmDeleteId === quiz.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingId === quiz.id}
                          onClick={() => void handleDeleteQuiz(quiz.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                        >
                          {deletingId === quiz.id ? 'Deleting…' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === quiz.id}
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={deletingId === quiz.id}
                        onClick={() => {
                          setLaunchError('');
                          setLibraryMessage('');
                          setConfirmDeleteId(quiz.id);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-900/60 text-xs font-semibold text-[#E11D48] dark:text-[#FB7185] hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Upload PDF Dropboxes */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {t.host.uploadLabel}
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {t.host.uploadHint}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(['en', 'ta'] as LanguageCode[]).map((l) => {
                const file = files[l];
                return (
                  <label
                    key={l}
                    className="rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-5 flex flex-col items-center justify-center text-center gap-2 hover:border-[#2563EB] transition-colors cursor-pointer"
                  >
                    <FileUp className="w-5 h-5 text-slate-400" />
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {LANGUAGE_META[l].nativeLabel} ({LANGUAGE_META[l].label})
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-full">
                      {file ? `${file.name} (${(file.size / 1024).toFixed(0)} KB)` : 'Select .pdf (≤10 MB)'}
                    </span>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="sr-only"
                      onChange={(e) => handleFileSelect(l, e.target.files?.[0] ?? null)}
                    />
                  </label>
                );
              })}
            </div>

            {parseError && (
              <p role="alert" className="text-xs font-semibold text-[#E11D48]">
                {parseError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={parsing}
                onClick={() => void handleParse()}
                className="px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {parsing ? t.host.parsing : t.host.parseButton}
              </button>

              <button
                type="button"
                onClick={handleAddQuestion}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t.host.addQuestion}</span>
              </button>
            </div>
          </div>

          {/* Extraction Notes & Global Warnings */}
          {(extractionNotes.length > 0 || globalWarnings.length > 0) && (
            <div className="space-y-3">
              {extractionNotes.map((note) => (
                <div
                  key={note.lang}
                  className={`rounded-xl border px-4 py-3 text-xs space-y-2 ${
                    note.method === 'ocr' || note.count === 0
                      ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {LANGUAGE_META[note.lang].nativeLabel}: {note.count} questions
                      {note.totalPages ? ` · ${note.totalPages} page${note.totalPages === 1 ? '' : 's'}` : ''} ·{' '}
                      {note.method === 'ocr' ? t.host.ocrBadge : 'Text layer extracted'}
                    </span>
                    {note.reason && <span>{note.reason}</span>}
                  </div>
                </div>
              ))}

              {/* Show extracted text editor when 0 questions matched so host can immediately inspect & re-parse */}
              {draftQuestions.length === 0 && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Extracted PDF text / paste questions
                    </span>
                    <select
                      value={manualTextLang}
                      onChange={(e) => setManualTextLang(e.target.value as LanguageCode)}
                      className="h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="en">English</option>
                      <option value="ta">Tamil (தமிழ்)</option>
                    </select>
                  </div>
                  <textarea
                    rows={8}
                    value={manualText}
                    onChange={(e) => setManualText(e.target.value)}
                    placeholder={`Q1. What is the capital of Australia?\nA) Sydney\nB) Canberra\nC) Melbourne\nD) Perth\nAnswer: B\nTime: 15`}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 font-mono text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleParseManualText}
                    className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                  >
                    Parse text into questions
                  </button>
                </div>
              )}

              {globalWarnings.map((w, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 px-4 py-3 text-xs font-medium text-rose-900 dark:text-rose-200 flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Summary Chart */}
          {summary && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                  {summary.totalQuestions} questions · {summary.flaggedCount} flagged
                </div>
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  {([
                    ['category', t.host.categoryChart],
                    ['time', t.host.timeLimitChart],
                    ['language', t.host.languageChart],
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setChartTab(key)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                        chartTab === key
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Side-by-Side PDF Preview & Editable Question Cards */}
          {draftQuestions.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Original PDF Preview / Extracted Text */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] overflow-hidden lg:sticky lg:top-20">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex gap-1">
                    <button
                      type="button"
                      onClick={() => setPreviewTab('pdf')}
                      className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                        previewTab === 'pdf'
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      PDF Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTab('text')}
                      className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                        previewTab === 'text'
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Extracted Text
                    </button>
                  </div>
                  <div className="inline-flex gap-1">
                    {(['en', 'ta'] as LanguageCode[])
                      .filter((l) => previewUrls[l] || extractionNotes.some((n) => n.lang === l))
                      .map((l) => (
                        <button
                          key={l}
                          type="button"
                          onClick={() => setPreviewLang(l)}
                          className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                            previewLang === l
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {LANGUAGE_META[l].short}
                        </button>
                      ))}
                  </div>
                </div>
                {previewTab === 'text' ? (
                  <pre className="w-full h-[540px] overflow-auto bg-slate-50 dark:bg-slate-900 p-4 font-mono text-[11px] leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                    {extractionNotes.find((n) => n.lang === previewLang)?.rawTextPreview ||
                      'No extracted text available for this language.'}
                  </pre>
                ) : previewUrls[previewLang] ? (
                  <object
                    data={previewUrls[previewLang]}
                    type="application/pdf"
                    className="w-full h-[540px] bg-slate-100 dark:bg-slate-900"
                  >
                    <iframe
                      src={previewUrls[previewLang]}
                      title="Uploaded PDF preview"
                      className="w-full h-[540px] bg-slate-100 dark:bg-slate-900"
                    />
                  </object>
                ) : (
                  <div className="h-[300px] flex items-center justify-center text-xs text-slate-500 p-6 text-center">
                    No PDF uploaded for this language.
                  </div>
                )}
              </div>

              {/* Editable Question Cards */}
              <div className="lg:col-span-7 space-y-5">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Select a language independently for each question. Different questions in the same quiz can use English or Tamil.
                </p>

                {draftQuestions.map((q, idx) => {
                  const qLang: LanguageCode = q.language ?? 'en';
                  const opts = q.options[qLang] ?? ['', '', '', ''];
                  return (
                    <div
                      key={`${q.questionNumber}-${idx}`}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                          <span>Q{q.questionNumber}</span>
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                            {LANGUAGE_META[qLang].nativeLabel}
                          </span>
                          {q.ocrFlagged && (
                            <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
                              · {t.host.ocrBadge}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftQuestions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-slate-400 hover:text-[#E11D48] cursor-pointer"
                          aria-label={t.host.deleteQuestion}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {q.flags.length > 0 && (
                        <div className="space-y-1 text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 rounded-lg p-3">
                          {q.flags.map((f, fi) => (
                            <div key={fi} className="flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>{f.message}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <textarea
                        rows={2}
                        value={q.prompt[qLang] ?? ''}
                        onChange={(e) =>
                          updateQuestionField(idx, (item) => ({
                            ...item,
                            prompt: { ...item.prompt, [qLang]: e.target.value },
                          }))
                        }
                        placeholder={`Question prompt (${LANGUAGE_META[qLang].label})`}
                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 text-sm text-slate-900 dark:text-white"
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {[0, 1, 2, 3].map((oi) => (
                          <input
                            key={oi}
                            type="text"
                            value={opts[oi] ?? ''}
                            onChange={(e) =>
                              updateQuestionField(idx, (item) => {
                                const cur: [string, string, string, string] = [
                                  ...(item.options[qLang] ?? ['', '', '', '']),
                                ] as [string, string, string, string];
                                cur[oi] = e.target.value;
                                return { ...item, options: { ...item.options, [qLang]: cur } };
                              })
                            }
                            placeholder={`Option ${['A', 'B', 'C', 'D'][oi]} (${LANGUAGE_META[qLang].label})`}
                            className="h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
                          />
                        ))}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <label className="text-xs text-slate-600 dark:text-slate-400">
                          Question Language
                          <select
                            value={qLang}
                            onChange={(e) =>
                              updateQuestionField(idx, (item) => ({
                                ...item,
                                language: e.target.value as LanguageCode,
                              }))
                            }
                            className="mt-1 w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs text-slate-900 dark:text-white"
                          >
                            <option value="en">English</option>
                            <option value="ta">Tamil (தமிழ்)</option>
                          </select>
                        </label>

                        <label className="text-xs text-slate-600 dark:text-slate-400">
                          {t.host.correctAnswerLabel}
                          <select
                            value={q.correctIndex}
                            onChange={(e) =>
                              updateQuestionField(idx, (item) => ({
                                ...item,
                                correctIndex: Number.parseInt(e.target.value, 10),
                              }))
                            }
                            className="mt-1 w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs text-slate-900 dark:text-white"
                          >
                            <option value={0}>A</option>
                            <option value={1}>B</option>
                            <option value={2}>C</option>
                            <option value={3}>D</option>
                          </select>
                        </label>

                        <label className="text-xs text-slate-600 dark:text-slate-400">
                          {t.host.timeSec}
                          <input
                            type="number"
                            min={5}
                            max={120}
                            value={q.timeLimitSec}
                            onChange={(e) =>
                              updateQuestionField(idx, (item) => ({
                                ...item,
                                timeLimitSec: Math.max(
                                  5,
                                  Math.min(120, Number.parseInt(e.target.value || '60', 10))
                                ),
                              }))
                            }
                            className="mt-1 w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs text-slate-900 dark:text-white tabular-nums"
                          />
                        </label>

                        <label className="text-xs text-slate-600 dark:text-slate-400">
                          {t.host.categoryLabel}
                          <input
                            type="text"
                            value={q.category}
                            onChange={(e) =>
                              updateQuestionField(idx, (item) => ({
                                ...item,
                                category: e.target.value,
                              }))
                            }
                            className="mt-1 w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs text-slate-900 dark:text-white"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}

                {/* Save & Approve Panel */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={titleEn}
                      onChange={(e) => setTitleEn(e.target.value)}
                      placeholder={t.host.quizTitleEn}
                      className="h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      value={titleTa}
                      onChange={(e) => setTitleTa(e.target.value)}
                      placeholder={t.host.quizTitleTa}
                      className="h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
                    />
                  </div>

                  <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isRanked}
                      onChange={(e) => setIsRanked(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#2563EB]"
                    />
                    <span>{t.host.rankedToggle}</span>
                  </label>

                  <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={approvedChecked}
                      onChange={(e) => setApprovedChecked(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#059669]"
                    />
                    <span>{t.host.approveQuiz}</span>
                  </label>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveQuiz()}
                    className="w-full h-12 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                  >
                    {saving ? t.host.saving : t.host.saveQuiz}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
