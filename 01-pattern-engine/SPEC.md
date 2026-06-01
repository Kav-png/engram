# 01 — Pattern Engine (the substance)

**One-liner:** Cold-start extraction of a repo's *own* design patterns — then keep them
alive as the code changes.

## Problem
Every AI tool gives generic advice ("use dependency injection") because it doesn't know
*this* repo's actual conventions: how errors are wrapped here, how this team names things,
which abstraction they reach for, what they deliberately avoid. CLAUDE.md tries to capture
this by hand and rots within weeks.

## The insight
The patterns are already in the repo — in the *recurring shape* of the code, not in any
doc. Extract the patterns the codebase actually exhibits, with evidence, ranked by how
consistently they're followed.

## What it does
- **Cold start:** scan the repo, cluster recurring structures, emit a ranked list of
  patterns *with file/line evidence and a confidence/consistency score*.
- **Evolve:** on each change, update the affected patterns — strengthen, weaken, fork,
  or retire them. Never a full re-scan (too expensive).
- **Output is an artifact, not a chat reply:** a structured, model-agnostic memory file
  other tools/models can read.

## The hard part (where the taste lives)
- Distinguishing a *real convention* from an accident of three similar files.
- Doing it *cheaply* — no full-repo LLM sweep per run. Use cheap structural passes
  (AST/structure clustering) to find candidates, spend tokens only to *name & judge* them.
- Keeping the output **short and sharp**. A 2,000-line pattern dump is a failure.

## MVP scope (build this, nothing more)
- One command: `extract` → produces `engram.md` (or JSON) with N ranked patterns + evidence.
- One language/stack to start (pick the demo repo's stack).
- Manual re-run for "evolve" before automating it.

## Why it earns stars
Run it on *your own* repo and the output is uncannily specific → instant "how did it know."
That screenshot is the whole marketing.

## Kill-risk
If extraction reads generic, it's dead. Validate on 5 real repos before anything else.

## Open questions
- Structural clustering vs. embedding similarity vs. both for candidate-finding?
- What's the token budget ceiling for the output? (Pick a number and defend it.)
- How do patterns reference evidence so they stay trustworthy and auditable?

## Related
- Keeps it cheap/alive: [[03-brain-memory]]  ·  Proves it: [[02-pattern-reviewer]]  ·  Why: [[00-thesis]]
