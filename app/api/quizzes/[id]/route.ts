import { NextResponse } from 'next/server';
import { ensureSeedQuizzes, getQuizWithQuestions } from '@/src/db/repository.ts';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const quizId = Number.parseInt(id, 10);
  if (!Number.isFinite(quizId) || quizId <= 0) {
    return NextResponse.json({ error: 'Invalid quiz ID.' }, { status: 400 });
  }

  try {
    await ensureSeedQuizzes();
    const data = await getQuizWithQuestions(quizId);
    if (!data || !data.quiz.isApproved) {
      return NextResponse.json({ error: 'Quiz not found.' }, { status: 404 });
    }

    return NextResponse.json({
      quiz: {
        id: data.quiz.id,
        title: data.quiz.title,
        description: data.quiz.description,
        sourceLanguages: data.quiz.sourceLanguages,
        isRanked: data.quiz.isRanked,
      },
      questions: data.questions.map((q) => ({
        id: q.id,
        questionNumber: q.questionNumber,
        category: q.category,
        timeLimitSec: q.timeLimitSec,
        correctIndex: q.correctIndex,
        prompt: q.prompt,
        options: q.options,
        explanation: q.explanation,
      })),
    });
  } catch (error) {
    console.error('GET /api/quizzes/[id] error:', error);
    return NextResponse.json({ error: 'Unable to load quiz.' }, { status: 500 });
  }
}
