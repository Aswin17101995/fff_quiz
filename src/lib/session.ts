import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const PLAYER_COOKIE_NAME = 'fff_session';
export const HOST_COOKIE_NAME = 'fff_host_session';
const HOST_SESSION_TTL_SEC = 60 * 60 * 4; // 4 hours

declare global {
  var _fffSessionSecret: string | undefined;
}

function getSessionSecret(): string {
  const configured = process.env['SESSION_SECRET'];
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!global._fffSessionSecret) {
    global._fffSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return global._fffSessionSecret;
}

function signPayload(payload: object): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyPayload<T>(token: string | undefined): T | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

export interface SignedPlayerSession {
  playerId: string;
  roomCode?: string;
  iat: number;
}

export interface SignedHostSession {
  userId: number;
  uid: string;
  email: string;
  iat: number;
  exp: number;
}

export function signSessionToken(payload: SignedPlayerSession): string {
  return signPayload(payload);
}

export function verifySessionToken(token: string | undefined): SignedPlayerSession | null {
  const parsed = verifyPayload<SignedPlayerSession>(token);
  if (!parsed?.playerId || typeof parsed.playerId !== 'string') return null;
  return parsed;
}

export function signHostSessionToken(payload: {
  userId: number;
  uid: string;
  email: string;
}): string {
  const now = Date.now();
  return signPayload({
    ...payload,
    iat: now,
    exp: now + HOST_SESSION_TTL_SEC * 1000,
  } satisfies SignedHostSession);
}

export function verifyHostSessionToken(token: string | undefined): SignedHostSession | null {
  const parsed = verifyPayload<SignedHostSession>(token);
  if (!parsed) return null;
  if (typeof parsed.userId !== 'number' || !Number.isInteger(parsed.userId)) return null;
  if (!parsed.uid || typeof parsed.uid !== 'string') return null;
  if (!parsed.email || typeof parsed.email !== 'string') return null;
  if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
  return parsed;
}

export async function getPlayerSessionFromCookies(): Promise<SignedPlayerSession | null> {
  const store = await cookies();
  const raw = store.get(PLAYER_COOKIE_NAME)?.value;
  return verifySessionToken(raw);
}

export async function getHostSessionFromCookies(): Promise<SignedHostSession | null> {
  const store = await cookies();
  const raw = store.get(HOST_COOKIE_NAME)?.value;
  return verifyHostSessionToken(raw);
}

export function isHttpsRequest(req?: Request): boolean {
  if (!req) return true;
  const proto = req.headers.get('x-forwarded-proto');
  if (proto) {
    return proto.split(',')[0]!.trim().toLowerCase() === 'https';
  }
  try {
    return new URL(req.url).protocol === 'https:';
  } catch {
    return true;
  }
}

export function buildSessionCookieHeader(session: SignedPlayerSession, req?: Request): string {
  const token = signSessionToken(session);
  const maxAge = 60 * 60 * 24 * 7; // 7 days
  if (isHttpsRequest(req)) {
    return `${PLAYER_COOKIE_NAME}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=None; Partitioned`;
  }
  return `${PLAYER_COOKIE_NAME}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax`;
}

export function buildHostSessionCookieHeader(
  payload: { userId: number; uid: string; email: string },
  req?: Request
): string {
  const token = signHostSessionToken(payload);
  // Session-only cookie (omitting Max-Age/Expires) + server-side exp so closing browser requires re-login
  if (isHttpsRequest(req)) {
    return `${HOST_COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned`;
  }
  return `${HOST_COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax`;
}

export function buildClearHostSessionCookieHeader(req?: Request): string {
  if (isHttpsRequest(req)) {
    return `${HOST_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`;
  }
  return `${HOST_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`;
}

export function verifyCsrfRequest(req: Request): boolean {
  const customHeader = req.headers.get('x-requested-with');
  if (customHeader === 'FFF') {
    return true;
  }
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  if (!origin || !host) {
    // Allow non-browser test scripts only when there is no Origin header and no cookies
    const cookie = req.headers.get('cookie');
    return !cookie;
  }
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export function newPlayerId(): string {
  return `p_${crypto.randomBytes(12).toString('hex')}`;
}
