import { invokeLLM } from "./_core/llm";

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
const HF_MODEL = process.env.HF_MODEL || "Qwen/Qwen2.5-7B-Instruct";
const HF_URL = process.env.HF_INFERENCE_URL || "https://router.huggingface.co/v1/chat/completions";
const BUILT_IN_MODEL = process.env.MANUS_CONCIERGE_MODEL || "Qwen/Qwen2.5-7B-Instruct";
const AI_PROVIDER = process.env.AI_PROVIDER || "hybrid";
const OLLAMA_URL = process.env.OLLAMA_BASE_URL || "http://ollama:11434/v1/chat/completions";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "sky-qwen-guide";
export function conciergeProviderStatus() {
  return { provider: AI_PROVIDER, primaryModel: AI_PROVIDER === "ollama" ? OLLAMA_MODEL : HF_MODEL, fallbackModel: BUILT_IN_MODEL, isQwenConfigured: [HF_MODEL, OLLAMA_MODEL, BUILT_IN_MODEL].some(model => model.toLowerCase().includes("qwen")) };
}

async function callHuggingFace(messages: ChatMessage[], maxTokens = 220) {
  const token = process.env.HF_TOKEN;
  if (!token) throw new Error("HF_TOKEN is not configured");
  const response = await fetch(HF_URL, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ model: HF_MODEL, messages, max_tokens: maxTokens, temperature: 0.2 }) });
  if (response.status === 503) { await new Promise(resolve => setTimeout(resolve, 5000)); const retry = await fetch(HF_URL, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ model: HF_MODEL, messages, max_tokens: maxTokens, temperature: 0.2 }) }); if (!retry.ok) throw new Error(`Hugging Face model unavailable: ${retry.status}`); return readCompletion(await retry.json()); }
  if (!response.ok) throw new Error(`Hugging Face request failed: ${response.status} ${await response.text()}`);
  return readCompletion(await response.json());
}
async function callOllama(messages: ChatMessage[], maxTokens: number) {
  const response = await fetch(OLLAMA_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model: OLLAMA_MODEL, messages, max_tokens: maxTokens, temperature: 0.2, stream: false }) });
  if (!response.ok) throw new Error(`Ollama request failed: ${response.status} ${await response.text()}`);
  return readCompletion(await response.json());
}
function readCompletion(payload: any) { const content = payload?.choices?.[0]?.message?.content; if (typeof content !== "string" || !content.trim()) throw new Error("LLM provider returned no completion"); return content.trim(); }
async function callBuiltIn(messages: ChatMessage[], maxTokens: number) {
  const response = await invokeLLM({ model: BUILT_IN_MODEL, messages, maxTokens });
  const content = response?.choices?.[0]?.message?.content;
  const text = typeof content === "string" ? content : Array.isArray(content) ? content.filter(part => part?.type === "text").map(part => part.text).join("\n") : "";
  if (!text.trim()) throw new Error("Built-in Concierge returned no completion");
  return text.trim();
}
async function callModel(messages: ChatMessage[], maxTokens = 220) {
  if (AI_PROVIDER === "ollama") return callOllama(messages, maxTokens);
  try {
    return await callHuggingFace(messages, maxTokens);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (AI_PROVIDER !== "hybrid" || !message.includes("402")) throw error;
    console.warn("Hugging Face inference credits unavailable; using the configured Qwen Concierge fallback.");
    return callBuiltIn(messages, maxTokens);
  }
}
function parseJson<T>(text: string): T { const cleaned = text.replace(/```json|```/g, "").trim(); const start = cleaned.indexOf("{"); const end = cleaned.lastIndexOf("}"); if (start < 0 || end <= start) throw new Error("AI response was not JSON"); return JSON.parse(cleaned.slice(start, end + 1)) as T; }

export async function evaluateFocus(focus: string) {
  const raw = await callModel([{ role: "system", content: "You are SKY's focus-confirmation validator. Decide only whether the user's proposed focus is a legitimate research area. Do not brainstorm, expand, recommend a topic, or write an essay. Accept real academic, scientific, technical, social-science, humanities, design, or interdisciplinary areas. Reject spam, jokes, insults, random characters, advertising, and meaningless strings. Return only compact JSON with no explanation outside the object." }, { role: "user", content: `Evaluate this proposed focus: ${focus}\nReturn exactly {"valid":true|false,"normalizedFocus":"...","reason":"one short sentence"}.` }], 600);
  const result = parseJson<{ valid?: boolean; normalizedFocus?: string; reason?: string }>(raw);
  return { valid: result.valid === true && Boolean(result.normalizedFocus?.trim()), normalizedFocus: (result.normalizedFocus || focus).trim().slice(0, 160), reason: (result.reason || "Focus reviewed by the open-source Concierge.").slice(0, 500) };
}

export async function reviewFeedback(article: { title: string; abstract: string; body: string }, comment: string) {
  const raw = await callModel([{ role: "system", content: "You review feedback on student research. Constructive feedback identifies something specific, explains why it matters, and suggests a testable next step. Reject vague praise, insults, personal attacks, spam, or comments unrelated to the work. Return only compact JSON with no explanation outside the object." }, { role: "user", content: `Article title: ${article.title}\nArticle context: ${article.abstract}\n${article.body.slice(0, 1800)}\n\nFeedback: ${comment}\nReturn exactly {"approved":true|false,"score":0-100,"reason":"one short sentence explaining the decision"}.` }], 600);
  const result = parseJson<{ approved?: boolean; score?: number; reason?: string }>(raw); const score = Math.max(0, Math.min(100, Number(result.score) || 0));
  return { approved: result.approved === true && score >= 60, score, reason: (result.reason || "The Concierge reviewed this response.").slice(0, 500) };
}

export async function conciergeReply(history: Array<{ role: "user" | "assistant"; content: string }>, prompt: string) {
  return callModel([{ role: "system", content: "You are SKY Concierge, a guide-only research coach for self-directed high-school and early-university students. Never invent research ideas for the user, never turn a vague prompt into a new topic on your own, and never write a full essay, paper, literature review, or submission-ready section. Use the user's own idea as the starting point. Ask one or two clarifying questions, identify assumptions, suggest a method or next test, and offer outlines or sentence starters only when requested. You may explain concepts briefly, but keep the user doing the thinking and writing. Do not pretend to be a credentialed expert, do not fabricate sources, and do not publish on the user's behalf. Respond directly to the latest message and finish every response completely." }, ...history.slice(-8), { role: "user", content: prompt }], 900);
}
