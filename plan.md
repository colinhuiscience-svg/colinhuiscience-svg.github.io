# SKY Studio V1 pass 2

## Product direction

SKY is a feedback studio for self-directed high-school and early-university students who are learning in public and need actionable peer feedback outside formal lab systems. It is not a general academic publishing system and does not target every professional researcher.

Positioning: “A feedback studio for student research-in-progress—turning rough questions into testable next steps with peers and an AI research coach.”

The product should answer the instructor’s questions directly:
- Customer segment: students doing independent or school-based projects who lack access to formal mentors, labs, and credible peer review.
- High-level concept: “A workshop for unfinished student research,” not a blog or token marketplace.
- Revenue: premium subscription and optional one-time support/coin top-ups fund moderation, hosted AI inference, and storage; coins are an internal participation allowance, not the core value proposition.
- Differentiator: a structured loop that combines research-in-progress publishing, constructive-feedback evaluation, visible next-step prompts, and a student-specific AI coach in one workspace.

## Implementation approach

Enable the managed Server and MySQL capabilities. Keep Manus OAuth as the application authentication provider and preserve the starter’s session cookie contract. Extend the users table with focus, coin balance, premium status, and profile metadata. Add durable articles, feedback, coin transactions, AI conversations, and payment records with additive Drizzle migrations.

Add protected tRPC procedures for the live feed, focus validation, article drafts/publishing, feedback review/rewards, profile/settings updates, Concierge chat, and Stripe checkout/status. Public article discovery remains readable without login; mutations require an authenticated user. All coin changes happen server-side in a transaction and are recorded in the ledger.

Integrate Hugging Face Inference API through a server-only adapter using the protected HF_TOKEN and a small open-source instruction model. Prompt the model to return structured JSON for focus legitimacy and constructive-feedback review. If Hugging Face is temporarily unavailable, preserve the submission as pending and explain the retry state rather than fabricating approval.

Enable Stripe sandbox. Store only the minimum fulfillment metadata needed for idempotent purchase/subscription handling; never store card details. Provide checkout, success, cancellation, processing, and purchase-history states. Premium fulfillment grants the cloud marker and monthly coins from a verified server-side entitlement.

## Project structure

- `client/src/pages/Home.tsx`: authenticated workspace UI and live query/mutation wiring.
- `client/src/pages/Auth.tsx`: logged-out login/signup explanation and Manus OAuth CTA.
- `client/src/lib/trpc.ts`: existing typed API client.
- `server/routers.ts`: protected product API and Stripe checkout/status procedures.
- `server/db.ts`: Drizzle queries and transactional economy helpers.
- `server/ai.ts`: Hugging Face open-source Concierge adapter and JSON validation.
- `drizzle/schema.ts`, `drizzle/*.sql`: durable schema and additive migrations.
- `server/_core/index.ts`: health, OAuth, tRPC, and Stripe webhook route.
- `client/public/manus-routes.json`: route declarations for `/`, `/auth`, `/article/:id`, and `/404`.

## Design continuation

Design movement: quiet editorial research workstation with a lab-notebook backbone.

Core principles: useful density, visible provenance, calm feedback loops, and no social-performance gamification.

Color philosophy: warm paper and ink establish credibility, sky blue makes the Concierge feel close but not loud, mint signals constructive progress, and gold is reserved for verified premium/support states.

Layout paradigm: persistent workspace rail plus a single reading/writing column and a narrow evidence rail; article pages behave like annotated lab notes rather than feed cards.

Signature elements: cloud mark, usefulness score, and ledger-style economy labels.

Interaction philosophy: every meaningful action reports what changed—pending review, approved reward, saved draft, verified purchase, or login state.

Animation: short opacity/translate transitions only for toast, modal, and pending-review states; respect reduced motion and never animate research content for attention.

Typography: Space Grotesk for headings and Inter for interface/body copy; compact eyebrow labels support scanning without making the app feel corporate.

Brand essence: a trustworthy workshop for unfinished student research; calm, specific, generous.

Brand voice examples: “Make the next step testable.” / “Leave feedback the author can use.”

Wordmark & logo: the existing cloud mark paired with a compact SKY wordmark.

Signature brand color: pale sky blue `#b9e1ef` with deep ink `#101820`.
