import 'server-only';

import {
  Env,
  StandardCheckoutClient,
  StandardCheckoutPayRequest,
} from '@phonepe-pg/pg-sdk-node';
import { orderManager } from '@/lib/engine/orderManager';

type PhonePeCallback = {
  payload: { merchantOrderId?: string; orderId?: string; state?: string };
};

function config() {
  const clientId = process.env.PHONEPE_CLIENT_ID;
  const clientSecret = process.env.PHONEPE_CLIENT_SECRET;
  const clientVersion = Number(process.env.PHONEPE_CLIENT_VERSION);
  const callbackUsername = process.env.PHONEPE_CALLBACK_USERNAME;
  const callbackPassword = process.env.PHONEPE_CALLBACK_PASSWORD;
  const production = process.env.PHONEPE_ENV === 'production';
  if (!clientId || !clientSecret || !Number.isInteger(clientVersion) || clientVersion < 1 || !callbackUsername || !callbackPassword) {
    return undefined;
  }
  return { clientId, clientSecret, clientVersion, callbackUsername, callbackPassword, env: production ? Env.PRODUCTION : Env.SANDBOX };
}

export function isPhonePeConfigured() {
  return Boolean(config());
}

function client() {
  const settings = config();
  if (!settings) throw new Error('PhonePe is not configured. Set the server-only PHONEPE_* variables first.');
  return {
    settings,
    client: StandardCheckoutClient.getInstance(
      settings.clientId,
      settings.clientSecret,
      settings.clientVersion,
      settings.env,
      false
    ),
  };
}

export async function startPhonePeCheckout(orderId: string, redirectUrl: string) {
  const order = await orderManager.getOrder(orderId);
  if (!order) throw new Error('Order not found.');
  const amountInPaise = Math.round(order.expectedAmount * 100);
  if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) throw new Error('Invalid PhonePe amount.');

  const { client: phonepe } = client();
  const request = StandardCheckoutPayRequest.builder()
    .merchantOrderId(order.id)
    .amount(amountInPaise)
    .redirectUrl(redirectUrl)
    .message(`Payment for ${order.id}`)
    .expireAfter(600)
    .build();
  const response = await phonepe.pay(request);
  order.metadata = { ...order.metadata, paymentProvider: 'PHONEPE', phonepeOrderId: response.orderId };
  await orderManager.saveExternalOrder(order);
  return { redirectUrl: response.redirectUrl, providerOrderId: response.orderId };
}

export function validatePhonePeCallback(authorization: string, rawBody: string): PhonePeCallback {
  const { client: phonepe, settings } = client();
  return phonepe.validateCallback(settings.callbackUsername, settings.callbackPassword, authorization, rawBody) as PhonePeCallback;
}

export async function reconcilePhonePeOrder(orderId: string) {
  const order = await orderManager.getOrder(orderId);
  if (!order) throw new Error('Order not found.');
  const { client: phonepe } = client();
  const status = await phonepe.getOrderStatus(order.id, true);
  if (status.state !== 'COMPLETED') return { verified: false, state: status.state };
  if (status.amount !== Math.round(order.expectedAmount * 100)) throw new Error('PhonePe amount does not match the stored order.');
  const transactionId = status.paymentDetails?.[0]?.transactionId || status.orderId;
  await orderManager.confirmGatewayPayment(order.id, 'PhonePe', transactionId);
  return { verified: true, state: status.state };
}
