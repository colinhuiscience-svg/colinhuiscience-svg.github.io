

## API HTML-fallback regression fix
- [x] Retry one transient HTML/network response in the tRPC transport during Preview restarts so API queries and mutations do not attempt to parse `<!doctype html>` as JSON.
- [x] Verify live Preview health, `auth.me`, and the route manifest all return HTTP 200 JSON responses.
- [x] Typecheck, regression tests, production build, and whitespace checks pass.
