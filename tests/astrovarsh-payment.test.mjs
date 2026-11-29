import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseUPIEmail } from '../lib/parser/multiBankParser.ts';
import { validateEmailSource } from '../lib/security/emailAuthValidator.ts';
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

test('Axis current credit format extracts currency, masked account and UPI reference', () => {
  const alert = parseUPIEmail(
    'INR 1.00 was credited to your A/c.',
    'Amount Credited: INR 1.00\nAccount Number: XX0000\nDate & Time: 01-01-26, 10:00:00 IST\nTransaction Info: UPI/P2A/123456789012/DEMO/BANK/UPI',
    Date.now(),
    'Axis Bank'
  );
  assert.equal(alert.isValid, true);
  assert.equal(alert.amount, 1);
  assert.equal(alert.utr, '123456789012');
  assert.equal(alert.accountEnding, '0000');
});

test('Axis transactional sender requires aligned mailbox authentication', () => {
  const headers = new Map([
    ['authentication-results', 'mx.google.com; dkim=pass header.d=axis.bank.in; dmarc=pass header.from=axis.bank.in']
  ]);
  const result = validateEmailSource('alerts@axis.bank.in', headers);
  assert.equal(result.valid, true);
  assert.equal(result.detectedBank, 'Axis Bank');
  assert.equal(validateEmailSource('alerts@axis.bank.in', new Map()).valid, false);
});
