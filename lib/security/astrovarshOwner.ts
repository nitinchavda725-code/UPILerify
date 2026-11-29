import { createHmac, timingSafeEqual } from 'node:crypto';

const SESSION_PURPOSE = 'astrovarsh-owner-session-v1';

function equalSecrets(provided: string, expected: string): boolean {
  const providedHash = createHmac('sha256', 'astrovarsh-owner-compare').update(provided).digest();
  const expectedHash = createHmac('sha256', 'astrovarsh-owner-compare').update(expected).digest();
  return timingSafeEqual(providedHash, expectedHash);
}

export function isValidAstrovarshOwnerToken(token: string): boolean {
  const expected = process.env.ASTROVARSH_OWNER_TOKEN || '';
  return expected.length >= 32 && token.length > 0 && equalSecrets(token, expected);
}

export function createAstrovarshOwnerSession(): string | null {
  const signingSecret = process.env.WEBHOOK_SECRET || '';
  if (signingSecret.length < 32) return null;
  return createHmac('sha256', signingSecret).update(SESSION_PURPOSE).digest('hex');
}

export function isValidAstrovarshOwnerSession(token: string): boolean {
  const expected = createAstrovarshOwnerSession();
  return !!expected && token.length === expected.length && timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}
