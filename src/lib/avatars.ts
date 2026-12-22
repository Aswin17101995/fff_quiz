import type { AvatarConfig } from '@/src/db/schema.ts';

export const AVATAR_COLORS: Array<{ name: string; color: string; accentColor: string }> = [
  { name: 'Cobalt', color: '#2563EB', accentColor: '#DBEAFE' },
  { name: 'Emerald', color: '#059669', accentColor: '#D1FAE5' },
  { name: 'Amber', color: '#D97706', accentColor: '#FEF3C7' },
  { name: 'Rose', color: '#E11D48', accentColor: '#FFE4E6' },
  { name: 'Indigo', color: '#4F46E5', accentColor: '#E0E7FF' },
  { name: 'Teal', color: '#0D9488', accentColor: '#CCFBF1' },
  { name: 'Slate', color: '#334155', accentColor: '#E2E8F0' },
  { name: 'Plum', color: '#9333EA', accentColor: '#F3E8FF' },
];

export const AVATAR_FACES: Array<AvatarConfig['face']> = [
  'smile',
  'cool',
  'excited',
  'calm',
  'wink',
  'smart',
  'star',
  'cheer',
];

export const AVATAR_ACCESSORIES: Array<AvatarConfig['accessory']> = [
  'none',
  'crown',
  'headphones',
  'glasses',
  'hat',
  'visor',
  'tilak',
  'bow',
];

export interface AvatarPreset {
  id: string;
  label: string;
  config: AvatarConfig;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'spark',
    label: 'Blitz',
    config: { presetId: 'spark', face: 'excited', color: '#2563EB', accentColor: '#DBEAFE', accessory: 'visor' },
  },
  {
    id: 'maestro',
    label: 'Maestro',
    config: { presetId: 'maestro', face: 'cool', color: '#059669', accentColor: '#D1FAE5', accessory: 'headphones' },
  },
  {
    id: 'sovereign',
    label: 'Crown',
    config: { presetId: 'sovereign', face: 'smile', color: '#D97706', accentColor: '#FEF3C7', accessory: 'crown' },
  },
  {
    id: 'scholar',
    label: 'Scholar',
    config: { presetId: 'scholar', face: 'smart', color: '#4F46E5', accentColor: '#E0E7FF', accessory: 'glasses' },
  },
  {
    id: 'kavya',
    label: 'Utsav',
    config: { presetId: 'kavya', face: 'cheer', color: '#E11D48', accentColor: '#FFE4E6', accessory: 'tilak' },
  },
  {
    id: 'tempo',
    label: 'Tempo',
    config: { presetId: 'tempo', face: 'wink', color: '#0D9488', accentColor: '#CCFBF1', accessory: 'hat' },
  },
  {
    id: 'nova',
    label: 'Nova',
    config: { presetId: 'nova', face: 'star', color: '#9333EA', accentColor: '#F3E8FF', accessory: 'bow' },
  },
  {
    id: 'zen',
    label: 'Steady',
    config: { presetId: 'zen', face: 'calm', color: '#334155', accentColor: '#E2E8F0', accessory: 'none' },
  },
];

export const DEFAULT_AVATAR: AvatarConfig = AVATAR_PRESETS[0]!.config;
