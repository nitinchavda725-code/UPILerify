import { NextRequest, NextResponse } from 'next/server';
import { orderManager } from '@/lib/engine/orderManager';
import { pollingDaemon } from '@/lib/imap/pollingDaemon';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { orderId, utr } = body;

    if (!orderId || !utr) {
      return NextResponse.json(
        { success: false, error: 'Both orderId and 12-digit UTR are required.' },
        { status: 400 }
      );
    }

    const result = await orderManager.verifyByManualUtr(orderId, utr);

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.message }, { status: 400 });
    }

    // A customer may submit their UTR just after the bank email arrives but
    // before the next background tick. Reconcile once immediately; this never
    // trusts the UTR itself and still requires a validated bank alert.
    const sync = await pollingDaemon.syncOnce();
    const reconciledOrder = await orderManager.getOrder(orderId);

    return NextResponse.json({
      success: true,
      message: reconciledOrder?.status === 'VERIFIED'
        ? 'Payment verified from the authenticated bank alert.'
        : result.message,
      status: reconciledOrder?.status || result.status,
      order: reconciledOrder || result.order,
      reconciled: sync?.matchedOrderIds.includes(orderId) || false,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
