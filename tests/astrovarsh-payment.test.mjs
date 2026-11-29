import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseUPIEmail } from '../lib/parser/multiBankParser.ts';
import { OrderMatcher } from '../lib/engine/orderMatcher.ts';

test('synthetic incoming Axis credit matches expected order', () => {
  const now = Date.now();
  const alert = parseUPIEmail('Axis Bank UPI credit alert', 'Your account credited with INR 500.01. UPI Reference Number: 123456789012. Note: ORD-DEMO', now, 'Axis Bank');
  assert.equal(alert.bank, 'Axis Bank');
  assert.equal(alert.isValid, true);
  assert.equal(alert.amount, 500.01);
  const order = { id: 'demo', merchantUpiId: 'demo@upi', merchantName: 'Demo', baseAmount: 500, expectedAmount: 500.01, refNote: 'ORD-DEMO', status: 'PENDING', createdAt: now - 1000, expiresAt: now + 600000 };
  assert.equal(OrderMatcher.matchAlert(alert, [order]).matched, true);
});
