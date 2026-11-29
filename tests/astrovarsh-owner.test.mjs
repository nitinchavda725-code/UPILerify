import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createAstrovarshOwnerSession,
  isValidAstrovarshOwnerSession,
  isValidAstrovarshOwnerToken,
} from '../lib/security/astrovarshOwner.ts';

test('AstroVarsh owner access requires a distinct configured token and signed session', () => {
  const previousOwnerToken = process.env.ASTROVARSH_OWNER_TOKEN;
  const previousWebhookSecret = process.env.WEBHOOK_SECRET;
  process.env.ASTROVARSH_OWNER_TOKEN = 'a'.repeat(64);
  process.env.WEBHOOK_SECRET = 'b'.repeat(64);

  try {
    assert.equal(isValidAstrovarshOwnerToken('a'.repeat(64)), true);
    assert.equal(isValidAstrovarshOwnerToken('wrong-token'), false);
    const session = createAstrovarshOwnerSession();
    assert.ok(session);
    assert.equal(isValidAstrovarshOwnerSession(session), true);
    assert.equal(isValidAstrovarshOwnerSession(`${session}x`), false);
  } finally {
    if (previousOwnerToken === undefined) delete process.env.ASTROVARSH_OWNER_TOKEN;
    else process.env.ASTROVARSH_OWNER_TOKEN = previousOwnerToken;
    if (previousWebhookSecret === undefined) delete process.env.WEBHOOK_SECRET;
    else process.env.WEBHOOK_SECRET = previousWebhookSecret;
  }
});
