import { NextResponse } from 'next/server';
import { extractText, getDocumentProxy } from 'unpdf';
import { verifyHostRequest } from '@/src/lib/auth-server.ts';
import { getGeminiClient } from '@/src/lib/gemini-server.ts';
import { checkRateLimit, getClientIp } from '@/src/lib/rate-limit.ts';
import {
  detectGarbledOrScannedText,
  mergeMultilingualQuestions,
  parseQuestionText,
  type ParsedSingleQuestion,
} from '@/src/lib/pdf-parser.ts';
import type { LanguageCode } from '@/src/db/schema.ts';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB per language

function isPdfMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

async function runGeminiPdfOcr(buffer: Buffer, lang: LanguageCode): Promise<string> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('OCR service is not configured.');
  }

  const langLabel = lang === 'ta' ? 'Tamil' : lang === 'hi' ? 'Hindi' : 'English';
  const base64Pdf = buffer.toString('base64');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: [
      {
        type: 'document',
        mime_type: 'application/pdf',
        data: base64Pdf,
      },
      {
        type: 'text',
        text: `Perform accurate OCR transcription of this ${langLabel} quiz PDF. Preserve the exact question numbers and keep all field labels in English exactly as:
Q1. <question text>
A) <option A>
B) <option B>
C) <option C>
D) <option D>
Answer: <A|B|C|D>
Time: <seconds integer>
Category: <optional category>
Explanation: <optional explanation>

Output ONLY the extracted plain text blocks separated by blank lines. Do not add markdown fences or commentary.`,
      },
    ],
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  return interaction.output_text?.trim() ?? '';
}

export async function POST(req: Request) {
  const rl = checkRateLimit(`pdf-import:${getClientIp(req)}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many PDF uploads. Please wait a minute.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const hostUser = await verifyHostRequest();
  if (!hostUser) {
    return NextResponse.json(
      { error: 'Sign in with your email and password to import question PDFs.' },
      { status: 401 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Expected multipart form data.' }, { status: 400 });
  }

  const byLang: Partial<Record<LanguageCode, ParsedSingleQuestion[]>> = {};
  const ocrUsedLanguages: LanguageCode[] = [];
  const extractionNotes: Array<{ lang: LanguageCode; method: 'text' | 'ocr'; reason?: string; count: number }> = [];

  for (const lang of ['en', 'ta', 'hi'] as LanguageCode[]) {
    const file = formData.get(lang);
    if (!file || !(file instanceof File) || file.size === 0) continue;

    if (file.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: `${lang.toUpperCase()} PDF exceeds the 10 MB limit.` },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!isPdfMagicBytes(buffer)) {
      return NextResponse.json(
        { error: `${lang.toUpperCase()} file is not a valid PDF document.` },
        { status: 400 }
      );
    }

    let extractedText = '';
    let usedOcr = false;
    let ocrReason: string | undefined;

    try {
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      const { text } = await extractText(pdf, { mergePages: true });
      extractedText = Array.isArray(text) ? text.join('\n') : text;
    } catch {
      extractedText = '';
    }

    const check = detectGarbledOrScannedText(extractedText, lang);
    if (check.garbled) {
      ocrReason = check.reason;
      try {
        const ocrText = await runGeminiPdfOcr(buffer, lang);
        if (ocrText.length > 0) {
          extractedText = ocrText;
          usedOcr = true;
          ocrUsedLanguages.push(lang);
        }
      } catch (err) {
        console.error(`OCR fallback failed for ${lang}:`, err);
        ocrReason = `${check.reason ?? 'Garbled PDF'} (OCR fallback failed — please inspect manually.)`;
      }
    }

    const parsedQuestions = parseQuestionText(extractedText, lang, usedOcr);
    byLang[lang] = parsedQuestions;
    extractionNotes.push({
      lang,
      method: usedOcr ? 'ocr' : 'text',
      reason: ocrReason,
      count: parsedQuestions.length,
    });
  }

  const totalFiles = extractionNotes.length;
  if (totalFiles === 0) {
    return NextResponse.json(
      { error: 'Please upload at least one PDF file (English, Tamil, or Hindi).' },
      { status: 400 }
    );
  }

  const merged = mergeMultilingualQuestions(byLang, ocrUsedLanguages);
  return NextResponse.json({
    ...merged,
    extractionNotes,
    sourceLanguages: extractionNotes.map((n) => n.lang),
  });
}
