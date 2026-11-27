# SKY Studio

React / Express / tRPC / Drizzle starter, adapted from the Sandbox web-db-user template.

- `pnpm dev`: development server; honors `PORT` (default 3000).
- `pnpm build` / `pnpm start`: build and serve `dist/index.js` and `dist/public/`.
- `pnpm db:migrate`: apply checked-in migrations. `pnpm db:push`: generate and apply new schema changes.
- `pnpm check` / `pnpm test`: types and application tests.

## Free self-hosted Qwen Concierge

SKY uses only a self-hosted Qwen model through Ollama's OpenAI-compatible endpoint. It does not call Hugging Face or a managed LLM fallback. The default compose setup uses the `sky-qwen-guide` model built from `qwen3:4b` in `ollama/Modelfile`.

```bash
docker compose -f docker-compose.ollama.yml up -d
docker compose -f docker-compose.ollama.yml exec ollama ollama pull qwen3:4b
docker compose -f docker-compose.ollama.yml exec ollama ollama create sky-qwen-guide -f /sky-ollama/Modelfile
```

The SKY service connects with:

```env
QWEN_BASE_URL=http://ollama:11434/v1/chat/completions
QWEN_MODEL=sky-qwen-guide
```

Self-hosting removes per-prompt provider charges and external token allowances. It is not literally unlimited: throughput, simultaneous users, context length, and response time are limited by the host's CPU, RAM, storage, and optional GPU. If the Qwen endpoint is offline, SKY reports the Concierge as unavailable and refunds any consumed Concierge credit.

Platform login, storage, payments and service contracts live in the Webdev shared references. `server/_core/publicConfig.ts` exposes only named public runtime values; private keys stay server-side. The platform serves managed `/manus-storage/` assets; the application does not register a second proxy.
