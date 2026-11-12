import { boolean, int, mysqlEnum, mysqlTable, text, timestamp, varchar, index, uniqueIndex } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  passwordHash: varchar("passwordHash", { length: 255 }),
  emailVerifiedAt: timestamp("emailVerifiedAt"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  focus: varchar("focus", { length: 160 }),
  focusValidated: boolean("focusValidated").default(false).notNull(),
  focusValidationNote: text("focusValidationNote"),
  profileBio: text("profileBio"),
  notificationsEnabled: boolean("notificationsEnabled").default(true).notNull(),
  aiProcessingConsent: boolean("aiProcessingConsent").default(false).notNull(),
  aiCredits: int("aiCredits").default(0).notNull(),
  aiCreditsResetAt: timestamp("aiCreditsResetAt"),
  coins: int("coins").default(10).notNull(),
  premium: boolean("premium").default(false).notNull(),
  planTier: mysqlEnum("planTier", ["free", "wisp", "nebula", "supernova"]).default("free").notNull(),
  stripeCustomerId: varchar("stripeCustomerId", { length: 128 }),
  stripeSubscriptionId: varchar("stripeSubscriptionId", { length: 128 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
}, (table) => ({ emailIdx: index("users_email_idx").on(table.email) }));

export const emailVerificationTokens = mysqlTable("emailVerificationTokens", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id),
  tokenHash: varchar("tokenHash", { length: 128 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  consumedAt: timestamp("consumedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({ userIdx: index("email_verification_user_idx").on(table.userId, table.createdAt) }));

export const articles = mysqlTable("articles", {
  id: int("id").autoincrement().primaryKey(),
  authorId: int("authorId").notNull().references(() => users.id),
  title: varchar("title", { length: 240 }).notNull(),
  abstract: text("abstract"),
  body: text("body").notNull(),
  focus: varchar("focus", { length: 160 }).notNull(),
  tags: text("tags"),
  status: mysqlEnum("status", ["draft", "published"]).default("draft").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  publishedAt: timestamp("publishedAt"),
}, (table) => ({
  authorStatusIdx: index("articles_author_status_idx").on(table.authorId, table.status),
  publishedIdx: index("articles_published_idx").on(table.status, table.publishedAt),
}));

export const feedback = mysqlTable("feedback", {
  id: int("id").autoincrement().primaryKey(),
  articleId: int("articleId").notNull().references(() => articles.id),
  authorId: int("authorId").notNull().references(() => users.id),
  body: text("body").notNull(),
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  aiScore: int("aiScore"),
  aiReason: text("aiReason"),
  rewardAmount: int("rewardAmount").default(0).notNull(),
  rewardedAt: timestamp("rewardedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  articleIdx: index("feedback_article_idx").on(table.articleId, table.status),
  authorIdx: index("feedback_author_idx").on(table.authorId),
}));

export const coinTransactions = mysqlTable("coinTransactions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id),
  amount: int("amount").notNull(),
  kind: varchar("kind", { length: 64 }).notNull(),
  description: text("description").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({ userIdx: index("coin_transactions_user_idx").on(table.userId, table.createdAt) }));

export const conciergeMessages = mysqlTable("conciergeMessages", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id),
  role: mysqlEnum("role", ["user", "assistant"]).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({ userIdx: index("concierge_messages_user_idx").on(table.userId, table.createdAt) }));

export const savedPapers = mysqlTable("savedPapers", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id),
  source: mysqlEnum("source", ["arxiv", "pubmed"]).notNull(),
  externalId: varchar("externalId", { length: 160 }).notNull(),
  title: text("title").notNull(),
  authors: text("authors").notNull(),
  abstract: text("abstract"),
  year: int("year"),
  url: text("url").notNull(),
  pdfUrl: text("pdfUrl"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({ userSourceIdx: uniqueIndex("saved_papers_user_source_idx").on(table.userId, table.source, table.externalId), userIdx: index("saved_papers_user_idx").on(table.userId, table.updatedAt) }));

export const paperAnnotations = mysqlTable("paperAnnotations", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id),
  paperId: int("paperId").notNull().references(() => savedPapers.id),
  quote: text("quote").notNull(),
  color: mysqlEnum("color", ["yellow", "green"]).notNull(),
  note: text("note"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({ paperIdx: index("paper_annotations_paper_idx").on(table.paperId, table.createdAt), userIdx: index("paper_annotations_user_idx").on(table.userId) }));

export const researchNotes = mysqlTable("researchNotes", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id),
  paperId: int("paperId").notNull().references(() => savedPapers.id),
  content: text("content").notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({ paperUserIdx: uniqueIndex("research_notes_paper_user_idx").on(table.paperId, table.userId) }));

export const purchases = mysqlTable("purchases", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id),
  kind: mysqlEnum("kind", ["coin_pack", "coffee", "premium"]).notNull(),
  planTier: mysqlEnum("planTier", ["free", "wisp", "nebula", "supernova"]).default("free"),
  amountCents: int("amountCents").notNull(),
  coinAmount: int("coinAmount").default(0).notNull(),
  stripeSessionId: varchar("stripeSessionId", { length: 128 }),
  stripeSubscriptionId: varchar("stripeSubscriptionId", { length: 128 }),
  checkoutIdempotencyKey: varchar("checkoutIdempotencyKey", { length: 128 }),
  stripeCheckoutUrl: text("stripeCheckoutUrl"),
  status: mysqlEnum("status", ["processing", "succeeded", "cancelled", "failed"]).default("processing").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({ sessionIdx: uniqueIndex("purchases_session_idx").on(table.stripeSessionId), checkoutIdempotencyIdx: uniqueIndex("purchases_checkout_idempotency_idx").on(table.checkoutIdempotencyKey), userIdx: index("purchases_user_idx").on(table.userId, table.createdAt) }));

export const stripeEvents = mysqlTable("stripeEvents", {
  id: varchar("id", { length: 128 }).primaryKey(),
  type: varchar("type", { length: 128 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Article = typeof articles.$inferSelect;
export type Feedback = typeof feedback.$inferSelect;
export type CoinTransaction = typeof coinTransactions.$inferSelect;
export type ConciergeMessage = typeof conciergeMessages.$inferSelect;
export type SavedPaper = typeof savedPapers.$inferSelect;
export type PaperAnnotation = typeof paperAnnotations.$inferSelect;
export type ResearchNote = typeof researchNotes.$inferSelect;
export type Purchase = typeof purchases.$inferSelect;
