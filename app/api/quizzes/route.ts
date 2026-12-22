import { NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyHostRequest } from '@/src/lib/auth-server.ts';
import {
  createQuizWithQuestions,
  listHostQuizzes,
  listPublicQuizzes,
} from '@/src/db/repository.ts';
import { verifyCsrfRequest } from '@/src/lib/session.ts';

const LocalizedTextSchema = z.object({
  en: z.string().optional(),
  ta: z.string().optional(),
  hi: z.string().optional(),
});

const OptionsTupleSchema = z.tuple([z.string(), z.string(), z.string(), z.string()]);

const QuestionSchema = z.object({
  questionNumber: z.number().int().positive(),
  category: z.string().min(1).max(60).default('General'),
  language: z.enum(['en', 'ta', 'hi']).default('en'),
  timeLimitSec: z.number().int().min(5).max(120).default(15),
  correctIndex: z.number().int().min(0).max(3),
  prompt: LocalizedTextSchema,
  options: z.object({
    en: OptionsTupleSchema.optional(),
    ta: OptionsTupleSchema.optional(),
    hi: OptionsTupleSchema.optional(),
  }),
  explanation: LocalizedTextSchema.default({}),
  ocrFlagged: z.boolean().default(false),
  needsReview: z.boolean().default(false),
  flags: z
    .array(
      z.object({
        code: z.enum([
          'missing_answer',
          'duplicate',
          'unreadable',
          'ocr_review',
          'answer_mismatch',
          'count_mismatch',
          'missing_translation',
        ]),
        lang: z.enum(['en', 'ta', 'hi']).optional(),
        message: z.string(),
      })
    )
    .default([]),
});

const CreateQuizSchema = z.object({
  title: LocalizedTextSchema,
  description: LocalizedTextSchema.default({}),
  sourceLanguages: z.array(z.enum(['en', 'ta', 'hi'])).min(1),
  isRanked: z.boolean().default(false),
  isApproved: z.boolean().default(false),
  questions: z.array(QuestionSchema).min(1).max(100),
});

export async function GET(req: Request) {
  const url = new URL(req.url);
  const scope = url.searchParams.get('scope');

  try {
    if (scope === 'host') {
      const hostUser = await verifyHostRequest();
      if (!hostUser) {
        return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
      }
      const rows = await listHostQuizzes(hostUser.id);
      return NextResponse.json({ quizzes: rows });
    }

    const rows = await listPublicQuizzes();
    return NextResponse.json({ quizzes: rows });
  } catch (error) {
    console.error('GET /api/quizzes error:', error);
    return NextResponse.json({ error: 'Unable to load quizzes.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!verifyCsrfRequest(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const hostUser = await verifyHostRequest();
  if (!hostUser) {
    return NextResponse.json(
      { error: 'Sign in with your email and password to save quizzes.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = CreateQuizSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please review quiz fields and try again.' }, { status: 400 });
  }

  const hasTitle = Boolean(
    parsed.data.title.en?.trim() || parsed.data.title.ta?.trim() || parsed.data.title.hi?.trim()
  );
  if (!hasTitle) {
    return NextResponse.json({ error: 'Enter a quiz title in at least one language.' }, { status: 400 });
  }

  try {
    const created = await createQuizWithQuestions({
      hostUserId: hostUser.id,
      title: parsed.data.title,
      description: parsed.data.description,
      sourceLanguages: parsed.data.sourceLanguages,
      isRanked: parsed.data.isRanked,
      isApproved: parsed.data.isApproved,
      questions: parsed.data.questions,
    });
    return NextResponse.json({ quiz: created }, { status: 201 });
  } catch (error) {
    console.error('POST /api/quizzes error:', error);
    return NextResponse.json({ error: 'Failed to save quiz.' }, { status: 500 });
  }
}
