import crypto from "node:crypto";
import type { Request, Response } from "express";
import { fulfillPurchase } from "./db";

export const PRODUCTS = {
  coin10: { kind: "coin_pack" as const, coins: 10, amountCents: 200, name: "10 SKY coins" },
  coin30: { kind: "coin_pack" as const, coins: 30, amountCents: 500, name: "30 SKY coins" },
  coin75: { kind: "coin_pack" as const, coins: 75, amountCents: 1000, name: "75 SKY coins" },
  coffee: { kind: "coffee" as const, coins: 0, amountCents: 300, name: "Buy SKY a coffee" },
  premium: { kind: "premium" as const, coins: 10, amountCents: 800, name: "SKY Premium" },
};
export type ProductId = keyof typeof PRODUCTS;

export async function createCheckoutSession(input: { productId: ProductId; userId: number; email?: string | null; origin: string }) {
  const product = PRODUCTS[input.productId]; const secret = process.env.STRIPE_SECRET_KEY; if (!secret) throw new Error("Stripe is not configured");
  const origin = new URL(input.origin); if (!/^https?:$/.test(origin.protocol)) throw new Error("Invalid checkout origin");
  const params = new URLSearchParams(); params.set("mode", product.kind === "premium" ? "subscription" : "payment"); params.set("success_url", `${origin.origin}/?payment=success&session_id={CHECKOUT_SESSION_ID}`); params.set("cancel_url", `${origin.origin}/?payment=cancelled`); params.set("client_reference_id", String(input.userId)); if (input.email) params.set("customer_email", input.email); params.set("allow_promotion_codes", "true"); params.set("metadata[user_id]", String(input.userId)); params.set("metadata[product_id]", input.productId); params.set("metadata[coins]", String(product.coins)); params.set("line_items[0][quantity]", "1"); params.set("line_items[0][price_data][currency]", "usd"); params.set("line_items[0][price_data][unit_amount]", String(product.amountCents)); params.set("line_items[0][price_data][product_data][name]", product.name); if (product.kind === "premium") params.set("line_items[0][price_data][recurring][interval]", "month");
  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { authorization: `Bearer ${secret}`, "content-type": "application/x-www-form-urlencoded" }, body: params });
  if (!response.ok) throw new Error(`Stripe checkout failed: ${response.status} ${await response.text()}`);
  const session = await response.json() as { id: string; url?: string }; if (!session.url) throw new Error("Stripe did not return a checkout URL");
  return { ...product, sessionId: session.id, url: session.url };
}

function verifyStripeSignature(rawBody: Buffer, signature: string | undefined, secret: string) {
  if (!signature) return false; const parts = Object.fromEntries(signature.split(",").map(part => part.split("=", 2) as [string, string])); const timestamp = parts.t; const provided = parts.v1; if (!timestamp || !provided || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false; const expected = crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody.toString("utf8")}`).digest("hex"); return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
}

export async function handleStripeWebhook(req: Request, res: Response) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET; const rawBody = req.body as Buffer; if (!secret || !Buffer.isBuffer(rawBody) || !verifyStripeSignature(rawBody, req.headers["stripe-signature"] as string | undefined, secret)) { res.status(400).send("Invalid Stripe signature"); return; }
  const event = JSON.parse(rawBody.toString("utf8")) as any;
  if (event.type === "checkout.session.completed") { const session = event.data.object; const productId = session.metadata?.product_id as ProductId; const userId = Number(session.metadata?.user_id); const product = PRODUCTS[productId]; if (product && userId) await fulfillPurchase(session.id, event.id, product.kind, userId, product.coins, session.subscription); }
  res.json({ received: true });
}
