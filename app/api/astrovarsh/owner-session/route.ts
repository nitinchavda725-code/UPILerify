import { NextRequest, NextResponse } from 'next/server';
import { rateLimiters } from '@/lib/security/rateLimiter';
import {
  createAstrovarshOwnerSession,
  isValidAstrovarshOwnerSession,
  isValidAstrovarshOwnerToken,
} from '@/lib/security/astrovarshOwner';

export const runtime = 'nodejs';

const COOKIE = 'astrovarsh_owner';
const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: process.env.NEXT_PUBLIC_APP_URL?.startsWith('https://') || false,
  path: '/',
  maxAge: 60 * 60,
};

function hasExpectedOrigin(req: NextRequest): boolean {
  return req.headers.get('origin') === new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').origin;
}

function clientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown';
}

export async function GET(req: NextRequest) {
  return NextResponse.json({ authorized: isValidAstrovarshOwnerSession(req.cookies.get(COOKIE)?.value || '') });
}

export async function POST(req: NextRequest) {
  if (!hasExpectedOrigin(req)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  const limit = rateLimiters.astrovarshOwner.check(`astrovarsh-owner|${clientIp(req)}`);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
  }

  let token = '';
  try {
    token = String((await req.json()).token || '');
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const session = createAstrovarshOwnerSession();
  if (!session || !isValidAstrovarshOwnerToken(token)) {
    return NextResponse.json({ error: 'Owner authentication failed' }, { status: 401 });
  }

  const res = NextResponse.json({ authorized: true });
  res.cookies.set(COOKIE, session, cookieOptions);
  return res;
}

export async function DELETE(req: NextRequest) {
  if (!hasExpectedOrigin(req)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  const res = NextResponse.json({ authorized: false });
  res.cookies.set(COOKIE, '', { ...cookieOptions, maxAge: 0 });
  return res;
}
