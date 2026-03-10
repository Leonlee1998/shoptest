import crypto from "crypto";
import type { Stripe as StripeType } from "stripe";
import { prisma } from "@/lib/prisma";
import { env } from "@/utils/env";

// ── Custom error ──────────────────────────────────────────────────────────────

export class PaymentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentError";
  }
}

// ── Provider helpers ──────────────────────────────────────────────────────────

/** Convert stored cents → LINE Pay / ECPay amount.
 *  TWD has no sub-unit, so we divide by 100 for TWD only when currency is USD.
 *  Convention in this system: totalCents for TWD IS the actual TWD amount. */
function toProviderAmount(cents: number, currency: string): number {
  return currency.toUpperCase() === "TWD" ? cents : Math.round(cents / 100);
}

// ═══════════════════════════════════════════════════════════════════════════════
// STRIPE – Credit Card
// ═══════════════════════════════════════════════════════════════════════════════

function getStripe() {
  if (!env.STRIPE_SECRET_KEY) throw new PaymentError("Stripe is not configured.");
  // Lazy-load to avoid bundler issues
  const Stripe = require("stripe");
  return new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: "2024-06-20" }) as StripeType;
}

async function createStripePayment(order: OrderWithDetails, paymentId: string) {
  const stripe = getStripe();

  const intent = await stripe.paymentIntents.create({
    amount: order.totalCents,
    currency: order.currency.toLowerCase(),
    metadata: { orderId: order.id, paymentId }
  });

  return {
    providerPaymentId: intent.id,
    action: "client_secret" as const,
    clientSecret: intent.client_secret!
  };
}

export async function verifyStripeWebhook(rawBody: string, signature: string) {
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET) {
    throw new PaymentError("Stripe webhook secret not configured.");
  }
  const stripe = getStripe();
  return stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
}

// ═══════════════════════════════════════════════════════════════════════════════
// LINE PAY
// ═══════════════════════════════════════════════════════════════════════════════

function linePaySignatureHeaders(
  channelId: string,
  channelSecret: string,
  requestUri: string,
  body: string
) {
  const nonce = crypto.randomUUID();
  const message = channelSecret + requestUri + body + nonce;
  const signature = crypto
    .createHmac("sha256", channelSecret)
    .update(message)
    .digest("base64");
  return {
    "Content-Type": "application/json",
    "X-LINE-ChannelId": channelId,
    "X-LINE-Authorization-Nonce": nonce,
    "X-LINE-Authorization": signature
  };
}

function linePayBase() {
  return env.LINE_PAY_ENV === "production"
    ? "https://api-pay.line.me"
    : "https://sandbox-api-pay.line.me";
}

async function createLinePayRequest(order: OrderWithDetails, paymentId: string) {
  if (!env.LINE_PAY_CHANNEL_ID || !env.LINE_PAY_CHANNEL_SECRET) {
    throw new PaymentError("LINE Pay is not configured.");
  }

  const requestUri = "/v3/payments/request";
  const amount = toProviderAmount(order.totalCents, order.currency);

  const bodyObj = {
    amount,
    currency: order.currency.toUpperCase(),
    orderId: paymentId,
    packages: [
      {
        id: paymentId,
        amount,
        name: `Order ${order.orderNumber}`,
        products: order.items.map((item) => ({
          id: item.productId,
          name: item.productName,
          quantity: item.quantity,
          price: toProviderAmount(item.unitCents, order.currency)
        }))
      }
    ],
    redirectUrls: {
      confirmUrl: `${env.NEXT_PUBLIC_BASE_URL}/api/payment/linepay/confirm`,
      cancelUrl: `${env.NEXT_PUBLIC_BASE_URL}/api/payment/linepay/cancel`
    }
  };
  const bodyStr = JSON.stringify(bodyObj);

  const headers = linePaySignatureHeaders(
    env.LINE_PAY_CHANNEL_ID,
    env.LINE_PAY_CHANNEL_SECRET,
    requestUri,
    bodyStr
  );

  const res = await fetch(`${linePayBase()}${requestUri}`, {
    method: "POST",
    headers,
    body: bodyStr
  });
  const data = (await res.json()) as {
    returnCode: string;
    returnMessage: string;
    info?: { transactionId: number; paymentUrl: { web: string; app: string } };
  };

  if (data.returnCode !== "0000") {
    throw new PaymentError(`LINE Pay error (${data.returnCode}): ${data.returnMessage}`);
  }

  return {
    providerPaymentId: String(data.info!.transactionId),
    action: "redirect" as const,
    paymentUrl: data.info!.paymentUrl.web
  };
}

/** Called from the confirm endpoint after LINE Pay redirects the user back. */
export async function confirmLinePayTransaction(transactionId: string, paymentId: string) {
  if (!env.LINE_PAY_CHANNEL_ID || !env.LINE_PAY_CHANNEL_SECRET) {
    throw new PaymentError("LINE Pay is not configured.");
  }

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { order: true }
  });
  if (!payment) throw new PaymentError("Payment record not found.");

  const requestUri = `/v3/payments/${transactionId}/confirm`;
  const amount = toProviderAmount(payment.amountCents, payment.currency);
  const bodyObj = { amount, currency: payment.currency.toUpperCase() };
  const bodyStr = JSON.stringify(bodyObj);

  const headers = linePaySignatureHeaders(
    env.LINE_PAY_CHANNEL_ID,
    env.LINE_PAY_CHANNEL_SECRET,
    requestUri,
    bodyStr
  );

  const res = await fetch(`${linePayBase()}${requestUri}`, {
    method: "POST",
    headers,
    body: bodyStr
  });
  const data = (await res.json()) as { returnCode: string; returnMessage: string };

  if (data.returnCode !== "0000") {
    await markPaymentFailed(payment.id);
    throw new PaymentError(`LINE Pay confirm failed (${data.returnCode}): ${data.returnMessage}`);
  }

  await markPaymentCompleted(payment.id, transactionId);
}

// ═══════════════════════════════════════════════════════════════════════════════
// ECPAY – ATM Virtual Account
// ═══════════════════════════════════════════════════════════════════════════════

function ecpayBase() {
  return env.ECPAY_ENV === "production"
    ? "https://payment.ecpay.com.tw"
    : "https://payment-stage.ecpay.com.tw";
}

/** Build HMAC_SHA256 CheckMacValue for ECPay */
function ecpayCheckMac(
  params: Record<string, string>,
  hashKey: string,
  hashIV: string
): string {
  const sorted = Object.keys(params)
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
    .map((k) => `${k}=${params[k]}`)
    .join("&");

  const raw = `HashKey=${hashKey}&${sorted}&HashIV=${hashIV}`;
  const encoded = encodeURIComponent(raw)
    .toLowerCase()
    .replace(/%20/g, "+")
    .replace(/%2a/g, "*")
    .replace(/%28/g, "(")
    .replace(/%29/g, ")");

  return crypto.createHash("sha256").update(encoded).digest("hex").toUpperCase();
}

function ecpayDateString(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

async function createEcpayAtmPayment(order: OrderWithDetails, paymentId: string) {
  if (!env.ECPAY_MERCHANT_ID || !env.ECPAY_HASH_KEY || !env.ECPAY_HASH_IV) {
    throw new PaymentError("ECPay ATM is not configured.");
  }

  const merchantTradeNo = paymentId.replace(/-/g, "").slice(0, 20);

  const params: Record<string, string> = {
    MerchantID: env.ECPAY_MERCHANT_ID,
    MerchantTradeNo: merchantTradeNo,
    MerchantTradeDate: ecpayDateString(new Date()),
    PaymentType: "aio",
    TotalAmount: String(toProviderAmount(order.totalCents, order.currency)),
    TradeDesc: `Order ${order.orderNumber}`,
    ItemName: order.items.map((i) => `${i.productName} x${i.quantity}`).join("#").slice(0, 200),
    ReturnURL: `${env.NEXT_PUBLIC_BASE_URL}/api/payment/webhook?provider=ecpay`,
    ChoosePayment: "ATM",
    EncryptType: "1",
    ExpireDate: "3", // virtual account valid for 3 days
    ClientBackURL: `${env.NEXT_PUBLIC_BASE_URL}/orders/${order.id}`
  };

  params.CheckMacValue = ecpayCheckMac(params, env.ECPAY_HASH_KEY, env.ECPAY_HASH_IV);

  // ECPay ATM: return form POST data. The client must submit this form to ECPay
  // which then renders the virtual account page to the user.
  return {
    providerPaymentId: merchantTradeNo,
    action: "form_post" as const,
    formUrl: `${ecpayBase()}/Cashier/AioCheckOut/V5`,
    formParams: params
  };
}

/** Verify ECPay webhook CheckMacValue */
export function verifyEcpayWebhook(
  params: Record<string, string>,
  hashKey: string,
  hashIV: string
): boolean {
  const { CheckMacValue, ...rest } = params;
  const computed = ecpayCheckMac(rest, hashKey, hashIV);
  return computed === CheckMacValue?.toUpperCase();
}

// ═══════════════════════════════════════════════════════════════════════════════
// Shared DB helpers
// ═══════════════════════════════════════════════════════════════════════════════

export async function markPaymentCompleted(paymentId: string, providerPaymentId?: string) {
  const payment = await prisma.payment.update({
    where: { id: paymentId },
    data: {
      state: "COMPLETED",
      paidAt: new Date(),
      ...(providerPaymentId ? { providerPaymentId } : {})
    }
  });

  // Cascade: update order payment status → PAID, order status → CONFIRMED
  await prisma.order.update({
    where: { id: payment.orderId },
    data: {
      paymentStatus: "PAID",
      status: "CONFIRMED"
    }
  });
}

export async function markPaymentFailed(paymentIdOrProviderId: string) {
  const payment = await prisma.payment.findFirst({
    where: {
      OR: [
        { id: paymentIdOrProviderId },
        { providerPaymentId: paymentIdOrProviderId }
      ]
    }
  });
  if (!payment) return;

  await prisma.payment.update({
    where: { id: payment.id },
    data: { state: "FAILED", failedAt: new Date() }
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════════════════════

type OrderWithDetails = Awaited<ReturnType<typeof fetchOrderForPayment>>;

async function fetchOrderForPayment(orderId: string, userId: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: {
      items: {
        select: {
          productId: true,
          productName: true,
          quantity: true,
          unitCents: true
        }
      }
    }
  });
  if (!order) throw new PaymentError("Order not found.");
  if (order.paymentStatus === "PAID") throw new PaymentError("This order is already paid.");
  if (order.status === "CANCELLED" || order.status === "REFUNDED") {
    throw new PaymentError(`Cannot pay a ${order.status.toLowerCase()} order.`);
  }
  return order;
}

// ═══════════════════════════════════════════════════════════════════════════════
// PUBLIC API
// ═══════════════════════════════════════════════════════════════════════════════

export type CreatePaymentResult =
  | { action: "client_secret"; paymentId: string; method: string; clientSecret: string }
  | { action: "redirect"; paymentId: string; method: string; paymentUrl: string }
  | {
      action: "form_post";
      paymentId: string;
      method: string;
      formUrl: string;
      formParams: Record<string, string>;
    };

/**
 * Create a payment record and initiate the provider-specific payment flow.
 *
 * Returns different `action` values depending on the method:
 *  - CREDIT_CARD → `client_secret`  (Stripe.js completes the payment)
 *  - LINE_PAY    → `redirect`       (client redirects user to paymentUrl)
 *  - ATM         → `form_post`      (client submits formParams to formUrl)
 */
export async function createPayment(
  orderId: string,
  userId: string,
  method: "CREDIT_CARD" | "LINE_PAY" | "ATM"
): Promise<CreatePaymentResult> {
  const order = await fetchOrderForPayment(orderId, userId);

  // Create pending payment record
  const payment = await prisma.payment.create({
    data: {
      orderId,
      method,
      provider: method === "CREDIT_CARD" ? "stripe" : method === "LINE_PAY" ? "linepay" : "ecpay",
      amountCents: order.totalCents,
      currency: order.currency,
      state: "PENDING"
    }
  });

  try {
    if (method === "CREDIT_CARD") {
      const result = await createStripePayment(order, payment.id);
      await prisma.payment.update({
        where: { id: payment.id },
        data: { providerPaymentId: result.providerPaymentId }
      });
      return { paymentId: payment.id, method, ...result };
    }

    if (method === "LINE_PAY") {
      const result = await createLinePayRequest(order, payment.id);
      await prisma.payment.update({
        where: { id: payment.id },
        data: { providerPaymentId: result.providerPaymentId }
      });
      return { paymentId: payment.id, method, ...result };
    }

    // ATM
    const result = await createEcpayAtmPayment(order, payment.id);
    await prisma.payment.update({
      where: { id: payment.id },
      data: { providerPaymentId: result.providerPaymentId }
    });
    return {
      action: "form_post",
      paymentId: payment.id,
      method,
      formUrl: result.formUrl,
      formParams: result.formParams
    };
  } catch (err) {
    // Mark payment as failed if provider call throws
    await prisma.payment.update({
      where: { id: payment.id },
      data: { state: "FAILED", failedAt: new Date() }
    });
    throw err;
  }
}
