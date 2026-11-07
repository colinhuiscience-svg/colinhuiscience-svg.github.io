type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
const HF_MODEL = process.env.HF_MODEL || "google/gemma-3-4b-it";
const HF_URL = process.env.HF_INFERENCE_URL || "https://router.huggingface.co/v1/chat/completions";

async function callHuggingFace(messages: ChatMessage[], maxTokens = 220) {
  const token = process.env.HF_TOKEN;
  if (!token) throw new Error("HF_TOKEN is not configured");
  const response = await fetch(HF_URL, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ model: HF_MODEL, messages, max_tokens: maxTokens, temperature: 0.2 }) });
  if (response.status === 503) { await new Promise(resolve => setTimeout(resolve, 5000)); const retry = await fetch(HF_URL, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ model: HF_MODEL, messages, max_tokens: maxTokens, temperature: 0.2 }) }); if (!retry.ok) throw new Error(`Hugging Face model unavailable: ${retry.status}`); return readCompletion(await retry.json()); }
  if (!response.ok) throw new Error(`Hugging Face request failed: ${response.status} ${await response.text()}`);
  return readCompletion(await response.json());
}
function readCompletion(payload: any) { const content = payload?.choices?.[0]?.message?.content; if (typeof content !== "string" || !content.trim()) throw new Error("Hugging Face returned no completion"); return content.trim(); }
function parseJson<T>(text: string): T { const cleaned = text.replace(/```json|```/g, "").trim(); const start = cleaned.indexOf("{"); const end = cleaned.lastIndexOf("}"); if (start < 0 || end <= start) throw new Error("AI response was not JSON"); return JSON.parse(cleaned.slice(start, end + 1)) as T; }

export async function evaluateFocus(focus: string) {
  const raw = await callHuggingFace([{ role: "system", content: "You validate research focus labels for a student research community. A legitimate focus is a real academic, scientific, technical, social-science, humanities, design, or interdisciplinary area that could support a research question. Reject spam, jokes, insults, random characters, advertising, or meaningless strings. Return only JSON." }, { role: "user", content: `Evaluate this proposed focus: ${focus}\nReturn exactly {"valid":true|false,"normalizedFocus":"...","reason":"one sentence"}.` }], 120);
  const result = parseJson<{ valid?: boolean; normalizedFocus?: string; reason?: string }>(raw);
  return { valid: result.valid === true && Boolean(result.normalizedFocus?.trim()), normalizedFocus: (result.normalizedFocus || focus).trim().slice(0, 160), reason: (result.reason || "Focus reviewed by the open-source Concierge.").slice(0, 500) };
}

export async function reviewFeedback(article: { title: string; abstract: string; body: string }, comment: string) {
  const raw = await callHuggingFace([{ role: "system", content: "You review feedback on student research. Constructive feedback identifies something specific, explains why it matters, and suggests a testable next step. Reject vague praise, insults, personal attacks, spam, or comments unrelated to the work. Return only JSON." }, { role: "user", content: `Article title: ${article.title}\nArticle context: ${article.abstract}\n${article.body.slice(0, 1800)}\n\nFeedback: ${comment}\nReturn exactly {"approved":true|false,"score":0-100,"reason":"one sentence explaining the decision"}.` }], 160);
  const result = parseJson<{ approved?: boolean; score?: number; reason?: string }>(raw); const score = Math.max(0, Math.min(100, Number(result.score) || 0));
  return { approved: result.approved === true && score >= 60, score, reason: (result.reason || "The Concierge reviewed this response.").slice(0, 500) };
}

function offlineConciergeReply(prompt: string) {
  const lower = prompt.toLowerCase();
  if (lower.includes("method") || lower.includes("test")) return "Start with one observable outcome and one comparison. Write down what result would support your explanation, what result would weaken it, and the smallest test you can run this week. Keep the variables and stopping rule explicit.";
  if (lower.includes("question") || lower.includes("idea")) return "Make the idea testable by naming the subject, the change you want to understand, and the evidence you could realistically collect. A useful first draft is: How does [factor] affect [observable outcome] for [specific group or setting]?";
  if (lower.includes("feedback") || lower.includes("comment")) return "A constructive peer comment can follow three moves: name one specific strength, point to one uncertainty or gap, and suggest a concrete next step the author can try. Keep the suggestion tied to the work rather than the person.";
  return "Take the question you cannot stop thinking about and narrow it to one observation, one possible explanation, and one next test. Tell me what you observed, what you expected, and what would count as evidence against your first explanation.";
}

export async function conciergeReply(history: Array<{ role: "user" | "assistant"; content: string }>, prompt: string) {
  try {
    return await callHuggingFace([{ role: "system", content: "You are SKY Concierge, a calm research coach for self-directed high-school and early-university students. Help develop ideas, clarify methods, and draft constructive peer feedback. Do not pretend to be a credentialed expert, do not fabricate sources, and do not publish on the user's behalf. Give specific next steps in plain language." }, ...history.slice(-8), { role: "user", content: prompt }], 320);
  } catch (error) {
    console.warn("[Concierge] Provider unavailable; using offline coaching fallback", error instanceof Error ? error.message : error);
    return offlineConciergeReply(prompt);
  }
}
