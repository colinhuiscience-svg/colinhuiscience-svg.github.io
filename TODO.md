

## AI credit exhaustion UX fix
- [x] Keep the server-side AI credit guard and monthly reset behavior intact.
- [x] Replace raw `AI_CREDITS_EXHAUSTED` mutation errors with an actionable reset and upgrade message across Concierge, team Concierge, and paper tutor surfaces.
- [x] Refresh the displayed Concierge balance after successful responses and block stale zero-credit submissions before they reach the API.
- [x] Verify Preview health, `auth.me`, and route manifest return JSON/HTTP 200; typecheck, tests, build, and diff checks pass.
