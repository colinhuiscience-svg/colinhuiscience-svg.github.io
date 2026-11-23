

## Student-to-student advertising
- [x] Reframe the public homepage as “Built by students, for students,” with peer feedback and student research language in the hero, proof row, FAQ, and About placeholder.
- [x] Reframe the Reel hook, peer-feedback scene, and CTA around a student-made research room for student researchers.
- [x] Rerender the 15-second image-led Reel locally at 720×1260 H.264/AAC without using new generative-video credits.

## Typography refresh
- [x] Replace generic Inter + Space Grotesk usage with IBM Plex Sans, Newsreader, and IBM Plex Mono roles across the app; update the deterministic Reel renderer to use local Liberation font fallbacks.
- [x] Save the typography research and source URLs in `typography-research.md`.

## UI refinement pass
- [x] Replace the public homepage three-card feature grid with a numbered editorial feature sequence and remove decorative checkmark proof bullets.
- [x] Remove active gradient washes, reduce shadow-heavy surfaces and pill controls, and retain the cloud image as the atmospheric background.
- [x] Add transform-only press feedback, scale .97 entrances, reduced-motion handling, and no hover lift on frequent research actions.
- [x] Add a red invalid-password state with a 360ms shake and convert the Help accordion to an in-place height transition.
- [x] Replace plan emoji badges with typographic tier marks.

## Legal safeguards and vertical rhythm
- [x] Require age eligibility and Terms/Privacy acceptance at signup, persist acknowledgement timestamps, and generate migration 0010.
- [x] Disclose recurring monthly renewal and Stripe cancellation terms beside paid plan actions.
- [x] Document that session replay and marketing email are absent from the prototype; add draft DMCA/copyright reporting and safe-harbor launch guidance.
- [x] Normalize shared line-height and spacing roles, including the public homepage hero flow.
- [ ] Obtain qualified lawyer review before live launch; do not treat prototype policy text as legal advice.

## Beta access and owner operations
- [x] Add ten single-use beta invite codes; beta-code accounts are auto-verified, receive free Supernova during beta, and remain after public deployment.
- [x] Add a server-only owner access code, protected owner route, timeframe-filtered article analytics, account/feedback/donation metrics, and an owner-controlled beta/public phase switch.
- [x] Keep beta/public phase state in the database and apply reviewed migration 0011 to the shared database.

## Community achievement and support
- [x] Compute server-side badges for 10 published articles, 10 approved comments, beta testers, and donors; expose them on profiles, articles, and feedback surfaces.
- [x] Add optional Stripe donations with a $1 minimum, no product benefit, and a donor heart badge.
