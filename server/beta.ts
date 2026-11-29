import { createHash } from "node:crypto";
import type { Request, Response } from "express";
import { and, desc, eq, gte, isNull, sql } from "drizzle-orm";
import { betaInvites, platformSettings, users, articles, feedback, purchases } from "../drizzle/schema";
import * as db from "./db";
import { getSessionCookieOptions } from "./_core/cookies";
import { sdk } from "./_core/sdk";

export const BETA_CODES = [
  "SKY-BETA-D23E2A6C", "SKY-BETA-C657CED9", "SKY-BETA-19A91A36", "SKY-BETA-8E2289A9", "SKY-BETA-6498356E",
  "SKY-BETA-91A4B659", "SKY-BETA-5CBD307D", "SKY-BETA-D631FB17", "SKY-BETA-32ADE1C4", "SKY-BETA-E3F1804E",
  "SKY-BETA-7F4C2B91", "SKY-BETA-A8D0E6F3", "SKY-BETA-4B9C71D8", "SKY-BETA-F2A5630C", "SKY-BETA-18E7C4B2",
  "SKY-BETA-6C913837", "SKY-BETA-28455E47", "SKY-BETA-575E7713", "SKY-BETA-A7FA5482", "SKY-BETA-5E0CBA0E",
  "SKY-BETA-FCB1979D", "SKY-BETA-EDE59301", "SKY-BETA-5A6FEF0A", "SKY-BETA-99E08D1D", "SKY-BETA-08BFC481",
];
const OWNER_CODE_HASH = "aa0b8d63b1d0aef00205fb4b0d5167a6a5b106b13b7044c9990216f803af65d3";
const OWNER_COOKIE = "sky_owner_session";
const OWNER_OPEN_ID = "owner:sky-studio";

function hashCode(value: string) { return createHash("sha256").update(value.trim().toUpperCase()).digest("hex"); }

async function getDb() { return db.getDb(); }

export async function ensureBetaInvites() {
  const database = await getDb(); if (!database) return;
  for (const code of BETA_CODES) {
    await database.insert(betaInvites).values({ codeHash: hashCode(code) }).onDuplicateKeyUpdate({ set: { codeHash: hashCode(code) } });
  }
}

export async function getPhase(): Promise<"beta" | "public"> {
  const database = await getDb(); if (!database) return "beta";
  const row = (await database.select().from(platformSettings).where(eq(platformSettings.key, "release_phase")).limit(1))[0];
  return row?.value === "public" ? "public" : "beta";
}

export async function redeemBetaCode(userId: number, rawCode: string) {
  const database = await getDb(); if (!database) throw new Error("Database is not available");
  if (await getPhase() !== "beta") throw new Error("BETA_CLOSED");
  await ensureBetaInvites();
  const invite = (await database.select().from(betaInvites).where(and(eq(betaInvites.codeHash, hashCode(rawCode)), isNull(betaInvites.usedBy))).limit(1))[0];
  if (!invite) throw new Error("BETA_CODE_INVALID_OR_USED");
  const until = new Date(); until.setMonth(until.getMonth() + 1);
  await database.transaction(async tx => {
    const claimed = await tx.update(betaInvites).set({ usedBy: userId, usedAt: new Date() }).where(and(eq(betaInvites.id, invite.id), isNull(betaInvites.usedBy)));
    if (!claimed[0].affectedRows) throw new Error("BETA_CODE_INVALID_OR_USED");
    await tx.update(users).set({ betaAccessUntil: until, betaInviteId: invite.id, premium: true, planTier: "supernova", aiCredits: 300, aiCreditsResetAt: until }).where(eq(users.id, userId));
  });
  return { until };
}

export async function validateBetaCodeForUser(userId: number, rawCode: string) {
  const database = await getDb(); if (!database) throw new Error("Database is not available");
  await ensureBetaInvites();
  const invite = (await database.select({ id: betaInvites.id }).from(betaInvites).where(and(eq(betaInvites.codeHash, hashCode(rawCode)), eq(betaInvites.usedBy, userId))).limit(1))[0];
  if (!invite) throw new Error("BETA_CODE_INVALID_OR_USED");
  return true;
}

export async function validateUnusedBetaCode(rawCode: string) {
  const database = await getDb(); if (!database) throw new Error("Database is not available");
  await ensureBetaInvites();
  const invite = (await database.select({ id: betaInvites.id }).from(betaInvites).where(and(eq(betaInvites.codeHash, hashCode(rawCode)), isNull(betaInvites.usedBy))).limit(1))[0];
  if (!invite) throw new Error("BETA_CODE_INVALID_OR_USED");
  return true;
}

export async function signOwnerSession(res: Response, req: Request) {
  const token = await sdk.signSession({ openId: OWNER_OPEN_ID, appId: process.env.MANUS_PROJECT_ID ?? "", name: "SKY owner" }, { expiresInMs: 1000 * 60 * 60 * 12 });
  res.cookie(OWNER_COOKIE, token, { ...getSessionCookieOptions(req), maxAge: 1000 * 60 * 60 * 12 });
  return { success: true };
}

export async function isOwnerRequest(req: Request) {
  const raw = req.headers.cookie?.split(";").map(item => item.trim()).find(item => item.startsWith(`${OWNER_COOKIE}=`))?.slice(OWNER_COOKIE.length + 1);
  if (!raw) return false;
  const session = await sdk.verifySession(raw);
  return session?.openId === OWNER_OPEN_ID;
}

export function isOwnerCode(value: string) { return hashCode(value) === (process.env.OWNER_ACCESS_CODE ? hashCode(process.env.OWNER_ACCESS_CODE) : OWNER_CODE_HASH); }

export async function getOwnerAnalytics(days = 30) {
  const database = await getDb(); if (!database) throw new Error("Database is not available");
  const periodStart = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const [userCount, articleCount, publishedCount, feedbackCount, donationCount, recentArticles] = await Promise.all([
    database.select({ count: sql<number>`count(*)` }).from(users),
    database.select({ count: sql<number>`count(*)` }).from(articles).where(gte(articles.createdAt, periodStart)),
    database.select({ count: sql<number>`count(*)` }).from(articles).where(eq(articles.status, "published")),
    database.select({ count: sql<number>`count(*)` }).from(feedback),
    database.select({ count: sql<number>`count(*)`, total: sql<number>`coalesce(sum(${purchases.amountCents}), 0)` }).from(purchases).where(and(eq(purchases.kind, "donation"), eq(purchases.status, "succeeded"))),
    database.select({ date: sql<string>`date(${articles.createdAt})`, count: sql<number>`count(*)` }).from(articles).groupBy(sql`date(${articles.createdAt})`).orderBy(desc(sql`date(${articles.createdAt})`)).limit(14),
  ]);
  return { phase: await getPhase(), timeframeDays: days, users: Number(userCount[0]?.count || 0), articles: Number(articleCount[0]?.count || 0), publishedArticles: Number(publishedCount[0]?.count || 0), feedback: Number(feedbackCount[0]?.count || 0), donations: Number(donationCount[0]?.count || 0), donationCents: Number(donationCount[0]?.total || 0), recentArticles: recentArticles.map(item => ({ date: item.date, count: Number(item.count) })) };
}

export async function setPhase(phase: "beta" | "public") {
  const database = await getDb(); if (!database) throw new Error("Database is not available");
  await database.insert(platformSettings).values({ key: "release_phase", value: phase }).onDuplicateKeyUpdate({ set: { value: phase, updatedAt: new Date() } });
  if (phase === "public") await database.update(users).set({ betaAccessUntil: null, premium: false, planTier: "free", aiCredits: 0, aiCreditsResetAt: null }).where(sql`${users.betaInviteId} is not null`);
  return phase;
}

export { OWNER_COOKIE };
