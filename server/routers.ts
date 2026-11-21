import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import * as db from "./db";
import { conciergeReply, evaluateFocus, reviewFeedback } from "./ai";
import { createBillingPortalSession, createCheckoutSession, PRODUCTS, type ProductId } from "./stripe";
import { systemRouter } from "./_core/systemRouter";
import { loginWithEmail, resendVerificationEmail, signupWithEmail, verifyEmail } from "./emailAuth";
import { searchResearch } from "./research";

const articleInput = z.object({ id: z.number().optional(), title: z.string().min(1).max(240), abstract: z.string().max(3000).optional(), body: z.string().min(1), focus: z.string().min(2).max(160), tags: z.array(z.string().max(60)).max(8).default([]) });

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    signup: publicProcedure.input(z.object({ email: z.string().email().max(320), password: z.string().min(8).max(128), name: z.string().trim().min(1).max(120).optional(), ageConfirmed: z.literal(true), termsAccepted: z.literal(true) })).mutation(({ ctx, input }) => signupWithEmail(ctx.req, input)),
    login: publicProcedure.input(z.object({ email: z.string().email().max(320), password: z.string().min(8).max(128) })).mutation(({ ctx, input }) => loginWithEmail(ctx.req, ctx.res, input)),
    resendVerification: publicProcedure.input(z.object({ email: z.string().email().max(320) })).mutation(({ ctx, input }) => resendVerificationEmail(ctx.req, input.email)),
    verifyEmail: publicProcedure.input(z.object({ token: z.string().min(20).max(256) })).mutation(({ input }) => verifyEmail(input.token)),
    logout: publicProcedure.mutation(({ ctx }) => { const cookieOptions = getSessionCookieOptions(ctx.req); ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 }); return { success: true } as const; }),
  }),
  articles: router({ list: publicProcedure.query(() => db.listPublishedArticles()), byId: publicProcedure.input(z.object({ id: z.number() })).query(({ input }) => db.getArticleById(input.id)), drafts: protectedProcedure.query(({ ctx }) => db.listUserDrafts(ctx.user.id)), mine: protectedProcedure.query(({ ctx }) => db.listUserArticles(ctx.user.id)), saveDraft: protectedProcedure.input(articleInput).mutation(({ ctx, input }) => db.saveDraft(ctx.user.id, input)), publish: protectedProcedure.input(articleInput).mutation(({ ctx, input }) => db.publishArticle(ctx.user.id, input)) }),
  feedback: router({ submit: protectedProcedure.input(z.object({ articleId: z.number(), body: z.string().min(20).max(4000) })).mutation(async ({ ctx, input }) => { const article = await db.getArticleById(input.articleId); if (!article) throw new Error("ARTICLE_NOT_FOUND"); try { const review = await reviewFeedback({ title: article.title, abstract: article.excerpt, body: article.body }, input.body); return db.addFeedback(ctx.user.id, input.articleId, input.body, review); } catch { return db.addPendingFeedback(ctx.user.id, input.articleId, input.body, "The open-source Concierge is temporarily unavailable. This feedback is saved pending review and earns no coins yet."); } }) }),
  focus: router({ validate: protectedProcedure.input(z.object({ focus: z.string().min(2).max(160) })).mutation(async ({ ctx, input }) => { let result; try { result = await evaluateFocus(input.focus); } catch { return { valid: false, normalizedFocus: input.focus, reason: "The open-source Concierge is temporarily unavailable. Please try again." }; } if (!result.valid) return result; const user = await db.updateProfile(ctx.user.id, { focus: result.normalizedFocus, focusValidated: true, focusValidationNote: result.reason }); return { ...result, user }; }) }),
  profile: router({ me: protectedProcedure.query(({ ctx }) => db.getUserById(ctx.user.id)), update: protectedProcedure.input(z.object({ name: z.string().min(1).max(120).optional(), profileBio: z.string().max(1000).optional(), notificationsEnabled: z.boolean().optional(), aiProcessingConsent: z.boolean().optional() })).mutation(({ ctx, input }) => db.updateProfile(ctx.user.id, input)), transactions: protectedProcedure.query(({ ctx }) => db.listTransactions(ctx.user.id)), purchases: protectedProcedure.query(({ ctx }) => db.listPurchases(ctx.user.id)) }),
  concierge: router({
    preview: publicProcedure.input(z.object({ prompt: z.string().min(1).max(1200) })).mutation(({ input }) => conciergeReply([], input.prompt)),
    history: protectedProcedure.query(({ ctx }) => db.listConciergeMessages(ctx.user.id)),
    send: protectedProcedure.input(z.object({ prompt: z.string().min(1).max(4000) })).mutation(async ({ ctx, input }) => { const currentUser = await db.getUserById(ctx.user.id); if (!currentUser?.aiProcessingConsent) throw new Error("AI_CONSENT_REQUIRED"); const credit = await db.consumeAiCredit(ctx.user.id); const previous = await db.listConciergeMessages(ctx.user.id); try { const reply = await conciergeReply(previous.map(item => ({ role: item.role, content: item.content })), input.prompt); await db.addConciergeTurn(ctx.user.id, input.prompt, reply); return { reply, creditsRemaining: credit.creditsRemaining, resetAt: credit.resetAt }; } catch (error) { await db.refundAiCredit(ctx.user.id); throw new Error(`CONCIERGE_PROVIDER_ERROR:${error instanceof Error ? error.message : "unknown"}`); } }),
  }),
  research: router({
    search: protectedProcedure.input(z.object({ query: z.string().min(2).max(240), source: z.enum(["all", "arxiv", "pubmed"]).default("all") })).query(({ input }) => searchResearch(input.query, input.source)),
    library: protectedProcedure.query(({ ctx }) => db.listSavedPapers(ctx.user.id)),
    save: protectedProcedure.input(z.object({ source: z.enum(["arxiv", "pubmed"]), externalId: z.string().min(1).max(160), title: z.string().min(1).max(500), authors: z.string().max(2000), abstract: z.string().max(10000), year: z.number().nullable(), url: z.string().url(), pdfUrl: z.string().url().nullable() })).mutation(({ ctx, input }) => db.savePaper(ctx.user.id, input)),
    annotations: protectedProcedure.input(z.object({ paperId: z.number() })).query(({ ctx, input }) => db.listPaperAnnotations(ctx.user.id, input.paperId)),
    annotate: protectedProcedure.input(z.object({ paperId: z.number(), quote: z.string().min(1).max(5000), color: z.enum(["yellow", "green"]), note: z.string().max(1000).optional() })).mutation(({ ctx, input }) => db.addPaperAnnotation(ctx.user.id, input.paperId, input)),
    note: protectedProcedure.input(z.object({ paperId: z.number() })).query(({ ctx, input }) => db.getResearchNote(ctx.user.id, input.paperId)),
    saveNote: protectedProcedure.input(z.object({ paperId: z.number(), content: z.string().max(30000) })).mutation(({ ctx, input }) => db.saveResearchNote(ctx.user.id, input.paperId, input.content)),
    tutor: protectedProcedure.input(z.object({ paperId: z.number(), quote: z.string().min(1).max(5000), question: z.string().min(1).max(1500) })).mutation(async ({ ctx, input }) => { const currentUser = await db.getUserById(ctx.user.id); if (!currentUser?.aiProcessingConsent) throw new Error("AI_CONSENT_REQUIRED"); const paper = await db.getSavedPaper(ctx.user.id, input.paperId); if (!paper) throw new Error("PAPER_NOT_FOUND"); const credit = await db.consumeAiCredit(ctx.user.id); try { const answer = await conciergeReply([], `Paper: ${paper.title}\nAuthors: ${paper.authors}\nAbstract: ${paper.abstract || "Not available"}\nSelected passage: ${input.quote}\n\nTutor question: ${input.question}`); return { answer, creditsRemaining: credit.creditsRemaining, resetAt: credit.resetAt }; } catch (error) { await db.refundAiCredit(ctx.user.id); throw new Error(`CONCIERGE_PROVIDER_ERROR:${error instanceof Error ? error.message : "unknown"}`); } }),
  }),
  partnerships: router({
    request: protectedProcedure.input(z.object({ recipientId: z.number(), articleId: z.number().optional() })).mutation(({ ctx, input }) => db.requestPartnership(ctx.user.id, input.recipientId, input.articleId)),
    incoming: protectedProcedure.query(({ ctx }) => db.listPartnershipRequests(ctx.user.id)),
    accept: protectedProcedure.input(z.object({ requestId: z.number() })).mutation(({ ctx, input }) => db.acceptPartnership(ctx.user.id, input.requestId)),
    reject: protectedProcedure.input(z.object({ requestId: z.number() })).mutation(({ ctx, input }) => db.rejectPartnership(ctx.user.id, input.requestId)),
    usage: protectedProcedure.query(async ({ ctx }) => { const user = await db.getUserById(ctx.user.id); const usage = await db.partnershipUsage(ctx.user.id); return { ...usage, limit: db.partnershipLimit(user?.planTier) }; }),
  }),
  teams: router({
    list: protectedProcedure.query(({ ctx }) => db.listTeams(ctx.user.id)),
    messages: protectedProcedure.input(z.object({ teamId: z.number() })).query(async ({ ctx, input }) => { if (!(await db.isTeamMember(ctx.user.id, input.teamId))) throw new Error("TEAM_FORBIDDEN"); return db.listTeamMessages(input.teamId); }),
    send: protectedProcedure.input(z.object({ teamId: z.number(), prompt: z.string().min(1).max(4000) })).mutation(async ({ ctx, input }) => { const user = await db.getUserById(ctx.user.id); if (!user || !user.premium || user.planTier === "free") throw new Error("TEAM_CONCIERGE_PLAN_REQUIRED"); if (!(await db.isTeamMember(ctx.user.id, input.teamId))) throw new Error("TEAM_FORBIDDEN"); const messages = await db.listTeamMessages(input.teamId); const credit = await db.consumeAiCredit(ctx.user.id); try { const reply = await conciergeReply(messages.map(item => ({ role: item.message.role, content: item.message.content })), input.prompt); await db.addTeamConciergeTurn(input.teamId, ctx.user.id, input.prompt, reply); return { reply, creditsRemaining: credit.creditsRemaining, resetAt: credit.resetAt }; } catch (error) { await db.refundAiCredit(ctx.user.id); throw new Error(`CONCIERGE_PROVIDER_ERROR:${error instanceof Error ? error.message : "unknown"}`); } }),
  }),
  testers: router({
    status: protectedProcedure.query(async ({ ctx }) => { const user = await db.getUserById(ctx.user.id); const registration = await db.getTesterRegistration(ctx.user.id); return { eligibility: db.testerEligibility(user?.planTier, user?.emailVerifiedAt), planTier: user?.planTier || "free", registration }; }),
    register: protectedProcedure.input(z.object({ track: z.enum(["alpha", "beta"]), interests: z.string().min(2).max(1000), device: z.string().min(2).max(160), availability: z.string().min(2).max(160), consent: z.literal(true) })).mutation(({ ctx, input }) => db.registerTester(ctx.user.id, input)),
  }),
  payments: router({ products: publicProcedure.query(() => Object.entries(PRODUCTS).map(([id, product]) => ({ id, ...product }))), checkout: protectedProcedure.input(z.object({ productId: z.enum(["coin10", "coin30", "coin75", "wisp", "nebula", "supernova"]), origin: z.string().url(), attemptId: z.string().uuid() })).mutation(async ({ ctx, input }) => { const product = PRODUCTS[input.productId as ProductId]; const checkout = await createCheckoutSession({ productId: input.productId as ProductId, userId: ctx.user.id, email: ctx.user.email, origin: input.origin, idempotencyKey: input.attemptId }); await db.createPendingPurchase(ctx.user.id, product.kind, product.amountCents, product.coins, checkout.sessionId, input.attemptId, checkout.url, product.planTier); return checkout; }), portal: protectedProcedure.input(z.object({ origin: z.string().url() })).mutation(({ ctx, input }) => { if (!ctx.user.stripeCustomerId) throw new Error("STRIPE_CUSTOMER_NOT_READY"); return createBillingPortalSession({ customerId: ctx.user.stripeCustomerId, origin: input.origin }); }), adminEvents: protectedProcedure.query(({ ctx }) => { if (ctx.user.role !== "admin") throw new Error("FORBIDDEN"); return db.listStripeEvents(); }) }),
});
export type AppRouter = typeof appRouter;
