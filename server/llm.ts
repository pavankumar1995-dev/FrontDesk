// Optional LLM assist. The dialog engine (engine.ts) owns every write and works fully
// without this. When LLM_API_KEY is set, this adapter can rephrase agent replies in the
// clinic's voice or disambiguate intent; it never touches the calendar directly.
// Any OpenAI-compatible chat completions endpoint works (set LLM_BASE_URL to override).

export interface LlmConfig { apiKey?: string; baseUrl: string; model: string; }

export function llmConfig(): LlmConfig {
  return {
    apiKey: process.env.LLM_API_KEY,
    baseUrl: process.env.LLM_BASE_URL || "https://api.openai.com/v1",
    model: process.env.LLM_MODEL || "gpt-4o-mini",
  };
}

export function llmEnabled(): boolean {
  return Boolean(llmConfig().apiKey);
}

export async function classifyWithLlm(utterance: string): Promise<string | null> {
  const cfg = llmConfig();
  if (!cfg.apiKey) return null;
  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0,
        messages: [
          { role: "system", content: "Classify the caller's request into exactly one word: book, reschedule, cancel, faq, message, human, unknown. Reply with only that word." },
          { role: "user", content: utterance },
        ],
      }),
    });
    if (!res.ok) return null;
    const j = await res.json();
    const w = String(j.choices?.[0]?.message?.content || "").trim().toLowerCase();
    return ["book", "reschedule", "cancel", "faq", "message", "human", "unknown"].includes(w) ? w : null;
  } catch {
    return null;
  }
}
