'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch } from '@/src/lib/api-client';
import { DEFAULT_AVATAR } from '@/src/lib/avatars';
import { getDictionary, type Dictionary } from '@/src/lib/i18n';
import type { AvatarConfig, LanguageCode } from '@/src/db/schema';

export interface AppUser {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  role: 'player' | 'host';
}

interface AuthResult {
  ok: boolean;
  error?: string;
  code?: string;
}

interface AppContextValue {
  lang: LanguageCode;
  setLang: (lang: LanguageCode) => void;
  t: Dictionary;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  muted: boolean;
  toggleMute: () => void;
  nickname: string;
  setNickname: (name: string) => void;
  avatar: AvatarConfig;
  setAvatar: (config: AvatarConfig) => void;
  user: AppUser | null;
  authLoading: boolean;
  needsInitialSetup: boolean;
  authError: string;
  clearAuthError: () => void;
  signInWithEmail: (email: string, password: string) => Promise<AuthResult>;
  registerWithEmail: (email: string, password: string, displayName?: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  saveProfileToServer: (updates: {
    displayName?: string;
    preferredLang?: LanguageCode;
    avatarConfig?: AvatarConfig;
  }) => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [muted, setMuted] = useState(false);
  const [nickname, setNicknameState] = useState('');
  const [avatar, setAvatarState] = useState<AvatarConfig>(DEFAULT_AVATAR);
  const [user, setUser] = useState<AppUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [needsInitialSetup, setNeedsInitialSetup] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const savedLang = window.localStorage.getItem('fff_lang') as LanguageCode | null;
        if (savedLang === 'en' || savedLang === 'ta' || savedLang === 'hi') {
          setLangState(savedLang);
          document.documentElement.lang = savedLang;
        }

        const savedTheme = window.localStorage.getItem('fff_theme');
        const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
        const initialTheme: 'light' | 'dark' =
          savedTheme === 'dark' || savedTheme === 'light'
            ? savedTheme
            : prefersDark
              ? 'dark'
              : 'light';
        setTheme(initialTheme);
        document.documentElement.classList.toggle('dark', initialTheme === 'dark');

        const savedMuted = window.localStorage.getItem('fff_muted');
        if (savedMuted === 'true') setMuted(true);

        const savedNick = window.localStorage.getItem('fff_nickname');
        if (savedNick) setNicknameState(savedNick);

        const savedAvatar = window.localStorage.getItem('fff_avatar');
        if (savedAvatar) {
          const parsed = JSON.parse(savedAvatar) as AvatarConfig;
          if (parsed && parsed.color && parsed.face) {
            setAvatarState(parsed);
          }
        }
      } catch {
        // ignore storage issues
      }
    });
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/host/session', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!res.ok) {
        setUser(null);
        return;
      }
      const data = (await res.json()) as {
        user?: AppUser | null;
        needsInitialSetup?: boolean;
      };
      const nextUser = data.user ?? null;
      setUser(nextUser);
      setNeedsInitialSetup(Boolean(data.needsInitialSetup));
      if (nextUser?.displayName && !window.localStorage.getItem('fff_nickname')) {
        setNicknameState(nextUser.displayName);
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/host/session', {
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          setUser(null);
          return;
        }
        const data = (await res.json()) as {
          user?: AppUser | null;
          needsInitialSetup?: boolean;
        };
        if (!active) return;
        const nextUser = data.user ?? null;
        setUser(nextUser);
        setNeedsInitialSetup(Boolean(data.needsInitialSetup));
        if (nextUser?.displayName && !window.localStorage.getItem('fff_nickname')) {
          setNicknameState(nextUser.displayName);
        }
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const setLang = useCallback((nextLang: LanguageCode) => {
    setLangState(nextLang);
    if (typeof document !== 'undefined') document.documentElement.lang = nextLang;
    try {
      window.localStorage.setItem('fff_lang', nextLang);
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      document.documentElement.classList.toggle('dark', next === 'dark');
      try {
        window.localStorage.setItem('fff_theme', next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('fff_muted', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const setNickname = useCallback((name: string) => {
    setNicknameState(name);
    try {
      window.localStorage.setItem('fff_nickname', name);
    } catch {
      // ignore
    }
  }, []);

  const setAvatar = useCallback((config: AvatarConfig) => {
    setAvatarState(config);
    try {
      window.localStorage.setItem('fff_avatar', JSON.stringify(config));
    } catch {
      // ignore
    }
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError('');
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    setAuthError('');
    try {
      const res = await apiFetch('/api/auth/host/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        user?: AppUser;
        error?: string;
        code?: string;
      };
      if (!res.ok || !data.user) {
        const msg = data.error || 'Invalid email or password.';
        setAuthError(msg);
        return { ok: false, error: msg, code: data.code };
      }
      setUser(data.user);
      setNeedsInitialSetup(false);
      return { ok: true };
    } catch {
      const msg = 'Unable to reach the server. Please try again.';
      setAuthError(msg);
      return { ok: false, error: msg };
    }
  }, []);

  const registerWithEmail = useCallback(
    async (email: string, password: string, displayName?: string): Promise<AuthResult> => {
      setAuthError('');
      try {
        const res = await apiFetch('/api/auth/host/register', {
          method: 'POST',
          body: JSON.stringify({ email, password, displayName }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          user?: AppUser;
          error?: string;
        };
        if (!res.ok || !data.user) {
          const msg = data.error || 'Unable to create account.';
          setAuthError(msg);
          return { ok: false, error: msg };
        }
        setUser(data.user);
        setNeedsInitialSetup(false);
        return { ok: true };
      } catch {
        const msg = 'Unable to reach the server. Please try again.';
        setAuthError(msg);
        return { ok: false, error: msg };
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    setAuthError('');
    try {
      await apiFetch('/api/auth/host/logout', { method: 'POST' });
    } catch {
      // ignore network failure during sign out
    } finally {
      setUser(null);
    }
  }, []);

  const saveProfileToServer = useCallback(
    async (updates: {
      displayName?: string;
      preferredLang?: LanguageCode;
      avatarConfig?: AvatarConfig;
    }) => {
      if (!user) return false;
      try {
        const res = await apiFetch('/api/user/profile', {
          method: 'PATCH',
          body: JSON.stringify(updates),
        });
        return res.ok;
      } catch {
        return false;
      }
    },
    [user]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      lang,
      setLang,
      t: getDictionary(lang),
      theme,
      toggleTheme,
      muted,
      toggleMute,
      nickname,
      setNickname,
      avatar,
      setAvatar,
      user,
      authLoading,
      needsInitialSetup,
      authError,
      clearAuthError,
      signInWithEmail,
      registerWithEmail,
      signOut,
      refreshSession,
      saveProfileToServer,
    }),
    [
      lang,
      setLang,
      theme,
      toggleTheme,
      muted,
      toggleMute,
      nickname,
      setNickname,
      avatar,
      setAvatar,
      user,
      authLoading,
      needsInitialSetup,
      authError,
      clearAuthError,
      signInWithEmail,
      registerWithEmail,
      signOut,
      refreshSession,
      saveProfileToServer,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
