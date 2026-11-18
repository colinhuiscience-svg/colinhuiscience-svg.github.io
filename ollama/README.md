# SKY Qwen Concierge

This directory defines the local Qwen-backed Concierge runtime.

## Current prototype

`Modelfile` creates `sky-qwen-guide` from `qwen3:4b`. The system instruction is intentionally guide-only: it asks questions, identifies assumptions, suggests tests and methods, and avoids inventing ideas or writing full essays.

This is behavior tuning through a Modelfile, not a weight-level fine-tune. A true LoRA/QLoRA fine-tune should only be added after SKY has a reviewed, consented dataset of high-quality guide interactions.

## Build the local model

```bash
ollama pull qwen3:4b
ollama create sky-qwen-guide -f ollama/Modelfile
ollama run sky-qwen-guide
```

For the Docker service, run the `ollama/ollama` container first, copy or mount this Modelfile into the container, then create the model inside the persistent container volume:

```bash
docker exec -i ollama ollama pull qwen3:4b
docker exec -i ollama ollama create sky-qwen-guide -f /path/in/container/Modelfile
```

Set the SKY server to use it:

```env
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://ollama:11434/v1/chat/completions
OLLAMA_MODEL=sky-qwen-guide
```

When `AI_PROVIDER=ollama`, SKY does not call Hugging Face or the Manus managed fallback. If Ollama is unavailable, the request fails honestly and any consumed user credit is refunded by the existing server procedure.

## Focus confirmation

Focus confirmation remains a separate structured task in `server/ai.ts`. It uses Qwen with a JSON decision prompt and is explicitly instructed not to brainstorm or expand a focus. The application validates the returned shape before saving a user focus.
