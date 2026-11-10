# SKY Studio V1 pass 3

## Real account access and verification
- [x] Replace the Manus-only login CTA with a real SKY email/password signup and login flow backed by the managed database.
- [x] Store passwords only as strong server-side scrypt hashes; never log, return, or store plaintext passwords in browser storage.
- [x] Add hashed, one-time, 24-hour verification tokens, a `/verify-email` route, and a resend-verification action.
- [x] Block login until the email is verified and reuse the secure `webdev_app_session` cookie for authenticated tRPC procedures and logout.
- [ ] Live delivery is blocked by the configured `RESEND_API_KEY`: Resend currently rejects it with HTTP 400 `invalid API key`. Supply a valid Resend key and, for arbitrary student recipients, a verified sender/domain.

## Real Concierge inference
- [x] Send authenticated Concierge prompts and the pre-login preview to the Hugging Face chat-completions adapter with recent conversation context.
- [x] Remove stock-response fallback behavior; model failures now appear as explicit provider errors instead of canned answers.
- [x] If Hugging Face returns HTTP 402, route the same prompt to the verified managed `gemini-3.8-flash` Concierge fallback. Live smoke testing now returns generated text instead of an API mutation error; Hugging Face credits remain optional.

## Atmosphere and typography
- [x] Add the generated sky-with-clouds background as a restrained atmospheric layer behind the research workspace and auth screens.
- [x] Refine typography with DM Sans for interface/body copy and Source Serif 4 for research headings while preserving responsive contrast and scanability.
- [x] Restore and verify the complete stylesheet after a stale Preview process exposed an accidental overwrite during implementation.

## Advertisements
- [x] Generate two distinct SKY Studio advertisement versions: one focused on testable next steps and one on rough ideas plus real feedback.


## Approved research desk slice
- [x] Search ArXiv and PubMed from one authenticated SKY workspace search field and normalize results with title, authors, abstract, source, year, and full-text URL.
- [x] Open a saved or searched paper in an in-app reader surface without forcing a download; show source attribution and a fallback open-in-new-tab action.
- [x] Save papers to the user's library and persist quote annotations with yellow finding and green methodology types.
- [x] Persist side-by-side research notes per saved paper and expose an in-context tutor/glossary action that sends only the selected paper context after explicit AI-processing consent.

## Stripe sandbox security and disclosures
- [x] Keep the current test-mode catalog and display final price, currency, billing period, automatic-renewal terms, cancellation path, refund draft, and support placeholder before checkout.
- [x] Use Stripe-hosted Checkout only; never collect, store, transmit, or log raw card data, CVCs, Stripe secret keys, or webhook secrets in frontend code, logs, or database records.
- [x] Add server-side Stripe idempotency keys, signature-verified webhook handling, event deduplication, and entitlement activation only from verified webhook events.
- [x] Add Stripe Billing Portal cancellation and a protected admin payment-event view without exposing card or secret data.
- [x] Add draft Terms, Privacy, Acceptable Use, refund, cookie/consent, AI disclaimer, and go-live checklist pages labeled for qualified-lawyer review; do not claim regulatory certification.
- [x] Add explicit AI-processing consent before sending user prompts or paper context to external model providers; disclose that outputs may be inaccurate and are not professional advice.
