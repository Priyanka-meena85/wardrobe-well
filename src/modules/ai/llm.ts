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

/** OpenAI Chat Completions; Ollama Cloud speaks the same protocol, only the base URL and key differ. */
class OpenAiCompatibleLlm implements Llm {
  constructor(
    private readonly baseUrl: string,
    private readonly key: string,
    private readonly model: string,
  ) {}
  async complete({ system, user, maxTokens = 800 }: LlmRequest) {
    const res = await fetch(`${this.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.key}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(30_000),
    });
    const j = (await res.json().catch(() => ({}))) as {
      choices?: { message?: { content?: string } }[];
      error?: { message?: string };
    };
    if (!res.ok) throw new Error(`LLM error ${res.status}: ${j.error?.message ?? ""}`);
    return j.choices?.[0]?.message?.content ?? "";
  }
}

class GeminiLlm implements Llm {
  constructor(
    private readonly key: string,
    private readonly model: string,
  ) {}
  async complete({ system, user, maxTokens = 800 }: LlmRequest) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent`,
      {
        method: "POST",
        // Key in a header, not the URL, so it never lands in logs.
        headers: { "x-goog-api-key": this.key, "content-type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: { maxOutputTokens: maxTokens },
        }),
        signal: AbortSignal.timeout(30_000),
      },
    );
    const j = (await res.json().catch(() => ({}))) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
      error?: { message?: string };
    };
    if (!res.ok) throw new Error(`LLM error ${res.status}: ${j.error?.message ?? ""}`);
    return (j.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("");
  }
}

export function getLlm(): Llm | null {
  if (override !== undefined) return override;
  const env = getServerEnv();
  const makers: Record<string, () => Llm | null> = {
    anthropic: () =>
      env.ANTHROPIC_API_KEY
        ? new AnthropicLlm(env.ANTHROPIC_API_KEY, env.AI_MODEL)
        : null,
    openai: () =>
      env.OPENAI_API_KEY
        ? new OpenAiCompatibleLlm(
            "https://api.openai.com/v1",
            env.OPENAI_API_KEY,
            env.OPENAI_MODEL,
          )
        : null,
    gemini: () =>
      env.GEMINI_API_KEY ? new GeminiLlm(env.GEMINI_API_KEY, env.GEMINI_MODEL) : null,
    ollama: () =>
      env.OLLAMA_API_KEY
        ? new OpenAiCompatibleLlm(
            env.OLLAMA_BASE_URL,
            env.OLLAMA_API_KEY,
            env.OLLAMA_MODEL,
          )
        : null,
  };
  if (env.AI_PROVIDER) return makers[env.AI_PROVIDER]!();
  for (const k of ["anthropic", "openai", "gemini", "ollama"]) {
    const l = makers[k]!();
    if (l) return l;
  }
  return null;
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
