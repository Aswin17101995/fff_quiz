import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export type LanguageCode = 'en' | 'ta' | 'hi';

export interface AvatarConfig {
  presetId?: string;
  face: 'smile' | 'cool' | 'excited' | 'calm' | 'wink' | 'smart' | 'star' | 'cheer';
  color: string;
  accentColor: string;
  accessory: 'none' | 'crown' | 'headphones' | 'glasses' | 'hat' | 'visor' | 'tilak' | 'bow';
}

export interface LocalizedText {
  en?: string;
  ta?: string;
  hi?: string;
}

export interface LocalizedOptions {
  en?: [string, string, string, string];
  ta?: [string, string, string, string];
  hi?: [string, string, string, string];
}

export interface QuestionFlag {
  code:
    | 'missing_answer'
    | 'duplicate'
    | 'unreadable'
    | 'ocr_review'
    | 'answer_mismatch'
    | 'count_mismatch'
    | 'missing_translation';
  lang?: LanguageCode;
  message: string;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull(),
  passwordHash: text('password_hash'),
  role: text('role').$type<'player' | 'host'>().notNull().default('player'),
  preferredLang: text('preferred_lang').$type<LanguageCode>().notNull().default('en'),
  avatarConfig: jsonb('avatar_config').$type<AvatarConfig>().notNull().default({
    face: 'smile',
    color: '#2563EB',
    accentColor: '#DBEAFE',
    accessory: 'none',
  }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const quizzes = pgTable('quizzes', {
  id: serial('id').primaryKey(),
  slug: text('slug').unique(),
  hostUserId: integer('host_user_id')
    .references(() => users.id, { onDelete: 'set null' }),
  title: jsonb('title').$type<LocalizedText>().notNull(),
  description: jsonb('description').$type<LocalizedText>().notNull(),
  sourceLanguages: jsonb('source_languages').$type<LanguageCode[]>().notNull().default(['en']),
  isRanked: boolean('is_ranked').notNull().default(false),
  isApproved: boolean('is_approved').notNull().default(false),
  isSeeded: boolean('is_seeded').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const questions = pgTable(
  'questions',
  {
    id: serial('id').primaryKey(),
    quizId: integer('quiz_id')
      .references(() => quizzes.id, { onDelete: 'cascade' })
      .notNull(),
    questionNumber: integer('question_number').notNull(),
    category: text('category').notNull().default('General'),
    timeLimitSec: integer('time_limit_sec').notNull().default(15),
    correctIndex: integer('correct_index').notNull(), // 0=A, 1=B, 2=C, 3=D
    prompt: jsonb('prompt').$type<LocalizedText>().notNull(),
    options: jsonb('options').$type<LocalizedOptions>().notNull(),
    explanation: jsonb('explanation').$type<LocalizedText>().notNull().default({}),
    ocrFlagged: boolean('ocr_flagged').notNull().default(false),
    needsReview: boolean('needs_review').notNull().default(false),
    flags: jsonb('flags').$type<QuestionFlag[]>().notNull().default([]),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('questions_quiz_idx').on(table.quizId),
  ]
);

export const gameRooms = pgTable('game_rooms', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  quizId: integer('quiz_id')
    .references(() => quizzes.id, { onDelete: 'cascade' })
    .notNull(),
  hostUserId: integer('host_user_id')
    .references(() => users.id, { onDelete: 'set null' }),
  isRanked: boolean('is_ranked').notNull().default(false),
  status: text('status').notNull().default('lobby'),
  playerCount: integer('player_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  finishedAt: timestamp('finished_at'),
});

export const rankedAttempts = pgTable(
  'ranked_attempts',
  {
    id: serial('id').primaryKey(),
    quizId: integer('quiz_id')
      .references(() => quizzes.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    roomCode: text('room_code').notNull(),
    nickname: text('nickname').notNull(),
    language: text('language').$type<LanguageCode>().notNull().default('en'),
    avatarConfig: jsonb('avatar_config').$type<AvatarConfig>().notNull(),
    score: integer('score').notNull(),
    correctCount: integer('correct_count').notNull(),
    totalQuestions: integer('total_questions').notNull(),
    avgResponseMs: integer('avg_response_ms').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('ranked_attempts_quiz_user_uidx').on(table.quizId, table.userId),
    index('ranked_attempts_created_idx').on(table.createdAt),
    index('ranked_attempts_score_idx').on(table.score),
  ]
);

export const usersRelations = relations(users, ({ many }) => ({
  quizzes: many(quizzes),
  rankedAttempts: many(rankedAttempts),
}));

export const quizzesRelations = relations(quizzes, ({ one, many }) => ({
  host: one(users, {
    fields: [quizzes.hostUserId],
    references: [users.id],
  }),
  questions: many(questions),
  rooms: many(gameRooms),
  rankedAttempts: many(rankedAttempts),
}));

export const questionsRelations = relations(questions, ({ one }) => ({
  quiz: one(quizzes, {
    fields: [questions.quizId],
    references: [quizzes.id],
  }),
}));
