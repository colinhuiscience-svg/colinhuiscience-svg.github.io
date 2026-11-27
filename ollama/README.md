# SKY Qwen Concierge runtime

This directory defines the local Qwen-backed Concierge runtime. `Modelfile` creates `sky-qwen-guide` from `qwen3:4b`. The system instruction is guide-only: it asks questions, identifies assumptions, suggests tests and methods, and avoids inventing ideas or writing full essays.

## Build the local model

```bash
ollama pull qwen3:4b
ollama create sky-qwen-guide -f ollama/Modelfile
ollama run sky-qwen-guide
```

## Docker compose

From the SKY Studio repository:

```bash
docker compose -f docker-compose.ollama.yml up -d
docker compose -f docker-compose.ollama.yml exec ollama ollama pull qwen3:4b
docker compose -f docker-compose.ollama.yml exec ollama ollama create sky-qwen-guide -f /sky-ollama/Modelfile
```

The app uses the OpenAI-compatible endpoint and these server-side variables:

```env
QWEN_BASE_URL=http://ollama:11434/v1/chat/completions
QWEN_MODEL=sky-qwen-guide
```

SKY sends focus validation, feedback review, and Concierge chat only to this self-hosted Qwen endpoint. There is no Hugging Face, managed-model, or alternate-provider fallback. A true LoRA/QLoRA fine-tune should only be added after SKY has a reviewed, consented dataset of high-quality guide interactions.
