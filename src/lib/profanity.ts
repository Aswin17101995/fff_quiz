// Multilingual nickname profanity filter for English and Tamil
// Supports Unicode script ranges while blocking common slurs/abuse across both languages.

const BLOCKED_ENGLISH = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'cunt',
  'dick',
  'whore',
  'slut',
  'nigger',
  'faggot',
  'retard',
  'porn',
  'nazi',
];

const BLOCKED_TAMIL = [
  'தேவடியா',
  'ஓத்தா',
  'புண்டை',
  'சுன்னி',
  'நாயே',
  'லூசு',
  'மயிர்',
];

function normalizeForCheck(input: string): string {
  return input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[0]/g, 'o')
    .replace(/[1!]/g, 'i')
    .replace(/[3]/g, 'e')
    .replace(/[4@]/g, 'a')
    .replace(/[5$]/g, 's')
    .replace(/[^a-z\u0B80-\u0BFF\s]/g, '');
}

export function checkNickname(raw: string): {
  valid: boolean;
  sanitized: string;
  reason?: 'empty' | 'too_long' | 'invalid_chars' | 'profanity';
} {
  const sanitized = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (sanitized.length < 2) {
    return { valid: false, sanitized, reason: 'empty' };
  }
  if (sanitized.length > 24) {
    return { valid: false, sanitized: sanitized.slice(0, 24), reason: 'too_long' };
  }

  // Allow letters/marks across Latin and Tamil, digits, spaces, underscore, hyphen
  const validPattern = /^[\p{L}\p{M}\p{N}\s._-]+$/u;
  if (!validPattern.test(sanitized)) {
    return { valid: false, sanitized, reason: 'invalid_chars' };
  }

  const normalized = normalizeForCheck(sanitized);
  const compactLatin = normalized.replace(/\s+/g, '');

  for (const term of BLOCKED_ENGLISH) {
    if (compactLatin.includes(term)) {
      return { valid: false, sanitized, reason: 'profanity' };
    }
  }

  for (const term of BLOCKED_TAMIL) {
    if (sanitized.includes(term) || normalized.includes(term)) {
      return { valid: false, sanitized, reason: 'profanity' };
    }
  }

  return { valid: true, sanitized };
}
