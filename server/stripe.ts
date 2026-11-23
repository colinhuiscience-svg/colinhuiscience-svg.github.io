import crypto from "node:crypto";
import type { Request, Response } from "express";
import { clearPremiumBySubscription, fulfillPremiumRenewal, fulfillPurchase, recordStripeEvent } from "./db";

export const PRODUCTS = {
  coin10: { kind: "coin_pack" as const, coins: 10, aiCredits: 0, planTier: undefined, amountCents: 200, name: "10 SKY coins" },
  coin30: { kind: "coin_pack" as const, coins: 30, aiCredits: 0, planTier: undefined, amountCents: 500, name: "30 SKY coins" },
  coin75: { kind: "coin_pack" as const, coins: 75, aiCredits: 0, planTier: undefined, amountCents: 1000, name: "75 SKY coins" },
  wisp: { kind: "premium" as const, planTier: "wisp" as const, coins: 30, aiCredits: 0, amountCents: 300, name: "SKY Wisp" },
  nebula: { kind: "premium" as const, planTier: "nebula" as const, coins: 75, aiCredits: 100, amountCents: 800, name: "SKY Nebula" },
  supernova: { kind: "premium" as const, planTier: "supernova" as const, coins: 150, aiCredits: 300, amountCents: 1800, name: "SKY Supernova" },
};
export type ProductId = keyof typeof PRODUCTS | "donation";

type StripeSession = { id: string; url?: string; customer?: string; subscription?: string };

function safeOrigin(value: string, label: string) {
  const origin = new URL(value);
  if (!/^https?:$/.test(origin.protocol)) throw new Error(`Invalid ${label} origin`);
  return origin;
}

export async function createCheckoutSession(input: { productId: ProductId; donationAmountCents?: number; userId: number; email?: string | null; origin: string; idempotencyKey: string }) {
  const product = input.productId === "donation" ? { kind: "donation" as const, coins: 0, aiCredits: 0, planTier: undefined, amountCents: input.donationAmountCents || 0, name: "SKY Studio donation" } : PRODUCTS[input.productId];
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new Error("Stripe is not configured");
  if (!secret.startsWith("sk_test_")) throw new Error("SKY sandbox requires a Stripe test-mode secret");
  const origin = safeOrigin(input.origin, "checkout");
  const params = new URLSearchParams();
  params.set("mode", product.kind === "premium" ? "subscription" : "payment");
  params.set("success_url", `${origin.origin}/?payment=success&session_id={CHECKOUT_SESSION_ID}`);
  params.set("cancel_url", `${origin.origin}/?payment=cancelled`);
  params.set("client_reference_id", String(input.userId));
  if (product.kind !== "premium") params.set("customer_creation", "always");
  params.set("allow_promotion_codes", "true");
  params.set("metadata[user_id]", String(input.userId));
  params.set("metadata[product_id]", input.productId);
  params.set("metadata[coins]", String(product.coins));
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", "usd");
  params.set("line_items[0][price_data][unit_amount]", String(product.amountCents));
  params.set("line_items[0][price_data][product_data][name]", product.name);
  if (input.email) {
    params.set("customer_email", input.email);
    if (product.kind !== "premium") params.set("payment_intent_data[receipt_email]", input.email);
  }
  if (product.kind === "premium") {
    params.set("line_items[0][price_data][recurring][interval]", "month");
    params.set("subscription_data[metadata][user_id]", String(input.userId));
  }
  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${secret}`,
      "content-type": "application/x-www-form-urlencoded",
      "idempotency-key": input.idempotencyKey,
    },
    body: params,
  });
  if (!response.ok) throw new Error(`Stripe checkout failed: ${response.status} ${await response.text()}`);
  const session = await response.json() as StripeSession;
  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  return { ...product, sessionId: session.id, url: session.url };
}

export async function createBillingPortalSession(input: { customerId: string; origin: string }) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new Error("Stripe is not configured");
  if (!secret.startsWith("sk_test_")) throw new Error("SKY sandbox requires a Stripe test-mode secret");
  const origin = safeOrigin(input.origin, "portal");
  const params = new URLSearchParams({ customer: input.customerId, return_url: `${origin.origin}/?billing=returned` });
  const response = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
    method: "POST",
    headers: { authorization: `Bearer ${secret}`, "content-type": "application/x-www-form-urlencoded" },
    body: params,
  });
  if (!response.ok) throw new Error(`Stripe billing portal failed: ${response.status}`);
  const session = await response.json() as { url?: string };
  if (!session.url) throw new Error("Stripe did not return a billing portal URL");
  return { url: session.url };
}

function verifyStripeSignature(rawBody: Buffer, signature: string | undefined, secret: string) {
  if (!signature) return false;
  const parts = Object.fromEntries(signature.split(",").map(part => part.split("=", 2) as [string, string]));
  const timestamp = parts.t;
  const provided = parts.v1;
  if (!timestamp || !provided || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody.toString("utf8")}`).digest("hex");
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  return expectedBuffer.length === providedBuffer.length && crypto.timingSafeEqual(expectedBuffer, providedBuffer);
}

export async function handleStripeWebhook(req: Request, res: Response) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const rawBody = req.body as Buffer;
  if (!secret || !Buffer.isBuffer(rawBody) || !verifyStripeSignature(rawBody, req.headers["stripe-signature"] as string | undefined, secret)) {
    res.status(400).send("Invalid Stripe signature");
    return;
  }
  let event: any;
  try { event = JSON.parse(rawBody.toString("utf8")); } catch { res.status(400).send("Invalid event body"); return; }
  if (event.livemode === true) { res.status(400).send("Live Stripe events are disabled in sandbox"); return; }
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as StripeSession & { metadata?: Record<string, string> };
    const productId = session.metadata?.product_id as ProductId;
    const userId = Number(session.metadata?.user_id);
    const product = productId === "donation" ? { kind: "donation" as const, coins: 0, aiCredits: 0, planTier: undefined, amountCents: 0, name: "SKY Studio donation" } : PRODUCTS[productId as keyof typeof PRODUCTS];
    if (product && userId) await fulfillPurchase(session.id, event.id, product.kind, userId, product.coins, session.subscription, session.customer, product.amountCents, product.planTier, product.aiCredits);
    else if (event.id) await recordStripeEvent(event.id, event.type);
  } else if (event.type === "invoice.paid") {
    const invoice = event.data.object;
    if (invoice.billing_reason === "subscription_cycle" && invoice.subscription && event.id) await fulfillPremiumRenewal(String(invoice.subscription), event.id, typeof invoice.customer === "string" ? invoice.customer : undefined);
    else if (event.id) await recordStripeEvent(event.id, event.type);
  } else if (event.type === "customer.subscription.deleted") {
    const subscriptionId = event.data.object?.id;
    if (subscriptionId) await clearPremiumBySubscription(subscriptionId);
    if (event.id) await recordStripeEvent(event.id, event.type);
  } else if (event.id) {
    await recordStripeEvent(event.id, event.type);
  }
  res.json({ received: true });
}
