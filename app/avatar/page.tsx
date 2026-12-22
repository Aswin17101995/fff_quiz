'use client';

import { TopNav } from '@/components/TopNav';
import { ControlsStrip } from '@/components/ControlsStrip';
import { AvatarStudio } from '@/components/AvatarStudio';
import { useApp } from '@/components/AppProvider';

export default function AvatarPage() {
  const { t } = useApp();

  return (
    <div className="min-h-screen flex flex-col">
      <TopNav />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pb-20">
        <ControlsStrip />
        <header className="mt-4 mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{t.avatar.title}</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {t.avatar.subtitle}
          </p>
        </header>
        <AvatarStudio />
      </main>
    </div>
  );
}
