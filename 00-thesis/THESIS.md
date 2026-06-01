# 00 — Thesis (why now)

> This folder holds no product. It holds the argument that makes the products worth
> building *this quarter*. If the argument breaks, the products don't matter.

## The chain

1. AI is useful and AI is expensive — power, tokens, latency all cost.
2. Cheap models (notably open Chinese models) are flooding the market.
3. On easy benchmarks the top models cluster within a few points. **On hard agentic
   coding the gap is wider** — and *that* remaining gap is exactly what rich,
   project-specific context closes. So context is the equalizer.
4. Generic design-pattern libraries exist; **project-specific** taste does not ship in a box.
5. Therefore the durable value moves to a layer that captures a *single repo's* patterns,
   mistakes, and conventions — and feeds a model only the slice it needs.

## Why the window is short

- Anthropic (memory), Cursor (rules), GitHub (Copilot context) are all walking toward this.
- The defensible position a startup can hold that they can't easily crush: an **open,
  model-agnostic memory format** — the thing every tool and every cheap model reads.
  Standards are sticky; features are not.

## What would make this fail (kill-criteria — revisit honestly)

- Frontier context windows + native memory get so good that "distillation" stops mattering.
- Extraction quality is mediocre → output reads like generic advice → no aha → no stars.
- It's secretly just a worse linter / worse CLAUDE.md and people bounce in 30 seconds.

## The one-line pitch to test on strangers

"It reads your repo once and writes the onboarding doc a senior engineer would — then
keeps it true as you code, and feeds your AI only the part it needs. Works with any model."

## Related
- Substance of the context: [[01-pattern-engine]]
- Proof it works: [[02-pattern-reviewer]]
- Why it stays cheap: [[03-brain-memory]]
