'use client';

import { Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { useApp } from './AppProvider';

export function ControlsStrip() {
  const { theme, toggleTheme, muted, toggleMute, t } = useApp();

  return (
    <div className="flex flex-wrap items-center justify-end gap-2 py-3">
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
  );
}
