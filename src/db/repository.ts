import crypto from 'node:crypto';
import { and, desc, eq, gte, isNull, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  gameRooms,
  questions,
  quizzes,
  rankedAttempts,
  roomResponses,
  users,
  type AvatarConfig,
  type LanguageCode,
  type LocalizedText,
  type QuestionFlag,
} from './schema.ts';
import { DEFAULT_AVATAR } from '@/src/lib/avatars.ts';
import { SEED_QUIZZES } from '@/src/lib/seed-data.ts';

declare global {
  var _fffSeedPromise: Promise<void> | undefined;
}

export async function ensureSeedQuizzes(): Promise<void> {
  if (!global._fffSeedPromise) {
    global._fffSeedPromise = (async () => {
      try {
        for (const seed of SEED_QUIZZES) {
          const existing = await db
            .select({ id: quizzes.id })
            .from(quizzes)
            .where(eq(quizzes.slug, seed.slug))
            .limit(1);

          if (existing.length > 0) {
            // Backfill question-level language for existing seeded quizzes without overwriting user edits
            for (const q of seed.questions) {
              await db
                .update(questions)
                .set({ language: q.language })
                .where(
                  and(
                    eq(questions.quizId, existing[0]!.id),
                    eq(questions.questionNumber, q.questionNumber)
                  )
                );
            }
            continue;
          }

          const [created] = await db
            .insert(quizzes)
            .values({
              slug: seed.slug,
              title: seed.title,
              description: seed.description,
              sourceLanguages: seed.sourceLanguages,
              isRanked: seed.isRanked,
              isApproved: true,
              isSeeded: true,
            })
            .onConflictDoNothing()
            .returning({ id: quizzes.id });

          if (!created) continue;

          await db.insert(questions).values(
            seed.questions.map((q) => ({
              quizId: created.id,
              questionNumber: q.questionNumber,
              category: q.category,
              language: q.language,
              timeLimitSec: q.timeLimitSec,
              correctIndex: q.correctIndex,
              prompt: q.prompt,
              options: q.options,
              explanation: q.explanation,
              ocrFlagged: false,
              needsReview: false,
              flags: [] as QuestionFlag[],
            }))
          );
        }
      } catch (error) {
        global._fffSeedPromise = undefined;
        console.error('Failed to seed quizzes:', error);
        throw new Error('Database initialization failed. Please try again.', { cause: error });
      }
    })();
  }
  await global._fffSeedPromise;
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string
) {
  try {
    const safeName = displayName?.trim() || email.split('@')[0] || 'Player';
    const [row] = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: safeName,
        preferredLang: 'en',
        avatarConfig: DEFAULT_AVATAR,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          updatedAt: new Date(),
        },
      })
      .returning();
    return row!;
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function findUserByEmail(email: string) {
  const normalized = email.trim().toLowerCase();
  const [row] = await db
    .select({
      id: users.id,
      uid: users.uid,
      email: users.email,
      displayName: users.displayName,
      passwordHash: users.passwordHash,
      role: users.role,
    })
    .from(users)
    .where(sql`lower(${users.email}) = ${normalized}`)
    .limit(1);
  return row ?? null;
}

export async function findUserById(id: number) {
  const [row] = await db
    .select({
      id: users.id,
      uid: users.uid,
      email: users.email,
      displayName: users.displayName,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return row ?? null;
}

export async function countUsersWithPassword(): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(users)
    .where(sql`${users.passwordHash} IS NOT NULL`);
  return row?.count ?? 0;
}

export async function createHostUser(params: {
  email: string;
  displayName: string;
  passwordHash: string;
}) {
  const normalizedEmail = params.email.trim().toLowerCase();
  const safeName = params.displayName.trim() || normalizedEmail.split('@')[0] || 'Host';
  const [row] = await db
    .insert(users)
    .values({
      uid: `host_${crypto.randomUUID()}`,
      email: normalizedEmail,
      displayName: safeName,
      passwordHash: params.passwordHash,
      role: 'host',
      preferredLang: 'en',
      avatarConfig: DEFAULT_AVATAR,
    })
    .returning({
      id: users.id,
      uid: users.uid,
      email: users.email,
      displayName: users.displayName,
      role: users.role,
    });
  return row!;
}

export async function claimInitialHostPassword(params: {
  userId: number;
  displayName?: string;
  passwordHash: string;
}) {
  const [row] = await db
    .update(users)
    .set({
      passwordHash: params.passwordHash,
      role: 'host',
      ...(params.displayName?.trim() ? { displayName: params.displayName.trim() } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(users.id, params.userId), isNull(users.passwordHash)))
    .returning({
      id: users.id,
      uid: users.uid,
      email: users.email,
      displayName: users.displayName,
      role: users.role,
    });
  return row ?? null;
}

export async function updateUserProfile(
  uid: string,
  updates: { displayName?: string; preferredLang?: LanguageCode; avatarConfig?: AvatarConfig }
) {
  try {
    const [row] = await db
      .update(users)
      .set({
        ...(updates.displayName ? { displayName: updates.displayName } : {}),
        ...(updates.preferredLang ? { preferredLang: updates.preferredLang } : {}),
        ...(updates.avatarConfig ? { avatarConfig: updates.avatarConfig } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.uid, uid))
      .returning();
    return row ?? null;
  } catch (error) {
    console.error('Database profile update failed:', error);
    throw new Error('Unable to update profile.', { cause: error });
  }
}

export async function listPublicQuizzes() {
  await ensureSeedQuizzes();
  try {
    const rows = await db
      .select({
        id: quizzes.id,
        slug: quizzes.slug,
        title: quizzes.title,
        description: quizzes.description,
        sourceLanguages: quizzes.sourceLanguages,
        isRanked: quizzes.isRanked,
        isApproved: quizzes.isApproved,
        isSeeded: quizzes.isSeeded,
        hostUserId: quizzes.hostUserId,
        createdAt: quizzes.createdAt,
        questionCount: sql<number>`count(${questions.id})::int`,
      })
      .from(quizzes)
      .leftJoin(questions, eq(questions.quizId, quizzes.id))
      .where(eq(quizzes.isApproved, true))
      .groupBy(quizzes.id)
      .orderBy(desc(quizzes.isSeeded), desc(quizzes.createdAt));
    return rows;
  } catch (error) {
    console.error('Failed to list public quizzes:', error);
    throw new Error('Failed to load quizzes.', { cause: error });
  }
}

export async function listHostQuizzes(hostUserId: number) {
  await ensureSeedQuizzes();
  try {
    const rows = await db
      .select({
        id: quizzes.id,
        slug: quizzes.slug,
        title: quizzes.title,
        description: quizzes.description,
        sourceLanguages: quizzes.sourceLanguages,
        isRanked: quizzes.isRanked,
        isApproved: quizzes.isApproved,
        isSeeded: quizzes.isSeeded,
        hostUserId: quizzes.hostUserId,
        createdAt: quizzes.createdAt,
        questionCount: sql<number>`count(${questions.id})::int`,
      })
      .from(quizzes)
      .leftJoin(questions, eq(questions.quizId, quizzes.id))
      .where(sql`${quizzes.hostUserId} = ${hostUserId} OR ${quizzes.isSeeded} = true`)
      .groupBy(quizzes.id)
      .orderBy(desc(quizzes.createdAt));
    return rows;
  } catch (error) {
    console.error('Failed to list host quizzes:', error);
    throw new Error('Failed to load your quizzes.', { cause: error });
  }
}

export async function getQuizWithQuestions(quizId: number) {
  try {
    const [quiz] = await db
      .select()
      .from(quizzes)
      .where(eq(quizzes.id, quizId))
      .limit(1);
    if (!quiz) return null;

    const qRows = await db
      .select()
      .from(questions)
      .where(eq(questions.quizId, quizId))
      .orderBy(questions.questionNumber);

    return { quiz, questions: qRows };
  } catch (error) {
    console.error('Failed to fetch quiz with questions:', error);
    throw new Error('Failed to load quiz details.', { cause: error });
  }
}

export interface CreateQuizInput {
  hostUserId: number;
  title: LocalizedText;
  description: LocalizedText;
  sourceLanguages: LanguageCode[];
  isRanked: boolean;
  isApproved: boolean;
  questions: Array<{
    questionNumber: number;
    category: string;
    language?: LanguageCode;
    timeLimitSec: number;
    correctIndex: number;
    prompt: LocalizedText;
    options: {
      en?: [string, string, string, string];
      ta?: [string, string, string, string];
    };
    explanation: LocalizedText;
    ocrFlagged: boolean;
    needsReview: boolean;
    flags: QuestionFlag[];
  }>;
}

export async function createQuizWithQuestions(input: CreateQuizInput) {
  try {
    const [created] = await db
      .insert(quizzes)
      .values({
        hostUserId: input.hostUserId,
        title: input.title,
        description: input.description,
        sourceLanguages: input.sourceLanguages,
        isRanked: input.isRanked,
        isApproved: input.isApproved,
        isSeeded: false,
      })
      .returning();

    if (!created) throw new Error('Quiz insert returned empty.');

    if (input.questions.length > 0) {
      await db.insert(questions).values(
        input.questions.map((q) => ({
          quizId: created.id,
          questionNumber: q.questionNumber,
          category: q.category,
          language: q.language ?? input.sourceLanguages[0] ?? 'en',
          timeLimitSec: q.timeLimitSec,
          correctIndex: q.correctIndex,
          prompt: q.prompt,
          options: q.options,
          explanation: q.explanation,
          ocrFlagged: q.ocrFlagged,
          needsReview: q.needsReview,
          flags: q.flags,
        }))
      );
    }

    return created;
  } catch (error) {
    console.error('Failed to create quiz:', error);
    throw new Error('Failed to save quiz to database.', { cause: error });
  }
}

export async function deleteQuizById(
  quizId: number,
  hostUserId: number
): Promise<{ status: 'deleted' | 'not_found' | 'forbidden' }> {
  try {
    const [existing] = await db
      .select({
        id: quizzes.id,
        hostUserId: quizzes.hostUserId,
        isSeeded: quizzes.isSeeded,
      })
      .from(quizzes)
      .where(eq(quizzes.id, quizId))
      .limit(1);

    if (!existing) {
      return { status: 'not_found' };
    }

    if (existing.isSeeded || existing.hostUserId !== hostUserId) {
      return { status: 'forbidden' };
    }

    await db.delete(quizzes).where(eq(quizzes.id, quizId));
    return { status: 'deleted' };
  } catch (error) {
    console.error('Failed to delete quiz:', error);
    throw new Error('Failed to delete quiz from database.', { cause: error });
  }
}

export async function recordGameRoom(params: {
  code: string;
  quizId: number;
  hostUserId: number | null;
  isRanked: boolean;
}): Promise<number | null> {
  try {
    const [inserted] = await db
      .insert(gameRooms)
      .values({
        code: params.code,
        quizId: params.quizId,
        hostUserId: params.hostUserId,
        isRanked: params.isRanked,
        status: 'lobby',
      })
      .onConflictDoNothing()
      .returning({ id: gameRooms.id });

    if (inserted) return inserted.id;

    const [existing] = await db
      .select({ id: gameRooms.id })
      .from(gameRooms)
      .where(eq(gameRooms.code, params.code))
      .limit(1);
    return existing?.id ?? null;
  } catch (error) {
    console.error('Failed to record game room:', error);
    return null;
  }
}

export async function recordRoomResponse(params: {
  roomId: number;
  questionId: number;
  questionNumber: number;
  playerId: string;
  userId: number | null;
  playerNickname: string;
  selectedIndex: number | null;
  isCorrect: boolean;
  status: 'answered' | 'unanswered';
  questionStartedAt: Date;
  answeredAt: Date | null;
  responseTimeMs: number | null;
  basePoints: number;
  speedBonus: number;
  points: number;
}): Promise<boolean> {
  try {
    const inserted = await db
      .insert(roomResponses)
      .values(params)
      .onConflictDoNothing({
        target: [roomResponses.roomId, roomResponses.questionId, roomResponses.playerId],
      })
      .returning({ id: roomResponses.id });
    return inserted.length > 0;
  } catch (error) {
    console.error('Failed to record room response:', error);
    return false;
  }
}

export async function recordUnansweredResponses(
  rows: Array<{
    roomId: number;
    questionId: number;
    questionNumber: number;
    playerId: string;
    userId: number | null;
    playerNickname: string;
    questionStartedAt: Date;
  }>
): Promise<void> {
  if (rows.length === 0) return;
  try {
    await db
      .insert(roomResponses)
      .values(
        rows.map((r) => ({
          ...r,
          selectedIndex: null,
          isCorrect: false,
          status: 'unanswered' as const,
          answeredAt: null,
          responseTimeMs: null,
          basePoints: 0,
          speedBonus: 0,
          points: 0,
        }))
      )
      .onConflictDoNothing({
        target: [roomResponses.roomId, roomResponses.questionId, roomResponses.playerId],
      });
  } catch (error) {
    console.error('Failed to record unanswered responses:', error);
  }
}

export async function getRoomResponsesForStandings(roomId: number, upToQuestionNumber: number) {
  try {
    return await db
      .select()
      .from(roomResponses)
      .where(
        and(
          eq(roomResponses.roomId, roomId),
          sql`${roomResponses.questionNumber} <= ${upToQuestionNumber}`
        )
      );
  } catch (error) {
    console.error('Failed to load room responses for standings:', error);
    return [];
  }
}

export async function getRoomIdByCode(code: string): Promise<number | null> {
  try {
    const [row] = await db
      .select({ id: gameRooms.id })
      .from(gameRooms)
      .where(eq(gameRooms.code, code.toUpperCase()))
      .limit(1);
    return row?.id ?? null;
  } catch (error) {
    console.error('Failed to fetch room id by code:', error);
    return null;
  }
}

export async function updateGameRoomStatus(
  code: string,
  status: string,
  playerCount: number,
  finished = false
) {
  try {
    await db
      .update(gameRooms)
      .set({
        status,
        playerCount,
        ...(finished ? { finishedAt: new Date() } : {}),
      })
      .where(eq(gameRooms.code, code));
  } catch (error) {
    console.error('Failed to update game room status:', error);
  }
}

export async function recordRankedAttempt(params: {
  quizId: number;
  userId: number;
  roomCode: string;
  nickname: string;
  language: LanguageCode;
  avatarConfig: AvatarConfig;
  score: number;
  correctCount: number;
  totalQuestions: number;
  avgResponseMs: number;
}): Promise<boolean> {
  try {
    // Enforce first-attempt-only per quiz via unique index (quiz_id, user_id)
    const inserted = await db
      .insert(rankedAttempts)
      .values(params)
      .onConflictDoNothing()
      .returning({ id: rankedAttempts.id });
    return inserted.length > 0;
  } catch (error) {
    console.error('Failed to record ranked attempt:', error);
    return false;
  }
}

export async function getLeaderboard(
  window: 'all' | 'weekly' | 'daily',
  currentUserId?: number
) {
  try {
    const now = new Date();
    let cutoff: Date | null = null;
    if (window === 'daily') {
      cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    } else if (window === 'weekly') {
      cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    const condition = cutoff ? gte(rankedAttempts.createdAt, cutoff) : undefined;

    const aggregated = await db
      .select({
        userId: rankedAttempts.userId,
        nickname: sql<string>`(array_agg(${rankedAttempts.nickname} ORDER BY ${rankedAttempts.createdAt} DESC))[1]`,
        language: sql<LanguageCode>`(array_agg(${rankedAttempts.language} ORDER BY ${rankedAttempts.createdAt} DESC))[1]`,
        avatarConfig: sql<AvatarConfig>`(array_agg(${rankedAttempts.avatarConfig} ORDER BY ${rankedAttempts.createdAt} DESC))[1]`,
        totalScore: sql<number>`sum(${rankedAttempts.score})::int`,
        correctCount: sql<number>`sum(${rankedAttempts.correctCount})::int`,
        totalQuestions: sql<number>`sum(${rankedAttempts.totalQuestions})::int`,
        avgResponseMs: sql<number>`round(avg(${rankedAttempts.avgResponseMs}))::int`,
        matchesPlayed: sql<number>`count(*)::int`,
      })
      .from(rankedAttempts)
      .where(condition)
      .groupBy(rankedAttempts.userId)
      .orderBy(
        desc(sql`sum(${rankedAttempts.score})`),
        sql`avg(${rankedAttempts.avgResponseMs}) ASC`
      )
      .limit(100);

    const rows = aggregated.map((entry, idx) => ({
      rank: idx + 1,
      ...entry,
    }));

    let myRank = currentUserId ? rows.find((r) => r.userId === currentUserId) ?? null : null;

    if (currentUserId && !myRank) {
      const [selfAgg] = await db
        .select({
          userId: rankedAttempts.userId,
          nickname: sql<string>`(array_agg(${rankedAttempts.nickname} ORDER BY ${rankedAttempts.createdAt} DESC))[1]`,
          language: sql<LanguageCode>`(array_agg(${rankedAttempts.language} ORDER BY ${rankedAttempts.createdAt} DESC))[1]`,
          avatarConfig: sql<AvatarConfig>`(array_agg(${rankedAttempts.avatarConfig} ORDER BY ${rankedAttempts.createdAt} DESC))[1]`,
          totalScore: sql<number>`sum(${rankedAttempts.score})::int`,
          correctCount: sql<number>`sum(${rankedAttempts.correctCount})::int`,
          totalQuestions: sql<number>`sum(${rankedAttempts.totalQuestions})::int`,
          avgResponseMs: sql<number>`round(avg(${rankedAttempts.avgResponseMs}))::int`,
          matchesPlayed: sql<number>`count(*)::int`,
        })
        .from(rankedAttempts)
        .where(
          cutoff
            ? and(eq(rankedAttempts.userId, currentUserId), gte(rankedAttempts.createdAt, cutoff))
            : eq(rankedAttempts.userId, currentUserId)
        )
        .groupBy(rankedAttempts.userId);

      if (selfAgg) {
        myRank = { rank: 101, ...selfAgg };
      }
    }

    return { rows, myRank };
  } catch (error) {
    console.error('Failed to query leaderboard:', error);
    throw new Error('Failed to load leaderboard.', { cause: error });
  }
}
