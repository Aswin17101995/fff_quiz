import { findUserById } from '@/src/db/repository.ts';
import { getHostSessionFromCookies } from './session.ts';

export interface AuthUserIdentity {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  role: 'player' | 'host';
}

export function isLocalHostname(rawHost: string | null): boolean {
  if (!rawHost) return false;
  const host = rawHost.split(',')[0]!.trim().toLowerCase();
  const hostname = host.startsWith('[')
    ? host.slice(1, host.indexOf(']'))
    : host.split(':')[0] ?? '';

  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
    return true;
  }
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
  return false;
}

export async function verifySessionUser(): Promise<AuthUserIdentity | null> {
  const session = await getHostSessionFromCookies();
  if (!session) return null;

  try {
    const dbUser = await findUserById(session.userId);
    if (!dbUser || dbUser.uid !== session.uid) {
      return null;
    }
    return {
      id: dbUser.id,
      uid: dbUser.uid,
      email: dbUser.email,
      displayName: dbUser.displayName,
      role: dbUser.role,
    };
  } catch (error) {
    console.error('Error verifying session user against database:', error);
    return null;
  }
}

export async function verifyHostRequest(): Promise<AuthUserIdentity | null> {
  return verifySessionUser();
}
