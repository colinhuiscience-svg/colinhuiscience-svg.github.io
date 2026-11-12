# SKY Studio tiered membership pass

## Cloud plans
- [x] Replace Buy Me a Coffee and the old Premium offer with three SKY-owned monthly subscriptions: Wisp ($3), Nebula ($8), and Supernova ($18).
- [x] Wisp grants 30 publishing coins per month, a cloud icon beside the username, a profile accent, and no AI Concierge allowance.
- [x] Nebula grants 75 publishing coins per month, a higher-tier cloud marker, and 100 AI Concierge credits per month.
- [x] Supernova grants 150 publishing coins per month, a premium cloud marker, 300 AI credits per month, profile decoration affordances, founder DM requests, and beta-feature access affordances.
- [x] Keep one-time coin packs available at 10 coins/$2, 30 coins/$5, and 75 coins/$10.

## Entitlements and payments
- [x] Persist `planTier` on users and propagate it through email-login/session/profile payloads.
- [x] Fulfill initial checkout and recurring invoice events with tier-specific coin and AI-credit allowances; reset cancelled subscriptions to the free state.
- [x] Keep Stripe in sandbox mode, server-price products, idempotent Checkout, verified webhooks, Billing Portal cancellation, and no card data in SKY.
- [x] Remove the old support route, support card, coffee product, and Premium-only copy from the user-facing plan experience.

## Remaining configuration
- [ ] Configure Stripe test products/keys and webhook delivery in the deployment environment before accepting live sandbox purchases.
- [ ] Replace the Supernova founder-DM affordance with the final inbox workflow when founder messaging requirements are defined.
