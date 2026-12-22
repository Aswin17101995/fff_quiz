import crypto from 'node:crypto';
import type {
  AvatarConfig,
  LanguageCode,
  LocalizedOptions,
  LocalizedText,
} from '@/src/db/schema.ts';
import {
  getQuizWithQuestions,
  recordGameRoom,
  recordRankedAttempt,
  updateGameRoomStatus,
} from '@/src/db/repository.ts';
import { calculateScore, sortStandings } from '@/src/lib/scoring.ts';

export const MAX_PLAYERS_PER_ROOM = 100;
const COUNTDOWN_MS = 3000;
const GRACE_NETWORK_MS = 300;
const ROOM_TTL_MS = 1000 * 60 * 60 * 3; // 3 hours idle TTL

export type RoomPhase =
  | 'lobby'
  | 'countdown'
  | 'question'
  | 'locked'
  | 'reveal'
  | 'standings'
  | 'podium'
  | 'ended';

export interface RoomQuestion {
  id: number;
  questionNumber: number;
  category: string;
  timeLimitSec: number;
  correctIndex: number;
  prompt: LocalizedText;
  options: LocalizedOptions;
  explanation: LocalizedText;
}

export interface RoomAnswerRecord {
  optionIndex: number;
  receivedAtMs: number;
  elapsedMs: number;
  isCorrect: boolean;
  basePoints: number;
  speedBonus: number;
  points: number;
}

export interface RoomPlayer {
  playerId: string;
  userId: number | null;
  nickname: string;
  language: LanguageCode;
  avatarConfig: AvatarConfig;
  score: number;
  previousRank: number;
  correctCount: number;
  totalResponseMs: number;
  streak: number;
  connected: boolean;
  joinedAtMs: number;
  lastSeenMs: number;
  answers: Record<number, RoomAnswerRecord>; // questionIndex -> record
}

export interface PublicPlayerSnapshot {
  playerId: string;
  nickname: string;
  language: LanguageCode;
  avatarConfig: AvatarConfig;
  score: number;
  rank: number;
  previousRank: number;
  correctCount: number;
  totalResponseMs: number;
  streak: number;
  connected: boolean;
  answeredCurrent: boolean;
}

export interface MissingTranslationWarning {
  questionNumber: number;
  missingLanguages: LanguageCode[];
}

export interface RoomSnapshot {
  code: string;
  quizId: number;
  quizTitle: LocalizedText;
  sourceLanguages: LanguageCode[];
  isRanked: boolean;
  phase: RoomPhase;
  serverNowMs: number;
  phaseStartedAtMs: number;
  phaseEndsAtMs: number | null;
  currentQuestionIndex: number;
  totalQuestions: number;
  playerCount: number;
  maxPlayers: number;
  answeredCount: number;
  missingTranslations: MissingTranslationWarning[];
  currentQuestion: {
    questionNumber: number;
    category: string;
    timeLimitSec: number;
    prompt: LocalizedText;
    options: LocalizedOptions;
    // STRICT SECURITY: omitted before 'reveal' phase
    correctIndex?: number;
    explanation?: LocalizedText;
    optionCounts?: [number, number, number, number];
  } | null;
  players: PublicPlayerSnapshot[];
  me: {
    playerId: string;
    isHost: boolean;
    isRankedEligible: boolean;
    nickname: string;
    language: LanguageCode;
    avatarConfig: AvatarConfig;
    score: number;
    rank: number;
    streak: number;
    myAnswer: RoomAnswerRecord | null;
  } | null;
  rankedRecorded?: boolean;
}

export interface LiveRoom {
  code: string;
  quizId: number;
  quizTitle: LocalizedText;
  sourceLanguages: LanguageCode[];
  quizApproved: boolean;
  quizIsRanked: boolean;
  hostUserId: number | null;
  hostSessionId: string;
  isRanked: boolean;
  phase: RoomPhase;
  phaseStartedAtMs: number;
  phaseEndsAtMs: number | null;
  currentQuestionIndex: number;
  questions: RoomQuestion[];
  players: Map<string, RoomPlayer>;
  missingTranslations: MissingTranslationWarning[];
  createdAtMs: number;
  updatedAtMs: number;
  rankedSaved: boolean;
  timer: NodeJS.Timeout | null;
  listeners: Set<(event: string, data: unknown) => void>;
}

declare global {
  var _fffRooms: Map<string, LiveRoom> | undefined;
}

function getRoomsMap(): Map<string, LiveRoom> {
  if (!global._fffRooms) {
    global._fffRooms = new Map();
  }
  return global._fffRooms;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  const rooms = getRoomsMap();
  for (let attempt = 0; attempt < 20; attempt++) {
    const bytes = crypto.randomBytes(6);
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 6);
}

function cleanupExpiredRooms(): void {
  const now = Date.now();
  const rooms = getRoomsMap();
  for (const [code, room] of rooms.entries()) {
    if (now - room.updatedAtMs > ROOM_TTL_MS && room.listeners.size === 0) {
      if (room.timer) clearTimeout(room.timer);
      rooms.delete(code);
    }
  }
}

function computeMissingTranslations(
  quizQuestions: RoomQuestion[],
  sourceLanguages: LanguageCode[]
): MissingTranslationWarning[] {
  const expected: LanguageCode[] = sourceLanguages.length > 0 ? sourceLanguages : ['en'];
  const warnings: MissingTranslationWarning[] = [];
  for (const q of quizQuestions) {
    const missing: LanguageCode[] = [];
    for (const lang of expected) {
      const hasPrompt = Boolean(q.prompt[lang]?.trim());
      const hasOpts = Boolean(q.options[lang]?.every((o) => o && o.trim().length > 0));
      if (!hasPrompt || !hasOpts) missing.push(lang);
    }
    if (missing.length > 0) {
      warnings.push({ questionNumber: q.questionNumber, missingLanguages: missing });
    }
  }
  return warnings;
}

function clearRoomTimer(room: LiveRoom): void {
  if (room.timer) {
    clearTimeout(room.timer);
    room.timer = null;
  }
}

function buildSortedPublicPlayers(room: LiveRoom): PublicPlayerSnapshot[] {
  const raw = Array.from(room.players.values());
  const sorted = sortStandings(raw);
  const qIdx = room.currentQuestionIndex;
  return sorted.map((p, idx) => ({
    playerId: p.playerId,
    nickname: p.nickname,
    language: p.language,
    avatarConfig: p.avatarConfig,
    score: p.score,
    rank: idx + 1,
    previousRank: p.previousRank || idx + 1,
    correctCount: p.correctCount,
    totalResponseMs: p.totalResponseMs,
    streak: p.streak,
    connected: p.connected,
    answeredCurrent: qIdx >= 0 ? Boolean(p.answers[qIdx]) : false,
  }));
}

export function buildRoomSnapshot(
  room: LiveRoom,
  viewerPlayerId: string | null,
  viewerIsHost: boolean
): RoomSnapshot {
  const now = Date.now();
  const qIdx = room.currentQuestionIndex;
  const q = qIdx >= 0 && qIdx < room.questions.length ? room.questions[qIdx] : null;
  const publicPlayers = buildSortedPublicPlayers(room);
  const revealOpen =
    room.phase === 'reveal' || room.phase === 'standings' || room.phase === 'podium' || room.phase === 'ended';

  let optionCounts: [number, number, number, number] | undefined;
  let answeredCount = 0;
  if (qIdx >= 0) {
    const counts: [number, number, number, number] = [0, 0, 0, 0];
    for (const p of room.players.values()) {
      const ans = p.answers[qIdx];
      if (ans) {
        answeredCount++;
        if (ans.optionIndex >= 0 && ans.optionIndex <= 3) {
          counts[ans.optionIndex]!++;
        }
      }
    }
    if (revealOpen || viewerIsHost) {
      optionCounts = counts;
    }
  }

  const meRaw = viewerPlayerId ? room.players.get(viewerPlayerId) : null;
  const mePublic = viewerPlayerId
    ? publicPlayers.find((p) => p.playerId === viewerPlayerId) ?? null
    : null;

  const myAnswerRaw = meRaw && qIdx >= 0 ? meRaw.answers[qIdx] ?? null : null;
  // Never expose correctness/points before reveal phase
  const myAnswerForClient: RoomAnswerRecord | null = myAnswerRaw
    ? revealOpen
      ? myAnswerRaw
      : {
          optionIndex: myAnswerRaw.optionIndex,
          receivedAtMs: myAnswerRaw.receivedAtMs,
          elapsedMs: myAnswerRaw.elapsedMs,
          isCorrect: false,
          basePoints: 0,
          speedBonus: 0,
          points: 0,
        }
    : null;

  const currentQuestion: RoomSnapshot['currentQuestion'] = q
    ? {
        questionNumber: q.questionNumber,
        category: q.category,
        timeLimitSec: q.timeLimitSec,
        prompt: q.prompt,
        options: q.options,
        ...(revealOpen
          ? {
              correctIndex: q.correctIndex,
              explanation: q.explanation,
              optionCounts,
            }
          : {}),
      }
    : null;

  return {
    code: room.code,
    quizId: room.quizId,
    quizTitle: room.quizTitle,
    sourceLanguages: room.sourceLanguages,
    isRanked: room.isRanked,
    phase: room.phase,
    serverNowMs: now,
    phaseStartedAtMs: room.phaseStartedAtMs,
    phaseEndsAtMs: room.phaseEndsAtMs,
    currentQuestionIndex: qIdx,
    totalQuestions: room.questions.length,
    playerCount: room.players.size,
    maxPlayers: MAX_PLAYERS_PER_ROOM,
    answeredCount,
    missingTranslations: room.missingTranslations,
    currentQuestion,
    players: publicPlayers,
    me: meRaw
      ? {
          playerId: meRaw.playerId,
          isHost: viewerIsHost,
          isRankedEligible:
            room.isRanked &&
            meRaw.userId !== null &&
            (room.hostUserId === null || meRaw.userId !== room.hostUserId),
          nickname: meRaw.nickname,
          language: meRaw.language,
          avatarConfig: meRaw.avatarConfig,
          score: meRaw.score,
          rank: mePublic?.rank ?? 1,
          streak: meRaw.streak,
          myAnswer: myAnswerForClient,
        }
      : viewerIsHost
        ? {
            playerId: room.hostSessionId,
            isHost: true,
            isRankedEligible: false,
            nickname: 'Host',
            language: 'en',
            avatarConfig: { face: 'cool', color: '#0F172A', accentColor: '#E2E8F0', accessory: 'crown' },
            score: 0,
            rank: 0,
            streak: 0,
            myAnswer: null,
          }
        : null,
    rankedRecorded: room.rankedSaved,
  };
}

function broadcastRoomEvent(room: LiveRoom, eventName: string, payload?: unknown): void {
  room.updatedAtMs = Date.now();
  for (const listener of room.listeners) {
    try {
      listener(eventName, payload ?? { serverNowMs: room.updatedAtMs, phase: room.phase });
    } catch {
      // Closed stream listener will clean itself up on abort
    }
  }
}

export function getRoom(code: string): LiveRoom | null {
  cleanupExpiredRooms();
  return getRoomsMap().get(code.toUpperCase()) ?? null;
}

export async function createLiveRoom(params: {
  quizId: number;
  hostUserId: number;
  hostSessionId: string;
  isRanked: boolean;
}): Promise<LiveRoom> {
  cleanupExpiredRooms();
  const data = await getQuizWithQuestions(params.quizId);
  if (!data || data.questions.length === 0) {
    throw new Error('Quiz not found or has no questions.');
  }
  if (!data.quiz.isApproved) {
    throw new Error('Quiz must be approved before hosting a live room.');
  }

  const code = generateRoomCode();
  const now = Date.now();
  const mappedQuestions: RoomQuestion[] = data.questions.map((q) => ({
    id: q.id,
    questionNumber: q.questionNumber,
    category: q.category,
    timeLimitSec: q.timeLimitSec,
    correctIndex: q.correctIndex,
    prompt: q.prompt,
    options: q.options,
    explanation: q.explanation,
  }));

  const isRanked = params.isRanked && data.quiz.isRanked && data.quiz.isApproved;
  const room: LiveRoom = {
    code,
    quizId: data.quiz.id,
    quizTitle: data.quiz.title,
    sourceLanguages: data.quiz.sourceLanguages,
    quizApproved: data.quiz.isApproved,
    quizIsRanked: data.quiz.isRanked,
    hostUserId: params.hostUserId,
    hostSessionId: params.hostSessionId,
    isRanked,
    phase: 'lobby',
    phaseStartedAtMs: now,
    phaseEndsAtMs: null,
    currentQuestionIndex: -1,
    questions: mappedQuestions,
    players: new Map(),
    missingTranslations: computeMissingTranslations(mappedQuestions, data.quiz.sourceLanguages),
    createdAtMs: now,
    updatedAtMs: now,
    rankedSaved: false,
    timer: null,
    listeners: new Set(),
  };

  getRoomsMap().set(code, room);
  await recordGameRoom({
    code,
    quizId: data.quiz.id,
    hostUserId: params.hostUserId,
    isRanked,
  });

  return room;
}

export function joinOrRejoinRoom(params: {
  room: LiveRoom;
  playerId: string;
  userId: number | null;
  nickname: string;
  language: LanguageCode;
  avatarConfig: AvatarConfig;
}): { player: RoomPlayer; rejoined: boolean } {
  const { room, playerId, userId, nickname, language, avatarConfig } = params;
  const now = Date.now();
  const existing = room.players.get(playerId);

  if (existing) {
    existing.connected = true;
    existing.lastSeenMs = now;
    existing.nickname = nickname || existing.nickname;
    existing.language = language;
    existing.avatarConfig = avatarConfig;
    if (userId !== null && existing.userId === null) existing.userId = userId;
    broadcastRoomEvent(room, 'state');
    return { player: existing, rejoined: true };
  }

  if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
    throw new Error('ROOM_FULL');
  }

  const player: RoomPlayer = {
    playerId,
    userId,
    nickname,
    language,
    avatarConfig,
    score: 0,
    previousRank: room.players.size + 1,
    correctCount: 0,
    totalResponseMs: 0,
    streak: 0,
    connected: true,
    joinedAtMs: now,
    lastSeenMs: now,
    answers: {},
  };

  room.players.set(playerId, player);
  updateGameRoomStatus(room.code, room.phase, room.players.size).catch(() => {});
  broadcastRoomEvent(room, 'state');
  return { player, rejoined: false };
}

export function updatePlayerProfileInRoom(params: {
  room: LiveRoom;
  playerId: string;
  language?: LanguageCode;
  avatarConfig?: AvatarConfig;
}): RoomPlayer | null {
  const player = params.room.players.get(params.playerId);
  if (!player) return null;
  if (params.language) player.language = params.language;
  if (params.avatarConfig) player.avatarConfig = params.avatarConfig;
  player.lastSeenMs = Date.now();
  broadcastRoomEvent(params.room, 'state');
  return player;
}

export function submitAnswer(params: {
  room: LiveRoom;
  playerId: string;
  optionIndex: number;
}): { ok: boolean; error?: 'NOT_IN_ROOM' | 'WRONG_PHASE' | 'ALREADY_ANSWERED' | 'LATE_ANSWER' } {
  const { room, playerId, optionIndex } = params;
  const receivedAtMs = Date.now();

  const player = room.players.get(playerId);
  if (!player) return { ok: false, error: 'NOT_IN_ROOM' };
  if (room.phase !== 'question' || room.currentQuestionIndex < 0) {
    return { ok: false, error: 'WRONG_PHASE' };
  }

  const qIdx = room.currentQuestionIndex;
  if (player.answers[qIdx]) {
    return { ok: false, error: 'ALREADY_ANSWERED' };
  }

  const deadline = (room.phaseEndsAtMs ?? receivedAtMs) + GRACE_NETWORK_MS;
  if (receivedAtMs > deadline) {
    return { ok: false, error: 'LATE_ANSWER' };
  }

  const q = room.questions[qIdx]!;
  const elapsedMs = Math.max(0, receivedAtMs - room.phaseStartedAtMs);
  const isCorrect = optionIndex === q.correctIndex;
  const scored = calculateScore(isCorrect, elapsedMs, q.timeLimitSec);

  player.answers[qIdx] = {
    optionIndex,
    receivedAtMs,
    elapsedMs: scored.elapsedMs,
    isCorrect: scored.isCorrect,
    basePoints: scored.basePoints,
    speedBonus: scored.speedBonus,
    points: scored.points,
  };
  player.lastSeenMs = receivedAtMs;

  // Broadcast live answer count without leaking correct answer
  let answeredCount = 0;
  for (const p of room.players.values()) {
    if (p.answers[qIdx]) answeredCount++;
  }
  broadcastRoomEvent(room, 'answer_progress', { answeredCount, totalPlayers: room.players.size });

  // Auto-lock early when all connected players have submitted
  const connectedPlayers = Array.from(room.players.values()).filter((p) => p.connected);
  if (connectedPlayers.length > 0 && connectedPlayers.every((p) => Boolean(p.answers[qIdx]))) {
    lockCurrentQuestion(room);
  }

  return { ok: true };
}

function finalizeCurrentQuestionScores(room: LiveRoom): void {
  const qIdx = room.currentQuestionIndex;
  if (qIdx < 0) return;

  // Snapshot previous ranks before applying scores for smooth rank-change animations
  const before = sortStandings(Array.from(room.players.values()));
  before.forEach((p, idx) => {
    p.previousRank = idx + 1;
  });

  const q = room.questions[qIdx];
  if (!q) return;

  for (const player of room.players.values()) {
    const rec = player.answers[qIdx];
    if (rec && rec.isCorrect) {
      player.score += rec.points;
      player.correctCount += 1;
      player.totalResponseMs += rec.elapsedMs;
      player.streak += 1;
    } else {
      player.streak = 0;
      if (rec) {
        player.totalResponseMs += rec.elapsedMs;
      } else {
        player.totalResponseMs += q.timeLimitSec * 1000;
      }
    }
  }
}

export function startQuestionCountdown(room: LiveRoom, questionIndex: number): void {
  clearRoomTimer(room);
  const now = Date.now();
  room.currentQuestionIndex = questionIndex;
  room.phase = 'countdown';
  room.phaseStartedAtMs = now;
  room.phaseEndsAtMs = now + COUNTDOWN_MS;
  updateGameRoomStatus(room.code, room.phase, room.players.size).catch(() => {});
  broadcastRoomEvent(room, 'state');

  room.timer = setTimeout(() => {
    startActiveQuestion(room);
  }, COUNTDOWN_MS);
}

export function startActiveQuestion(room: LiveRoom): void {
  clearRoomTimer(room);
  const q = room.questions[room.currentQuestionIndex];
  if (!q) {
    void moveToPodium(room);
    return;
  }

  const now = Date.now();
  const durationMs = q.timeLimitSec * 1000;
  room.phase = 'question';
  room.phaseStartedAtMs = now;
  room.phaseEndsAtMs = now + durationMs;
  updateGameRoomStatus(room.code, room.phase, room.players.size).catch(() => {});
  broadcastRoomEvent(room, 'state');

  room.timer = setTimeout(() => {
    lockCurrentQuestion(room);
  }, durationMs);
}

export function lockCurrentQuestion(room: LiveRoom): void {
  if (room.phase !== 'question') return;
  clearRoomTimer(room);
  const now = Date.now();
  room.phase = 'locked';
  room.phaseStartedAtMs = now;
  room.phaseEndsAtMs = now + 900;
  broadcastRoomEvent(room, 'state');

  room.timer = setTimeout(() => {
    revealCurrentQuestion(room);
  }, 900);
}

export function revealCurrentQuestion(room: LiveRoom): void {
  if (room.phase === 'reveal') return;
  clearRoomTimer(room);
  finalizeCurrentQuestionScores(room);
  const now = Date.now();
  room.phase = 'reveal';
  room.phaseStartedAtMs = now;
  room.phaseEndsAtMs = null;
  broadcastRoomEvent(room, 'state');
}

export function showStandings(room: LiveRoom): void {
  clearRoomTimer(room);
  const now = Date.now();
  room.phase = 'standings';
  room.phaseStartedAtMs = now;
  room.phaseEndsAtMs = null;
  broadcastRoomEvent(room, 'state');
}

export async function moveToPodium(room: LiveRoom): Promise<void> {
  clearRoomTimer(room);
  const now = Date.now();
  room.phase = 'podium';
  room.phaseStartedAtMs = now;
  room.phaseEndsAtMs = null;

  // Persist server-verified ranked scores to PostgreSQL (first attempt per quiz, exclude host)
  if (room.isRanked && room.quizApproved && room.quizIsRanked && !room.rankedSaved) {
    room.rankedSaved = true;
    const totalQuestions = room.questions.length;
    for (const player of room.players.values()) {
      if (player.userId === null) continue;
      if (room.hostUserId !== null && player.userId === room.hostUserId) continue;
      const answeredCount = Object.keys(player.answers).length;
      const avgResponseMs =
        answeredCount > 0 ? Math.round(player.totalResponseMs / Math.max(1, totalQuestions)) : 0;
      await recordRankedAttempt({
        quizId: room.quizId,
        userId: player.userId,
        roomCode: room.code,
        nickname: player.nickname,
        language: player.language,
        avatarConfig: player.avatarConfig,
        score: player.score,
        correctCount: player.correctCount,
        totalQuestions,
        avgResponseMs,
      });
    }
  }

  await updateGameRoomStatus(room.code, 'podium', room.players.size, true);
  broadcastRoomEvent(room, 'state');
}

export async function handleHostControl(
  room: LiveRoom,
  action: 'start' | 'lock' | 'reveal' | 'standings' | 'next' | 'podium' | 'end' | 'kick',
  targetPlayerId?: string
): Promise<void> {
  switch (action) {
    case 'start':
      if (room.phase === 'lobby') {
        startQuestionCountdown(room, 0);
      }
      break;
    case 'lock':
      lockCurrentQuestion(room);
      break;
    case 'reveal':
      if (room.phase === 'question' || room.phase === 'locked') {
        revealCurrentQuestion(room);
      }
      break;
    case 'standings':
      if (room.phase === 'reveal') {
        showStandings(room);
      }
      break;
    case 'next':
      if (room.currentQuestionIndex + 1 < room.questions.length) {
        startQuestionCountdown(room, room.currentQuestionIndex + 1);
      } else {
        await moveToPodium(room);
      }
      break;
    case 'podium':
      await moveToPodium(room);
      break;
    case 'kick':
      if (targetPlayerId) {
        room.players.delete(targetPlayerId);
        broadcastRoomEvent(room, 'kicked', { playerId: targetPlayerId });
        broadcastRoomEvent(room, 'state');
      }
      break;
    case 'end':
      clearRoomTimer(room);
      room.phase = 'ended';
      room.phaseStartedAtMs = Date.now();
      room.phaseEndsAtMs = null;
      await updateGameRoomStatus(room.code, 'ended', room.players.size, true);
      broadcastRoomEvent(room, 'state');
      break;
  }
}

export function markPlayerConnection(room: LiveRoom, playerId: string | null, connected: boolean): void {
  if (!playerId) return;
  const player = room.players.get(playerId);
  if (!player) return;
  player.connected = connected;
  player.lastSeenMs = Date.now();
  broadcastRoomEvent(room, 'state');
}

export function getActiveRoomsSummary() {
  cleanupExpiredRooms();
  return Array.from(getRoomsMap().values())
    .filter((r) => r.phase !== 'ended')
    .map((r) => ({
      code: r.code,
      quizTitle: r.quizTitle,
      playerCount: r.players.size,
      maxPlayers: MAX_PLAYERS_PER_ROOM,
      phase: r.phase,
      isRanked: r.isRanked,
      sourceLanguages: r.sourceLanguages,
    }));
}
