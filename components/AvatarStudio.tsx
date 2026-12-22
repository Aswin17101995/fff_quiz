'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useApp } from './AppProvider';
import { PlayerAvatar } from './PlayerAvatar';
import {
  AVATAR_ACCESSORIES,
  AVATAR_COLORS,
  AVATAR_FACES,
  AVATAR_PRESETS,
} from '@/src/lib/avatars';
import type { AvatarConfig } from '@/src/db/schema';

export function AvatarStudio() {
  const { avatar, setAvatar, t, user, saveProfileToServer } = useApp();
  const [tab, setTab] = useState<'gallery' | 'builder'>('gallery');
  const [draft, setDraft] = useState<AvatarConfig>(avatar);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(avatar);
  }, [avatar]);

  const handleSave = async () => {
    setSaving(true);
    setAvatar(draft);
    if (user) {
      await saveProfileToServer({ avatarConfig: draft });
    }
    setSaving(false);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Live Preview Panel */}
      <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-8 flex flex-col items-center text-center">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-6">
          {t.avatar.preview}
        </p>
        <PlayerAvatar config={draft} size={176} />
        <p className="mt-6 text-sm font-medium text-slate-700 dark:text-slate-300">
          {t.avatar.faces[draft.face]} · {t.avatar.accessories[draft.accessory]}
        </p>

        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="mt-8 w-full h-11 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {savedNotice ? (
            <>
              <Check className="w-4 h-4" />
              <span>{t.avatar.saved}</span>
            </>
          ) : (
            <span>{t.avatar.saveAvatar}</span>
          )}
        </button>
      </div>

      {/* Gallery / Builder Panel */}
      <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] p-6 sm:p-8">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 mb-6">
          <button
            type="button"
            onClick={() => setTab('gallery')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'gallery'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.avatar.galleryTab}
          </button>
          <button
            type="button"
            onClick={() => setTab('builder')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'builder'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.avatar.builderTab}
          </button>
        </div>

        {tab === 'gallery' ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {AVATAR_PRESETS.map((preset) => {
              const selected =
                draft.face === preset.config.face &&
                draft.color === preset.config.color &&
                draft.accessory === preset.config.accessory;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setDraft(preset.config)}
                  className={`rounded-xl p-4 border flex flex-col items-center gap-3 transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#2563EB] bg-[#2563EB]/5'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                  }`}
                >
                  <PlayerAvatar config={preset.config} size={76} />
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-8">
            <div>
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
                {t.avatar.face}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {AVATAR_FACES.map((face) => {
                  const active = draft.face === face;
                  return (
                    <button
                      key={face}
                      type="button"
                      onClick={() => setDraft({ ...draft, presetId: undefined, face })}
                      className={`p-3 rounded-xl border flex flex-col items-center gap-2 text-xs font-medium cursor-pointer transition-colors ${
                        active
                          ? 'border-[#2563EB] bg-[#2563EB]/5 text-[#1D4ED8] dark:text-[#93C5FD]'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                      }`}
                    >
                      <PlayerAvatar config={{ ...draft, face }} size={48} />
                      <span>{t.avatar.faces[face]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
                {t.avatar.color}
              </h3>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
                {AVATAR_COLORS.map((swatch) => {
                  const active = draft.color === swatch.color;
                  return (
                    <button
                      key={swatch.color}
                      type="button"
                      title={swatch.name}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          presetId: undefined,
                          color: swatch.color,
                          accentColor: swatch.accentColor,
                        })
                      }
                      className={`h-11 rounded-xl border-2 transition-transform cursor-pointer ${
                        active ? 'border-slate-900 dark:border-white scale-105' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: swatch.color }}
                      aria-label={swatch.name}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
                {t.avatar.accessory}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {AVATAR_ACCESSORIES.map((accessory) => {
                  const active = draft.accessory === accessory;
                  return (
                    <button
                      key={accessory}
                      type="button"
                      onClick={() => setDraft({ ...draft, presetId: undefined, accessory })}
                      className={`p-3 rounded-xl border flex flex-col items-center gap-2 text-xs font-medium cursor-pointer transition-colors ${
                        active
                          ? 'border-[#2563EB] bg-[#2563EB]/5 text-[#1D4ED8] dark:text-[#93C5FD]'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                      }`}
                    >
                      <PlayerAvatar config={{ ...draft, accessory }} size={48} />
                      <span>{t.avatar.accessories[accessory]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
