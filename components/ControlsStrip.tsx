'use client';

import { Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { useApp } from './AppProvider';
import { LANGUAGE_META } from '@/src/lib/i18n';
import type { LanguageCode } from '@/src/db/schema';

export function ControlsStrip() {
  const { lang, setLang, theme, toggleTheme, muted, toggleMute, t, saveProfileToServer, user } = useApp();

  const handleLang = (next: LanguageCode) => {
    setLang(next);
    if (user) {
      void saveProfileToServer({ preferredLang: next });
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div
        role="group"
        aria-label="Language selector"
        className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80"
      >
        {(['en', 'ta', 'hi'] as LanguageCode[]).map((code) => {
          const active = lang === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => handleLang(code)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {LANGUAGE_META[code].nativeLabel}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleMute}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          <span>{muted ? t.room.unmuteSound : t.room.muteSound}</span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          <span>{theme === 'light' ? t.theme.dark : t.theme.light}</span>
        </button>
      </div>
    </div>
  );
}
