# SKY Studio V1 pass 2

> Implementation note: the Hugging Face Inference API adapter is wired and protected by `HF_TOKEN`. The current token/account returns HTTP 402 because its Inference Provider balance is empty, so Concierge-dependent actions safely show an unavailable/pending state until credits or a different free runtime is supplied.

## Narrow product positioning
- [x] Reframe SKY around self-directed high-school and early-university students who need actionable feedback outside formal lab systems.
- [x] Replace generic researcher language with a direct value proposition: “A feedback studio for student research-in-progress—turning rough questions into testable next steps with peers and an AI research coach.”
- [x] Remove preset focus chips from signup; users type a custom focus and the AI validates whether it is a legitimate research area rather than spam or a fake/random focus.

## Authentication and live accounts
- [x] Use Manus OAuth for real login and signup, with logged-out and logged-in states.
- [x] Persist each user’s custom focus, profile edits, coin balance, premium entitlement, articles, feedback, and transactions in the managed database.
- [x] Make top-right notifications, settings, help, and profile/account controls functional with clear empty, saved, and logout states.

## Live research workspace
- [x] Load the public article feed and article detail from the database so multiple authenticated users can see live published work.
- [x] Save drafts, publish articles for exactly 1 coin, populate the library, and prevent publishing when the balance is insufficient.
- [x] Submit feedback for AI review, preserve pending/rejected states, show approved feedback, and award exactly 3 coins once for approved useful feedback.

## Free open-source AI Concierge
- [x] Integrate a small open-source model through the Hugging Face Inference API using the protected HF_TOKEN.
- [x] Use structured AI validation for custom focus legitimacy and constructive-feedback review; do not fabricate approval when the provider is unavailable.
- [x] Persist Concierge conversations and expose idea development, method feedback, and peer-comment assistance.

## Payments and economy
- [x] Enable Stripe sandbox and implement server-created Checkout Sessions for one-time coin packs, Buy Me a Coffee support, and Premium monthly subscription.
- [x] Handle checkout success, cancellation, still-processing, webhook fulfillment, and idempotent purchase records without storing card data.
- [x] Premium grants a golden cloud marker and 10 monthly coins from verified entitlement; coins remain an internal participation allowance.

## Product controls and quality
- [x] Make notifications, settings, profile editing, account/logout, shop, plans, and payment-history controls functional.
- [x] Keep mobile navigation labeled and preserve visible balance/account context.
- [x] Verify typecheck, existing auth/platform tests, database migration, production build, route manifest, and responsive Preview renders before checkpointing.

## Prototype authentication and loading mode
- [x] Show a full-screen white cinematic loader with the cloud mark centered, then animate SKY descending from behind it with depth, lighting, shimmer, and reduced-motion handling before revealing auth.
- [x] Show an accessible dark premium login form with email, password, Log in, and Remember me controls.
- [x] On login, do not authenticate or create an account; show “Login is currently unavailable. Please try again later.” after realistic loading feedback.
- [x] Persist only the remembered email locally when Remember me is selected; never persist passwords.
- [x] Logout uses the server session mutation, clears the session cookie, and returns the user to `/auth`; failures surface as a specific toast rather than a dead-end unavailable message.
- [x] Add a floating/integrated Concierge panel with loading feedback and a usable coaching response before login; the authenticated Concierge uses the server adapter and falls back to offline coaching guidance when Hugging Face returns an unavailable/credits response.
