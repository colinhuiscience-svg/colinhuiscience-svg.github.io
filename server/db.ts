import { and, desc, eq, gte, isNull, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { articles, coinTransactions, conciergeMessages, emailVerificationTokens, feedback, InsertUser, purchases, stripeEvents, users } from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try { _db = drizzle(process.env.DATABASE_URL); } catch (error) { console.warn("[Database] Failed to connect:", error); _db = null; }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const values: InsertUser = { openId: user.openId, coins: user.coins ?? 10 };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) if (user[field] !== undefined) { values[field] = user[field] ?? null; updateSet[field] = user[field] ?? null; }
  if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
  if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
  else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb(); if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}
export async function getUserByEmail(email: string) { const db = await getDb(); if (!db) return undefined; return (await db.select().from(users).where(eq(users.email, email)).limit(1))[0]; }
export async function createEmailUser(input: { openId: string; email: string; passwordHash: string; name?: string | null }) { const db = await getDb(); if (!db) throw new Error("Database is not available"); const result = await db.insert(users).values({ openId: input.openId, email: input.email, passwordHash: input.passwordHash, name: input.name || null, loginMethod: "email", emailVerifiedAt: null, coins: 10 }); return Number(result[0].insertId); }
export async function createEmailVerificationToken(userId: number, tokenHash: string, expiresAt: Date) { const db = await getDb(); if (!db) throw new Error("Database is not available"); await db.update(emailVerificationTokens).set({ consumedAt: new Date() }).where(and(eq(emailVerificationTokens.userId, userId), isNull(emailVerificationTokens.consumedAt))); const result = await db.insert(emailVerificationTokens).values({ userId, tokenHash, expiresAt }); return Number(result[0].insertId); }
export async function getActiveEmailVerificationToken(tokenHash: string) { const db = await getDb(); if (!db) return undefined; return (await db.select().from(emailVerificationTokens).where(and(eq(emailVerificationTokens.tokenHash, tokenHash), isNull(emailVerificationTokens.consumedAt))).limit(1))[0]; }
export async function markEmailVerified(userId: number, tokenId: number) { const db = await getDb(); if (!db) throw new Error("Database is not available"); await db.transaction(async tx => { await tx.update(emailVerificationTokens).set({ consumedAt: new Date() }).where(eq(emailVerificationTokens.id, tokenId)); await tx.update(users).set({ emailVerifiedAt: new Date(), lastSignedIn: new Date() }).where(eq(users.id, userId)); }); return getUserById(userId); }
export async function touchEmailLogin(userId: number) { const db = await getDb(); if (!db) throw new Error("Database is not available"); await db.update(users).set({ lastSignedIn: new Date() }).where(eq(users.id, userId)); return getUserById(userId); }
export async function getUserById(id: number) { const db = await getDb(); if (!db) return undefined; return (await db.select().from(users).where(eq(users.id, id)).limit(1))[0]; }

function parseTags(tags: string | null) { try { return tags ? JSON.parse(tags) as string[] : []; } catch { return tags ? tags.split(",").map(tag => tag.trim()).filter(Boolean) : []; } }
function mapArticle(row: any, feedbackCount = 0) {
  return { id: row.article.id, title: row.article.title, excerpt: row.article.abstract || row.article.body.slice(0, 180), body: row.article.body, focus: row.article.focus, tags: parseTags(row.article.tags), author: row.user?.name || "SKY student", initials: (row.user?.name || "SS").split(" ").map((part: string) => part[0]).join("").slice(0, 2).toUpperCase(), authorId: row.article.authorId, time: row.article.publishedAt || row.article.createdAt, feedback: Number(feedbackCount), score: row.article.status === "published" ? 88 : 0, status: row.article.status };
}

export async function listPublishedArticles() {
  const db = await getDb(); if (!db) return [];
  const rows = await db.select({ article: articles, user: users }).from(articles).innerJoin(users, eq(articles.authorId, users.id)).where(eq(articles.status, "published")).orderBy(desc(articles.publishedAt), desc(articles.createdAt));
  const counts = await db.select({ articleId: feedback.articleId, count: sql<number>`count(${feedback.id})` }).from(feedback).where(eq(feedback.status, "approved")).groupBy(feedback.articleId);
  const countMap = new Map(counts.map(item => [item.articleId, Number(item.count)]));
  return rows.map(row => mapArticle(row, countMap.get(row.article.id) ?? 0));
}

export async function getArticleById(id: number) {
  const db = await getDb(); if (!db) return undefined;
  const rows = await db.select({ article: articles, user: users }).from(articles).innerJoin(users, eq(articles.authorId, users.id)).where(and(eq(articles.id, id), eq(articles.status, "published"))).limit(1);
  if (!rows[0]) return undefined;
  const feedbackRows = await db.select({ item: feedback, user: users }).from(feedback).innerJoin(users, eq(feedback.authorId, users.id)).where(and(eq(feedback.articleId, id), eq(feedback.status, "approved"))).orderBy(desc(feedback.createdAt));
  return { ...mapArticle(rows[0], feedbackRows.length), feedback: feedbackRows.map(row => ({ id: row.item.id, author: row.user.name || "SKY student", body: row.item.body, aiReason: row.item.aiReason, reward: row.item.rewardAmount })) };
}

export async function listUserDrafts(userId: number) { const db = await getDb(); if (!db) return []; return db.select().from(articles).where(and(eq(articles.authorId, userId), eq(articles.status, "draft"))).orderBy(desc(articles.updatedAt)); }
export async function listUserArticles(userId: number) { const db = await getDb(); if (!db) return []; return db.select().from(articles).where(eq(articles.authorId, userId)).orderBy(desc(articles.updatedAt)); }

export async function saveDraft(userId: number, input: { id?: number; title: string; abstract?: string; body: string; focus: string; tags: string[] }) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  const values = { title: input.title || "Untitled research note", abstract: input.abstract || null, body: input.body, focus: input.focus, tags: JSON.stringify(input.tags), status: "draft" as const, updatedAt: new Date() };
  if (input.id) { await db.update(articles).set(values).where(and(eq(articles.id, input.id), eq(articles.authorId, userId))); return input.id; }
  const result = await db.insert(articles).values({ ...values, authorId: userId }); return Number(result[0].insertId);
}

export async function publishArticle(userId: number, input: { id?: number; title: string; abstract?: string; body: string; focus: string; tags: string[] }) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  return db.transaction(async tx => {
    const user = (await tx.select().from(users).where(eq(users.id, userId)).limit(1))[0];
    if (!user || user.coins < 1) throw new Error("INSUFFICIENT_COINS");
    const now = new Date(); let articleId = input.id;
    if (articleId) await tx.update(articles).set({ title: input.title, abstract: input.abstract || null, body: input.body, focus: input.focus, tags: JSON.stringify(input.tags), status: "published", publishedAt: now, updatedAt: now }).where(and(eq(articles.id, articleId), eq(articles.authorId, userId)));
    else { const result = await tx.insert(articles).values({ authorId: userId, title: input.title, abstract: input.abstract || null, body: input.body, focus: input.focus, tags: JSON.stringify(input.tags), status: "published", publishedAt: now }); articleId = Number(result[0].insertId); }
    await tx.update(users).set({ coins: sql`${users.coins} - 1` }).where(eq(users.id, userId));
    await tx.insert(coinTransactions).values({ userId, amount: -1, kind: "publish", description: `Published “${input.title}”` });
    return { articleId, coins: user.coins - 1 };
  });
}

export async function addFeedback(userId: number, articleId: number, body: string, review: { approved: boolean; score: number; reason: string }) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  return db.transaction(async tx => {
    const row = await tx.insert(feedback).values({ articleId, authorId: userId, body, status: review.approved ? "approved" : "rejected", aiScore: review.score, aiReason: review.reason, rewardAmount: review.approved ? 3 : 0, rewardedAt: review.approved ? new Date() : null });
    if (review.approved) { await tx.update(users).set({ coins: sql`${users.coins} + 3` }).where(eq(users.id, userId)); await tx.insert(coinTransactions).values({ userId, amount: 3, kind: "feedback", description: "Useful feedback approved by the Concierge" }); }
    const current = await tx.select({ coins: users.coins }).from(users).where(eq(users.id, userId)).limit(1);
    return { id: Number(row[0].insertId), status: review.approved ? "approved" : "rejected", reason: review.reason, coins: current[0]?.coins ?? 0 };
  });
}

export async function addPendingFeedback(userId: number, articleId: number, body: string, reason: string) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  const row = await db.insert(feedback).values({ articleId, authorId: userId, body, status: "pending", aiReason: reason });
  return { id: Number(row[0].insertId), status: "pending", reason, coins: (await getUserById(userId))?.coins ?? 0 };
}

export async function listConciergeMessages(userId: number) { const db = await getDb(); if (!db) return []; return db.select().from(conciergeMessages).where(eq(conciergeMessages.userId, userId)).orderBy(conciergeMessages.createdAt); }
export async function addConciergeTurn(userId: number, userText: string, assistantText: string) { const db = await getDb(); if (!db) throw new Error("Database is not available"); await db.insert(conciergeMessages).values([{ userId, role: "user", content: userText }, { userId, role: "assistant", content: assistantText }]); }
export async function listTransactions(userId: number) { const db = await getDb(); if (!db) return []; return db.select().from(coinTransactions).where(eq(coinTransactions.userId, userId)).orderBy(desc(coinTransactions.createdAt)).limit(30); }
export async function listPurchases(userId: number) { const db = await getDb(); if (!db) return []; return db.select().from(purchases).where(eq(purchases.userId, userId)).orderBy(desc(purchases.createdAt)); }
export async function createPendingPurchase(userId: number, kind: "coin_pack" | "coffee" | "premium", amountCents: number, coinAmount: number, stripeSessionId: string) { const db = await getDb(); if (!db) throw new Error("Database is not available"); const row = await db.insert(purchases).values({ userId, kind, amountCents, coinAmount, stripeSessionId, status: "processing" }); return Number(row[0].insertId); }
export async function recordStripeEvent(eventId: string, type: string) { const db = await getDb(); if (!db) throw new Error("Database is not available"); try { await db.insert(stripeEvents).values({ id: eventId, type }); return true; } catch { return false; } }
export async function fulfillPurchase(sessionId: string, eventId: string, type: "coin_pack" | "coffee" | "premium", userId: number, coins: number, subscriptionId?: string) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  return db.transaction(async tx => {
    const fresh = await tx.insert(stripeEvents).values({ id: eventId, type: "checkout.session.completed" }).onDuplicateKeyUpdate({ set: { type: "checkout.session.completed" } });
    void fresh;
    const purchase = (await tx.select().from(purchases).where(eq(purchases.stripeSessionId, sessionId)).limit(1))[0];
    if (purchase?.status === "succeeded") return;
    if (purchase) await tx.update(purchases).set({ status: "succeeded", stripeSubscriptionId: subscriptionId || null }).where(eq(purchases.id, purchase.id));
    else await tx.insert(purchases).values({ userId, kind: type, amountCents: type === "premium" ? 800 : type === "coffee" ? 300 : 0, coinAmount: coins, stripeSessionId: sessionId, stripeSubscriptionId: subscriptionId || null, status: "succeeded" });
    if (type === "coin_pack" && coins > 0) { await tx.update(users).set({ coins: sql`${users.coins} + ${coins}` }).where(eq(users.id, userId)); await tx.insert(coinTransactions).values({ userId, amount: coins, kind: "purchase", description: `Purchased ${coins} coins` }); }
    if (type === "premium") { await tx.update(users).set({ premium: true, stripeSubscriptionId: subscriptionId || null, coins: sql`${users.coins} + 10` }).where(eq(users.id, userId)); await tx.insert(coinTransactions).values({ userId, amount: 10, kind: "premium", description: "Premium monthly coins" }); }
  });
}
export async function updateProfile(userId: number, input: { name?: string; profileBio?: string; notificationsEnabled?: boolean; focus?: string; focusValidated?: boolean; focusValidationNote?: string }) { const db = await getDb(); if (!db) throw new Error("Database is not available"); await db.update(users).set(input).where(eq(users.id, userId)); return getUserById(userId); }
