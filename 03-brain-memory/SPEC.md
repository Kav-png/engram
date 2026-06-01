# 03 — Brain Memory (the mechanism)

**One-liner:** A memory that consolidates (REM), forgets (decay), and strengthens
(frequency) — so the model loads only the slice it needs, deterministically and cheaply.

## Problem
Humans aren't good at holding everything at once, so why expect a model to be? Stuffing
context is expensive, slow, and *worse* for deep thinking (Opus 4.8, small windows). A
flat CLAUDE.md only grows. We need memory that gets *smaller and sharper* over time.

## The insight (your REM / forgetting-curve idea, made concrete)
Treat each memory like a neuron with a **deterministic** strength score — no LLM call to
decide what to keep:

- `recency` — when last accessed
- `frequency` — how often accessed
- `recency-weighted access` — decaying counter (think LRU + spaced repetition)

**Decay:** unaccessed memories fade and are eventually dropped.
**Strengthen:** frequently-pulled memories get cheaper to retrieve and harder to evict.
**REM consolidation:** a periodic offline pass merges duplicates, promotes recurring
themes into stable long-term memories, and demotes one-offs. Like sleep.

Deterministic = cheap, predictable, auditable. That's the whole differentiator vs. a
token-hungry "AI decides what to remember" competitor.

## Two inputs, not one
1. **Repo patterns** (from [[01-pattern-engine]]).
2. **Conversation reflection** — distill what was learned in a session; *cache the reflect
   agent's conclusions* so future runs skip the expensive explore calls. The cache is the
   product: pay for exploration once, reuse forever.

## The retrieval gate (the part that saves the most tokens)
On each new ask, score-and-select: decide *whether* each memory is relevant *before*
loading it. Load the top-k under a hard token budget. Never dump the whole store.

## The hard part
- Tuning decay/strengthen so it forgets the right things (eval: does dropping memory X
  ever hurt a later task?).
- The retrieval gate being cheap itself (don't spend an LLM call to decide each memory).
- Defining the consolidation pass so it converges instead of thrashing.

## MVP scope
- A store with the three scores + decay + a manual `consolidate` command.
- A `recall <query>` that returns top-k under a token budget.
- Wire it to feed [[01-pattern-engine]] output. Conversation reflection is v2.

## Kill-risk
If it's not measurably *cheaper* than just loading CLAUDE.md while being *as useful*,
there's no reason to exist. The eval must prove token reduction without task regression.

## Open questions
- Exact scoring formula + half-life for decay?
- Is the store flat files (git-friendly, hackable) or a tiny embedded DB? (Lean files.)
- How does the retrieval gate stay sub-LLM-cost? (Embeddings + score? pure heuristic?)

## Related
- Stores patterns from: [[01-pattern-engine]]  ·  Proven by: [[02-pattern-reviewer]]  ·  Why: [[00-thesis]]
