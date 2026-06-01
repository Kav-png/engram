# Engram

**Your repo's patterns, remembered — and enforced.**

Engram reads a codebase's *own* design patterns on a cold start, writes them to an open,
model-agnostic artifact, and reviews your changes for **drift** against them.

It isn't a better `CLAUDE.md` — it's a `CLAUDE.md` *linter*. It surfaces the unwritten rules you
never documented, and the places your code already contradicts itself. Works with any model, and
it's tuned to run cheap (a small model finds the same patterns a frontier one does).

## Why

- `CLAUDE.md` / `.cursorrules` rot. They describe *intended* conventions; they can't catch where the
  code actually *diverges*.
- Generic AI review gives generic advice. Engram reviews against **this** repo's conventions, with receipts.
- Frontier context is expensive. Engram reads a bounded, representative slice — a 1,600-file repo
  costs the same ~30k tokens as a 60-file one.

## Quickstart

```bash
# Node >= 22.6 — runs TypeScript natively, no build, zero runtime deps.
node src/cli.ts extract ./your-repo --dry-run     # FREE: watch the cheap structural pass
export ANTHROPIC_API_KEY=...                       # or OPENAI_API_KEY (+ OPENAI_BASE_URL)
node src/cli.ts extract ./your-repo                # writes .engram/{patterns.json,ENGRAM.md}
node src/cli.ts review  ./your-repo                # flags drift in your working-tree diff
```

Default model is cheap (`anthropic/claude-haiku-4-5`). Override with `--model deepseek/deepseek-chat`
or `ENGRAM_MODEL`. Any OpenAI-compatible endpoint works (DeepSeek, Qwen, Groq, Ollama, OpenRouter, Vercel AI Gateway).

## How it works

1. **Cheap structural pass (no LLM)** — walk → cluster by shape → sample a budget-bounded,
   size-proportional slice. Never reads the whole repo. (`src/scan.ts`)
2. **Judge (one cheap LLM call)** — extract ranked, evidence-cited, *repo-specific* patterns.
   Generic advice is dropped by the **copy-paste test**. (`src/prompts.ts` — where the taste lives)
3. **Review** — diff → match touched patterns → flag violations / inconsistencies / misses,
   each citing the pattern and existing call-sites. Precision over recall.

## The open format — `.engram/`

`patterns.json` (canonical, **commit it** — any tool/model can read it) + `ENGRAM.md` (human view).
The artifact travels with the repo. Per-pattern scoring fields are reserved for self-pruning memory
(see roadmap).

## Why it works (validated before a line was written)

Cold extraction was tested on 3 repos + a cheap-model (Haiku) run before any code — see
[`00-thesis/VALIDATION.md`](00-thesis/VALIDATION.md). It surfaced a path-traversal guard missing
from a real app's hand-written `CLAUDE.md`, and two contradictory SM-2 implementations. Full
architecture in [`DESIGN.md`](DESIGN.md).

## Roadmap

- **`03` brain-memory:** deterministic decay / reinforcement so the engram self-prunes (fields reserved now).
- Sharper review matching · messy-repo precision tuning · `npx engram` packaging · pre-commit / CI hook.

## License

MIT
