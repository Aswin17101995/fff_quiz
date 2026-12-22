import { NextResponse } from 'next/server';
import { z } from 'zod';
import { verifySessionUser } from '@/src/lib/auth-server.ts';
import { findUserById, updateUserProfile } from '@/src/db/repository.ts';
import { checkNickname } from '@/src/lib/profanity.ts';
import { verifyCsrfRequest } from '@/src/lib/session.ts';

const AvatarSchema = z.object({
  presetId: z.string().optional(),
  face: z.enum(['smile', 'cool', 'excited', 'calm', 'wink', 'smart', 'star', 'cheer']),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  accessory: z.enum(['none', 'crown', 'headphones', 'glasses', 'hat', 'visor', 'tilak', 'bow']),
});

const PatchProfileSchema = z.object({
  displayName: z.string().min(2).max(24).optional(),
  preferredLang: z.enum(['en', 'ta', 'hi']).optional(),
  avatarConfig: AvatarSchema.optional(),
});

export async function GET() {
  const sessionUser = await verifySessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const user = await findUserById(sessionUser.id);
    if (!user) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }
    return NextResponse.json({ user });
  } catch (error) {
    console.error('GET /api/user/profile error:', error);
    return NextResponse.json({ error: 'Failed to load profile.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  if (!verifyCsrfRequest(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }
  const sessionUser = await verifySessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: 'Sign in to save your profile.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = PatchProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid profile data.' }, { status: 400 });
  }

  let safeDisplayName: string | undefined;
  if (parsed.data.displayName) {
    const nick = checkNickname(parsed.data.displayName);
    if (!nick.valid) {
      return NextResponse.json({ error: 'Please pick a respectful nickname.' }, { status: 400 });
    }
    safeDisplayName = nick.sanitized;
  }

  try {
    const updated = await updateUserProfile(sessionUser.uid, {
      displayName: safeDisplayName,
      preferredLang: parsed.data.preferredLang,
      avatarConfig: parsed.data.avatarConfig,
    });
    if (!updated) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }
    return NextResponse.json({
      user: {
        id: updated.id,
        uid: updated.uid,
        email: updated.email,
        displayName: updated.displayName,
        role: updated.role,
        preferredLang: updated.preferredLang,
        avatarConfig: updated.avatarConfig,
      },
    });
  } catch (error) {
    console.error('PATCH /api/user/profile error:', error);
    return NextResponse.json({ error: 'Unable to save profile.' }, { status: 500 });
  }
}
