
## Qwen guide-only Concierge
- [x] Add an `AI_PROVIDER=ollama` mode using Qwen3 4B through Ollama’s OpenAI-compatible chat endpoint.
- [x] Add a SKY-specific `sky-qwen-guide` Modelfile that forbids unsolicited idea generation and full essay writing.
- [x] Tighten Concierge prompts to guide from the user’s own idea, ask clarifying questions, identify assumptions, and suggest tests/methods.
- [x] Use the same Qwen provider for structured focus confirmation without brainstorming or expanding the focus.
- [x] Keep Preview’s existing provider mode unchanged and make Ollama production mode bypass Hugging Face and Manus fallbacks.
- [ ] Collect and review a consented dataset before adding a real LoRA/QLoRA weight fine-tune; the current Modelfile is behavior tuning, not a claimed fine-tune.
