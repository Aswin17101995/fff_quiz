import type { LanguageCode, LocalizedOptions, LocalizedText, QuestionFlag } from '@/src/db/schema.ts';

export interface ParsedSingleQuestion {
  questionNumber: number;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number | null;
  timeLimitSec: number;
  category: string;
  explanation: string;
  rawBlock: string;
  flags: QuestionFlag[];
  ocrFlagged: boolean;
}

export interface MergedQuestionDraft {
  questionNumber: number;
  category: string;
  language?: LanguageCode;
  timeLimitSec: number;
  correctIndex: number;
  prompt: LocalizedText;
  options: LocalizedOptions;
  explanation: LocalizedText;
  ocrFlagged: boolean;
  needsReview: boolean;
  flags: QuestionFlag[];
}

export interface ImportSummaryStats {
  byCategory: Array<{ name: string; count: number }>;
  byTimeLimit: Array<{ name: string; count: number }>;
  byLanguage: Array<{ lang: LanguageCode; label: string; count: number; ocrUsed: boolean }>;
  totalQuestions: number;
  flaggedCount: number;
  ocrUsedLanguages: LanguageCode[];
}

const LETTER_TO_INDEX: Record<string, number> = {
  A: 0,
  B: 1,
  C: 2,
  D: 3,
  // Tamil option markers
  'அ': 0,
  'ஆ': 1,
  'இ': 2,
  'ஈ': 3,
};

function mapOptionLetter(raw: string): number | null {
  const cleaned = raw.trim();
  const upper = cleaned.toUpperCase();
  if (upper in LETTER_TO_INDEX) return LETTER_TO_INDEX[upper]!;
  if (cleaned in LETTER_TO_INDEX) return LETTER_TO_INDEX[cleaned]!;
  return null;
}

function detectDominantScriptLang(text: string, fallback: LanguageCode): LanguageCode {
  const tamilChars = (text.match(/[\u0B80-\u0BFF]/g) ?? []).length;
  const latinChars = (text.match(/[A-Za-z]/g) ?? []).length;
  if (tamilChars > 10 && tamilChars * 2 >= latinChars) {
    return 'ta';
  }
  return fallback;
}

function isNoiseLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (/^(?:Fastest Finger|Enna Speed Da!)\s*[—\-–].*Page\s*\d+/i.test(trimmed)) return true;
  if (/^Page\s*\d+(\s*of\s*\d+)?$/i.test(trimmed)) return true;
  if (/^(?:எளிய|மிதமான|சற்றே சவாலான|சவாலான|கடினமான)\s+கேள்விகள்$/u.test(trimmed)) return true;
  if (/^(?:நடப்பு நிகழ்வு\s+)?குறிப்பு\s*:/u.test(trimmed)) return true;
  if (/^Note\s*:/i.test(trimmed)) return true;
  return false;
}

/**
 * Detects garbled PDF text extraction for Tamil or image-only PDFs.
 * Common failure modes:
 *  - Almost empty text (scanned PDF)
 *  - High ratio of Unicode replacement chars (\uFFFD) or control characters
 *  - Expected Tamil script missing completely (e.g., legacy non-Unicode Tamil font mapped to Latin junk)
 */
export function detectGarbledOrScannedText(
  text: string,
  lang: LanguageCode
): { garbled: boolean; reason?: string } {
  const trimmed = text.trim();
  if (trimmed.length < 35) {
    return { garbled: true, reason: 'Near-empty text extracted (likely scanned or image-only PDF).' };
  }

  const replacementCount = (trimmed.match(/\uFFFD/g) ?? []).length;
  const controlCount = (trimmed.match(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g) ?? []).length;
  if (replacementCount / trimmed.length > 0.02 || controlCount / trimmed.length > 0.02) {
    return { garbled: true, reason: 'Corrupted character encoding detected in PDF text layer.' };
  }

  // Strip English field labels before checking script ratios
  const contentOnly = trimmed
    .replace(/\bQ\d+[.)]/gi, '')
    .replace(/^[A-D][).]/gm, '')
    .replace(/\b(Answer|Time|Category|Explanation)\s*:/gi, '');

  const letters = (contentOnly.match(/[\p{L}]/gu) ?? []).length;
  if (letters === 0) {
    return { garbled: true, reason: 'No readable letters found in PDF text layer.' };
  }

  if (lang === 'ta') {
    const tamilChars = (contentOnly.match(/[\u0B80-\u0BFF]/g) ?? []).length;
    if (tamilChars / Math.max(1, letters) < 0.15) {
      return {
        garbled: true,
        reason: 'Expected Tamil Unicode glyphs are missing — legacy font encoding suspected.',
      };
    }
  }

  return { garbled: false };
}

/**
 * Parses formatted quiz text for one language.
 * Field labels remain in English across every language file:
 *   Q1. Question text
 *   A) Option A
 *   B) Option B
 *   C) Option C
 *   D) Option D
 *   Answer: B
 *   Time: 15
 *   Category: Geography (optional)
 *   Explanation: ... (optional)
 */
export function parseQuestionText(
  rawText: string,
  lang: LanguageCode,
  ocrFlagged = false
): ParsedSingleQuestion[] {
  // Normalize PDF quirks: CRLF, zero-width chars, non-breaking spaces
  const normalized = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ')
    .trim();
  if (!normalized) return [];

  // Split inline options like "A) Foo  B) Bar  C) Baz  D) Qux" or Tamil "அ) ... ஆ) ..."
  // onto separate lines, while leaving Answer:/Time:/Category:/Explanation: lines untouched.
  const metaLineRe =
    /^(?:Correct\s+Answer|Answer|Correct|Ans|Key|Time\s+Limit|Time|Duration|Timer|Category|Topic|Subject|Explanation|Solution|Note|Hint|சரியான\s+பதில்|பதில்|நேரம்|பிரிவு|விளக்கம்)\s*[:.\-=]/iu;

  const lineExpanded = normalized
    .split('\n')
    .map((line) => {
      if (metaLineRe.test(line.trim())) {
        return line;
      }
      return line.replace(
        /(\S)\s+(?=(?:\([A-D]\)|\[[A-D]\]|[A-D][).:]|[அஆஇஈ][).:])\s+\S)/giu,
        '$1\n'
      );
    })
    .join('\n');

  // Primary split: English Q1./Question 1: or Tamil கேள்வி 1:
  const qHeaderMatchRe =
    /^(?:Q(?:uestion)?|கேள்வி)\s*(\d+)\s*[.):\-]\s*(.*)$/iu;
  const qSplitRe =
    /(?=(?:^|\n)\s*(?:Q(?:uestion)?|கேள்வி)\s*\d+\s*[.):\-])/iu;
  const qTestRe =
    /^(?:Q(?:uestion)?|கேள்வி)\s*\d+\s*[.):\-]/iu;

  let chunks = lineExpanded
    .split(qSplitRe)
    .map((c) => c.trim())
    .filter((c) => qTestRe.test(c));

  // Fallback split for standard numbered PDFs like "1. What is ...?"
  let usedNumericHeader = false;
  if (chunks.length === 0) {
    chunks = lineExpanded
      .split(/(?=(?:^|\n)\s*\d{1,3}\s*[.)]\s+)/)
      .map((c) => c.trim())
      .filter((c) => /^\d{1,3}\s*[.)]\s+\S/.test(c));
    usedNumericHeader = chunks.length > 0;
  }

  const seenNumbers = new Map<number, number>();
  const results: ParsedSingleQuestion[] = [];

  for (const block of chunks) {
    const flags: QuestionFlag[] = [];
    if (ocrFlagged) {
      flags.push({
        code: 'ocr_review',
        lang,
        message: 'Extracted via OCR fallback — please verify wording and script accuracy.',
      });
    }

    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    const headerMatch = usedNumericHeader
      ? lines[0]?.match(/^(\d{1,3})\s*[.)]\s*(.*)$/)
      : lines[0]?.match(qHeaderMatchRe);
    if (!headerMatch) continue;

    const questionNumber = Number.parseInt(headerMatch[1]!, 10);
    const promptParts: string[] = headerMatch[2] ? [headerMatch[2].trim()] : [];
    const options: [string, string, string, string] = ['', '', '', ''];
    let correctIndex: number | null = null;
    let timeLimitSec = 60;
    let category = 'General';
    let explanation = '';
    let currentSection: 'prompt' | 'option' | 'explanation' | 'meta' = 'prompt';
    let activeOptIndex = 0;

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i]!;
      if (isNoiseLine(line)) {
        // Stop appending wrapped continuation lines after a footer/note marker
        currentSection = 'meta';
        continue;
      }
      const answerMatch = line.match(
        /^(?:Correct\s+Answer|Answer|Correct|Ans|Key|சரியான\s+பதில்|பதில்)\s*[:.\-=]?\s*\(?([A-Dஅஆஇஈ])\)?(?:\s*[).:\-]|\b)/iu
      );
      const timeAndCatMatch = line.match(
        /^(?:Time\s+Limit|Time|Duration|Timer|நேரம்)\s*[:.\-=]?\s*(\d+)\s*(?:s|sec|secs|seconds|விநாடிகள்|வினாடிகள்|வி\.)?(?:\s+(?:Category|Topic|Subject|பிரிவு)\s*[:.\-=]\s*(.+))?$/iu
      );
      const catMatch = line.match(
        /^(?:Category|Topic|Subject|பிரிவு)\s*[:.\-=]\s*(.+)$/iu
      );
      const expMatch = line.match(
        /^(?:Explanation|Solution|Note|Hint|விளக்கம்)\s*[:.\-=]\s*(.+)$/iu
      );
      const optMatch = line.match(
        /^(?:\(([A-Dஅஆஇஈ])\)|\[([A-Dஅஆஇஈ])\]|([A-Dஅஆஇஈ])\s*[).:\-])\s*(.+)$/iu
      );

      if (answerMatch) {
        correctIndex = mapOptionLetter(answerMatch[1]!);
        currentSection = 'meta';
      } else if (timeAndCatMatch) {
        const parsedTime = Number.parseInt(timeAndCatMatch[1]!, 10);
        if (Number.isFinite(parsedTime) && parsedTime >= 5 && parsedTime <= 120) {
          timeLimitSec = parsedTime;
        }
        if (timeAndCatMatch[2]?.trim()) {
          category = timeAndCatMatch[2].trim();
        }
        currentSection = 'meta';
      } else if (catMatch) {
        category = catMatch[1]!.trim() || 'General';
        currentSection = 'meta';
      } else if (expMatch) {
        explanation = expMatch[1]!.trim();
        currentSection = 'explanation';
      } else if (optMatch) {
        const letter = optMatch[1] ?? optMatch[2] ?? optMatch[3] ?? 'A';
        const idx = mapOptionLetter(letter) ?? 0;
        options[idx] = (optMatch[4] ?? '').trim();
        currentSection = 'option';
        activeOptIndex = idx;
      } else {
        if (currentSection === 'prompt') promptParts.push(line);
        else if (currentSection === 'explanation') explanation = `${explanation} ${line}`.trim();
        else if (currentSection === 'option') {
          options[activeOptIndex] = `${options[activeOptIndex]} ${line}`.trim();
        }
      }
    }

    const prompt = promptParts.join(' ').trim();
    if (!prompt || options.some((o) => !o.trim())) {
      flags.push({
        code: 'unreadable',
        lang,
        message: `Question ${questionNumber} (${lang.toUpperCase()}) is missing prompt or one or more options (A–D).`,
      });
    }

    if (correctIndex === null) {
      flags.push({
        code: 'missing_answer',
        lang,
        message: `Question ${questionNumber} (${lang.toUpperCase()}) is missing an Answer: A/B/C/D line.`,
      });
    }

    const prevCount = seenNumbers.get(questionNumber) ?? 0;
    if (prevCount > 0) {
      flags.push({
        code: 'duplicate',
        lang,
        message: `Duplicate question number Q${questionNumber} found in ${lang.toUpperCase()} PDF.`,
      });
    }
    seenNumbers.set(questionNumber, prevCount + 1);

    results.push({
      questionNumber,
      prompt,
      options,
      correctIndex,
      timeLimitSec,
      category,
      explanation,
      rawBlock: block,
      flags,
      ocrFlagged,
    });
  }

  return results;
}

/**
 * Merges parsed questions across English and Tamil by question number.
 * Flags mismatched counts, mismatched answer keys, missing translations, duplicates, and OCR review items.
 */
export function mergeMultilingualQuestions(
  byLang: Partial<Record<LanguageCode, ParsedSingleQuestion[]>>,
  ocrUsedLanguages: LanguageCode[]
): { questions: MergedQuestionDraft[]; globalWarnings: string[]; summary: ImportSummaryStats } {
  const presentLangs = (['en', 'ta'] as LanguageCode[]).filter(
    (l) => (byLang[l]?.length ?? 0) > 0
  );
  const globalWarnings: string[] = [];

  if (presentLangs.length > 1) {
    const counts = presentLangs.map((l) => byLang[l]!.length);
    const uniqueCounts = new Set(counts);
    if (uniqueCounts.size > 1) {
      globalWarnings.push(
        `Question count mismatch across languages: ${presentLangs
          .map((l) => `${l.toUpperCase()}=${byLang[l]!.length}`)
          .join(', ')}.`
      );
    }
  }

  const allNumbers = new Set<number>();
  for (const l of presentLangs) {
    for (const q of byLang[l] ?? []) {
      allNumbers.add(q.questionNumber);
    }
  }

  const sortedNumbers = Array.from(allNumbers).sort((a, b) => a - b);
  const merged: MergedQuestionDraft[] = [];

  for (const num of sortedNumbers) {
    const prompt: LocalizedText = {};
    const options: LocalizedOptions = {};
    const explanation: LocalizedText = {};
    const flags: QuestionFlag[] = [];
    const answersFound = new Map<LanguageCode, number>();

    let category = 'General';
    let timeLimitSec = 60;
    let ocrFlagged = false;

    for (const l of presentLangs) {
      const q = (byLang[l] ?? []).find((item) => item.questionNumber === num);
      if (!q) {
        flags.push({
          code: 'missing_translation',
          lang: l,
          message: `Missing ${l.toUpperCase()} translation for Q${num}.`,
        });
        continue;
      }

      prompt[l] = q.prompt;
      options[l] = q.options;
      if (q.explanation) explanation[l] = q.explanation;
      if (q.category && q.category !== 'General' && category === 'General') category = q.category;
      if (q.timeLimitSec && timeLimitSec === 60) timeLimitSec = q.timeLimitSec;
      if (q.ocrFlagged) ocrFlagged = true;
      flags.push(...q.flags);

      if (q.correctIndex !== null) {
        answersFound.set(l, q.correctIndex);
      }
    }

    const distinctAnswers = new Set(answersFound.values());
    if (distinctAnswers.size > 1) {
      const detail = Array.from(answersFound.entries())
        .map(([l, idx]) => `${l.toUpperCase()}=${['A', 'B', 'C', 'D'][idx]}`)
        .join(', ');
      flags.push({
        code: 'answer_mismatch',
        message: `Answer key mismatch for Q${num}: ${detail}.`,
      });
    }

    const chosenAnswer =
      answersFound.get('en') ??
      answersFound.get('ta') ??
      0;

    const chosenLang = presentLangs.find((l) => Boolean(prompt[l])) ?? presentLangs[0] ?? 'en';
    const detectedLang = detectDominantScriptLang(prompt[chosenLang] ?? '', chosenLang);
    merged.push({
      questionNumber: num,
      category,
      language: detectedLang,
      timeLimitSec,
      correctIndex: chosenAnswer,
      prompt,
      options,
      explanation,
      ocrFlagged,
      needsReview: flags.length > 0 || ocrFlagged,
      flags,
    });
  }

  const categoryCounts = new Map<string, number>();
  const timeCounts = new Map<string, number>();
  for (const q of merged) {
    categoryCounts.set(q.category, (categoryCounts.get(q.category) ?? 0) + 1);
    const tKey = `${q.timeLimitSec}s`;
    timeCounts.set(tKey, (timeCounts.get(tKey) ?? 0) + 1);
  }

  const labels: Record<LanguageCode, string> = {
    en: 'English',
    ta: 'Tamil',
  };

  const summary: ImportSummaryStats = {
    byCategory: Array.from(categoryCounts.entries()).map(([name, count]) => ({ name, count })),
    byTimeLimit: Array.from(timeCounts.entries()).map(([name, count]) => ({ name, count })),
    byLanguage: (['en', 'ta'] as LanguageCode[]).map((lang) => ({
      lang,
      label: labels[lang],
      count: byLang[lang]?.length ?? 0,
      ocrUsed: ocrUsedLanguages.includes(lang),
    })),
    totalQuestions: merged.length,
    flaggedCount: merged.filter((q) => q.needsReview).length,
    ocrUsedLanguages,
  };

  return { questions: merged, globalWarnings, summary };
}
