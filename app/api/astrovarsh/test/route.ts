import { NextRequest, NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { orderManager } from '@/lib/engine/orderManager';
import { isValidAstrovarshOwnerSession } from '@/lib/security/astrovarshOwner';
import { isPhonePeConfigured, startPhonePeCheckout } from '@/lib/payments/phonepe';

export const runtime = 'nodejs';
const enabled = () => process.env.ASTROVARSH_TEST_ENABLED === 'true' && (!!process.env.DEFAULT_UPI_ID || isPhonePeConfigured()) && (process.env.WEBHOOK_SECRET || '').length >= 32;
const sign = (id: string) => createHmac('sha256', process.env.WEBHOOK_SECRET!).update('astrovarsh-test:'+id).digest('hex');
function authorized(req: NextRequest, id: string) {
  if (!isValidAstrovarshOwnerSession(req.cookies.get('astrovarsh_owner')?.value || '')) return false;
  const token = req.cookies.get('astrovarsh_test')?.value || '';
  const expected = sign(id);
  return token.length === expected.length && timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}
export async function POST(req: NextRequest) {
  if (!enabled()) return NextResponse.json({error:'Test checkout disabled'}, {status:503});
  if (req.headers.get('origin') !== new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').origin) return NextResponse.json({error:'Invalid origin'}, {status:403});
  if (!isValidAstrovarshOwnerSession(req.cookies.get('astrovarsh_owner')?.value || '')) return NextResponse.json({error:'Owner authentication required'}, {status:401});
  const {order} = await orderManager.createOrder({amount:1, merchantUpiId:process.env.DEFAULT_UPI_ID || 'phonepe@upi', merchantName:'AstroVarsh', useMicroOffset:false});
  const localCheckoutUrl = '/pay/'+order.id;
  const checkoutUrl = isPhonePeConfigured()
    ? (await startPhonePeCheckout(order.id, new URL(localCheckoutUrl, process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin).toString())).redirectUrl
    : localCheckoutUrl;
  const res = NextResponse.json({id:order.id, checkoutUrl, amount:order.expectedAmount, provider:isPhonePeConfigured() ? 'PHONEPE' : 'DIRECT_UPI'});
  res.cookies.set('astrovarsh_test',sign(order.id),{httpOnly:true,sameSite:'lax',secure:process.env.NEXT_PUBLIC_APP_URL?.startsWith('https://') || false,path:'/api/astrovarsh/test',maxAge:3600});
  return res;
}
export async function GET(req: NextRequest) {
  if (!enabled()) return NextResponse.json({error:'Test checkout disabled'},{status:503});
  const id = req.nextUrl.searchParams.get('id') || '';
  if (!id || !authorized(req,id)) return NextResponse.json({error:'Unauthorized'},{status:403});
  const order = await orderManager.getOrder(id);
  if (!order || order.status !== 'VERIFIED' || order.baseAmount !== 1 || order.expectedAmount !== 1 || (order.matchedBank !== 'PhonePe' && order.merchantUpiId !== process.env.DEFAULT_UPI_ID)) return NextResponse.json({error:'Payment not verified'},{status:409});
  return new NextResponse('AstroVarsh test download. Payment matched by UPIlerify. This is not an astrology report or bank receipt.',{headers:{'Content-Type':'text/plain','Content-Disposition':'attachment; filename="astrovarsh-test.txt"','Cache-Control':'no-store'}});
}
