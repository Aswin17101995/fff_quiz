'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Sparkles, X } from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import {
  AVATAR_ACCESSORIES,
  AVATAR_COLORS,
  AVATAR_FACES,
  AVATAR_PRESETS,
} from '@/src/lib/avatars';
import type { AvatarConfig } from '@/src/db/schema';

interface AvatarPickerModalProps {
  open: boolean;
  value: AvatarConfig;
  onClose: () => void;
  onSave: (next: AvatarConfig) => void | Promise<void>;
  title?: string;
  showStudioLink?: boolean;
}

const FACE_LABELS: Record<AvatarConfig['face'], string> = {
  smile: 'Smile',
  cool: 'Cool',
  excited: 'Excited',
  calm: 'Calm',
  wink: 'Wink',
  smart: 'Focused',
  star: 'Starry',
  cheer: 'Cheer',
};

const ACCESSORY_LABELS: Record<AvatarConfig['accessory'], string> = {
  none: 'None',
  crown: 'Crown',
  headphones: 'Headphones',
  glasses: 'Glasses',
  hat: 'Cap',
  visor: 'Visor',
  tilak: 'Tilak',
  bow: 'Bow',
};

export function AvatarPickerModal({
  open,
  value,
  onClose,
  onSave,
  title = 'Choose your avatar',
  showStudioLink = true,
}: AvatarPickerModalProps) {
  const [tab, setTab] = useState<'presets' | 'customize'>('presets');
  const [draft, setDraft] = useState<AvatarConfig>(value);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(value);
    }
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleConfirm = async () => {
    setSaving(true);
    try {
      await onSave(draft);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161B22] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#2563EB]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close avatar picker"
            className="h-8 w-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Live Preview */}
          <div className="flex items-center gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4">
            <PlayerAvatar config={draft} size={72} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {FACE_LABELS[draft.face]} · {ACCESSORY_LABELS[draft.accessory]}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Shown in lobbies, standings, and podiums
              </p>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setTab('presets')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                tab === 'presets'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Gallery
            </button>
            <button
              type="button"
              onClick={() => setTab('customize')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                tab === 'customize'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Customize
            </button>
          </div>

          {tab === 'presets' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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
                    className={`rounded-xl p-3 border flex flex-col items-center gap-2 transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#2563EB] bg-[#2563EB]/8'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <PlayerAvatar config={preset.config} size={56} />
                    <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                  Expression
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {AVATAR_FACES.map((face) => (
                    <button
                      key={face}
                      type="button"
                      onClick={() => setDraft({ ...draft, presetId: undefined, face })}
                      className={`p-2 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-semibold cursor-pointer ${
                        draft.face === face
                          ? 'border-[#2563EB] bg-[#2563EB]/8 text-[#1D4ED8] dark:text-[#93C5FD]'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <PlayerAvatar config={{ ...draft, face }} size={38} />
                      <span>{FACE_LABELS[face]}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                  Color
                </p>
                <div className="grid grid-cols-8 gap-2">
                  {AVATAR_COLORS.map((swatch) => (
                    <button
                      key={swatch.color}
                      type="button"
                      title={swatch.name}
                      aria-label={swatch.name}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          presetId: undefined,
                          color: swatch.color,
                          accentColor: swatch.accentColor,
                        })
                      }
                      className={`h-9 rounded-lg border-2 cursor-pointer transition-transform ${
                        draft.color === swatch.color
                          ? 'border-slate-900 dark:border-white scale-105'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: swatch.color }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                  Accessory
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {AVATAR_ACCESSORIES.map((accessory) => (
                    <button
                      key={accessory}
                      type="button"
                      onClick={() => setDraft({ ...draft, presetId: undefined, accessory })}
                      className={`p-2 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-semibold cursor-pointer ${
                        draft.accessory === accessory
                          ? 'border-[#2563EB] bg-[#2563EB]/8 text-[#1D4ED8] dark:text-[#93C5FD]'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <PlayerAvatar config={{ ...draft, accessory }} size={38} />
                      <span>{ACCESSORY_LABELS[accessory]}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between gap-3">
          {showStudioLink ? (
            <Link
              href="/avatar"
              onClick={onClose}
              className="text-xs font-semibold text-[#2563EB] dark:text-[#93C5FD] hover:underline"
            >
              Open Avatar Studio
            </Link>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleConfirm()}
              className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving…' : 'Use avatar'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

