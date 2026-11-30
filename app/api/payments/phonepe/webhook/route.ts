import { NextRequest, NextResponse } from 'next/server';
import { reconcilePhonePeOrder, validatePhonePeCallback } from '@/lib/payments/phonepe';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const authorization = request.headers.get('authorization') || '';
  if (!authorization || !rawBody) return NextResponse.json({ error: 'Invalid callback' }, { status: 400 });
  try {
    const callback = validatePhonePeCallback(authorization, rawBody);
    const merchantOrderId = callback.payload.merchantOrderId;
    if (!merchantOrderId) return NextResponse.json({ error: 'Callback missing merchant order ID' }, { status: 400 });
    // Never fulfil from a redirect or callback payload alone: PhonePe's order-status API is authoritative.
    const result = await reconcilePhonePeOrder(merchantOrderId);
    return NextResponse.json({ received: true, ...result });
  } catch (error) {
    console.error('[PhonePe webhook] rejected callback', error);
    return NextResponse.json({ error: 'Callback rejected' }, { status: 401 });
  }
}
