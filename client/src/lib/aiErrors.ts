export function formatAiError(message: string, surface = "Concierge") {
  const reset = message.match(/AI_CREDITS_EXHAUSTED:(.*)/)?.[1];
  if (reset) {
    const date = new Date(reset);
    const when = Number.isNaN(date.getTime()) ? "after the next monthly reset" : `on ${date.toLocaleDateString()}`;
    return `You have used this month’s ${surface} allowance. It refreshes ${when}. Upgrade your cloud plan for more access.`;
  }
  if (message.includes("AI_CONSENT_REQUIRED")) return "Enable AI processing consent in your Profile before using the Concierge.";
  if (message.includes("TEAM_CONCIERGE_PLAN_REQUIRED")) return "Shared Concierge is available on Wisp, Nebula, and Supernova.";
  if (message.includes("CONCIERGE_PROVIDER_ERROR") || message.includes("Ollama request failed") || message.includes("LLM provider")) return `${surface} is temporarily unavailable. Your credit was not used; please try again shortly.`;
  return `${surface} could not complete that request. Please try again.`;
}
