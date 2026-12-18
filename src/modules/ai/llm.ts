import "server-only";
import { getServerEnv } from "@/config/env";

export type LlmRequest = { system: string; user: string; maxTokens?: number };
export interface Llm {
  complete(r: LlmRequest): Promise<string>;
}

let override: Llm | null | undefined;
export function setLlmForTests(l: Llm | null | undefined) {
  override = l;
}

/** Anthropic Messages API over plain fetch. Written to the public docs; not yet run against a live key. */
class AnthropicLlm implements Llm {
  constructor(
    private readonly key: string,
    private readonly model: string,
  ) {}
  async complete({ system, user, maxTokens = 800 }: LlmRequest) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": this.key,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: maxTokens,
        system,
        messages: [{ role: "user", content: user }],
      }),
      signal: AbortSignal.timeout(25_000),
    });
    const j = (await res.json().catch(() => ({}))) as {
      content?: { type: string; text?: string }[];
      error?: { message?: string };
    };
    if (!res.ok) throw new Error(`LLM error ${res.status}: ${j.error?.message ?? ""}`);
    return (j.content ?? [])
      .filter((c) => c.type === "text")
      .map((c) => c.text ?? "")
      .join("");
  }
}

export function getLlm(): Llm | null {
  if (override !== undefined) return override;
  const env = getServerEnv();
  return env.ANTHROPIC_API_KEY
    ? new AnthropicLlm(env.ANTHROPIC_API_KEY, env.AI_MODEL)
    : null;
}

/** Pull the first JSON object out of a model reply (models sometimes wrap it in prose or fences). */
export function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}
