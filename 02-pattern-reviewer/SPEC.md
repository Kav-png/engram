# 02 — Pattern Reviewer (the demo surface)

**One-liner:** Review a diff against the repo's *own* conventions — flag where a pattern
is violated, inconsistent, or missed. Not a generic linter.

## Problem
Linters check syntax and generic rules. They can't say "this is the one place in the
codebase that doesn't wrap errors the way the other 40 call sites do." That gap — *local
inconsistency* — is where bugs and review friction actually live.

## The insight
Once you have the extracted patterns ([[01-pattern-engine]]), review becomes a
*comparison*, not an open-ended audit. "Does this change conform to pattern #7, which the
repo follows 94% of the time?" That's cheap, specific, and explainable.

## What it does
- On a diff/PR: find which extracted patterns the change *touches*.
- Flag: **violations** (breaks an established pattern), **inconsistencies** (does it a
  third different way), **misses** (should have used an existing pattern, rolled its own).
- Every flag cites the pattern + the existing call sites that prove it. No vibes.

## Why this is the marketing tip of the spear
It's the most *demo-able* piece: a screenshot of "your reviewer caught the one file that
breaks your own convention, with receipts" sells the whole product. Most concrete aha.

## The hard part
- Precision over recall — a noisy reviewer gets uninstalled in a day. Better to flag 3
  real things than 30 maybes.
- It must only flag *the repo's own* patterns, never inject generic opinions. The moment
  it says "you should use dependency injection," it's just another AI reviewer.

## MVP scope
- `review <diff>` → list of flags, each with: pattern, severity, evidence call-sites, fix hint.
- Run locally first; PR-bot integration is later.

## Kill-risk
Crowded space (every AI-review tool). Differentiation is *exclusively repo-local* +
*evidence-cited* + *cheap*. If it drifts into generic review, it dies in the crowd.

## Open questions
- Severity model: how to rank a violation vs. a miss?
- Does it propose the fix, or just locate the inconsistency? (Start with locate.)

## Related
- Needs patterns from: [[01-pattern-engine]]  ·  Cheap via: [[03-brain-memory]]  ·  Why: [[00-thesis]]
