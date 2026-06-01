// Model-agnostic completion over plain fetch — no SDK. Two backends cover ~everything:
// Anthropic Messages, and any OpenAI-compatible chat endpoint (DeepSeek, Qwen, Groq, Ollama, …).
export interface CompleteArgs {
  system: string;
  user: string;
  model: string; // "provider/name", e.g. "anthropic/claude-haiku-4-5" or "deepseek/deepseek-chat"
  maxTokens?: number;
}

export function parseModel(model: string): { provider: string; name: string } {
  const i = model.indexOf("/");
  if (i === -1) return { provider: "anthropic", name: model };
  return { provider: model.slice(0, i), name: model.slice(i + 1) };
}

export function estimateTokens(s: string): number {
  return Math.ceil(s.length / 4); // rough; good enough for a budget readout
}

export async function complete(args: CompleteArgs): Promise<string> {
  const { provider, name } = parseModel(args.model);
  if (provider === "anthropic") return anthropic(name, args);
  return openaiCompatible(provider, name, args);
}

async function anthropic(name: string, a: CompleteArgs): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY not set (or run with --dry-run).");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: name,
      max_tokens: a.maxTokens ?? 4096,
      system: a.system,
      messages: [{ role: "user", content: a.user }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
  const j = (await res.json()) as { content?: { text?: string }[] };
  return (j.content ?? []).map((b) => b.text ?? "").join("");
}

async function openaiCompatible(provider: string, name: string, a: CompleteArgs): Promise<string> {
  const base = process.env.OPENAI_BASE_URL ?? defaultBase(provider);
  const key = process.env.OPENAI_API_KEY ?? process.env[`${provider.toUpperCase()}_API_KEY`];
  if (!key) throw new Error(`No API key for ${provider} (set OPENAI_API_KEY or ${provider.toUpperCase()}_API_KEY, or --dry-run).`);
  const res = await fetch(`${base.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: name,
      max_tokens: a.maxTokens ?? 4096,
      messages: [
        { role: "system", content: a.system },
        { role: "user", content: a.user },
      ],
    }),
  });
  if (!res.ok) throw new Error(`${provider} ${res.status}: ${await res.text()}`);
  const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return j.choices?.[0]?.message?.content ?? "";
}

function defaultBase(provider: string): string {
  switch (provider) {
    case "openai": return "https://api.openai.com/v1";
    case "deepseek": return "https://api.deepseek.com/v1";
    case "openrouter": return "https://openrouter.ai/api/v1";
    case "groq": return "https://api.groq.com/openai/v1";
    case "ollama": return "http://localhost:11434/v1";
    default: return "https://api.openai.com/v1";
  }
}
