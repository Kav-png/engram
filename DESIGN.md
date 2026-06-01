# Engram — MVP design (the build blueprint)

> Working name: **Engram** (the physical trace a memory leaves). Trivial to rename.
> Grounded in the 3 validation runs + the Haiku cheap-model test ([[00-thesis/VALIDATION]]).
> Principle from the user: **elegant, light, low-token.** No heavy deps. Tokens are the budget.

## What it is (one line)
A CLI that reads a repo's *own* design patterns on a cold start, writes them to an open
model-agnostic artifact, and reviews changes for **drift against those patterns** — with receipts.

## Why this exact shape (what validation proved)
- The substance is real & extractable (runs 1–3). It generalizes to non-code repos (run 3).
- A **cheap model** reproduces it (Haiku run). → must be model-agnostic; default to cheap.
- Cheap **structural sampling** survives huge repos (run 3, 1,444 files). → never read everything.
- The wedge is **drift detection** vs the repo's own conventions, not generic review (run 2: the
  dual-SRS finding CLAUDE.md missed). → `review` is the demo; `extract` is the substrate.
- Moat = the **open artifact format** + model-agnosticism (works with the cheap models too).

## Two commands (MVP scope — nothing more)
```
engram extract [path]        # cold-start: scan → sample → judge → write .engram/
engram review  [--staged]    # diff working tree (or --staged) vs .engram, flag drift
```
Deferred (NOT in MVP): the `03` decay/REM scoring loop (fields are reserved in the format but
no decay yet), conversation reflection, PR-bot integration, multi-language deep parsing.

## Pipeline

### `extract`  (the cheap pass is the defensible core)
1. **Walk** the repo. Honor `.gitignore` + a builtin denylist (node_modules, .git, dist, .venv,
   build, .next, lockfiles, binaries). Pure Node, **no LLM.**
2. **Cluster** files into "shapes" by `dir + extension` (e.g. `backend/routes/*.py`,
   `frontend/components/*.tsx`). This reveals the repo's structure for free.
3. **Sample** under a hard budget: pick up to K representative files per cluster, cap total bytes
   (`--budget`, default ~120 KB of source). Bias toward cluster medians + entrypoints. **No LLM.**
4. **Judge** (the only LLM step): send the sampled slices + cluster map to the model with the
   extraction prompt. Model returns ranked patterns, each with rule + evidence(file:line) +
   consistency + the **copy-paste-test verdict** (specific vs generic — generics are dropped).
5. **Write** `.engram/patterns.json` (canonical) + `.engram/ENGRAM.md` (human view).

### `review`
1. `git diff` (or `--staged`) → changed files + hunks. **No LLM.**
2. **Match** which stored patterns the changed files touch (path/cluster + symbol overlap). **No LLM.**
3. **Judge** (LLM): for matched patterns only, does the change conform? Flag violations /
   inconsistencies / misses, each citing the pattern + existing call-sites. Precision > recall —
   instruct the model to stay silent unless it has a cited reason.
4. **Print** flags (pretty) + `--json`.

## The open format — `.engram/patterns.json` (this is the moat; keep it stable & documented)
```jsonc
{
  "version": 1,
  "repo": "quant-study-app",
  "generatedAt": "2026-05-31T...",
  "model": "anthropic/claude-haiku-4-5",
  "patterns": [{
    "id": "path-traversal-guard",
    "rule": "Every user-supplied path is checked with p.resolve().is_relative_to(NOTES_REPO) → HTTP 400.",
    "kind": "convention",            // convention | smell | inconsistency
    "evidence": [{"file":"backend/routes/notes.py","line":31,"snippet":"..."}],
    "consistency": {"followed": 6, "total": 7, "ratio": 0.86},
    "specificity": "specific",        // copy-paste test; "generic" => never stored
    "confidence": 0.9,
    // reserved for 03 (brain-memory) — present but inert in MVP:
    "createdAt": "...", "lastSeenAt": "...", "accessCount": 0, "strength": 1.0
  }]
}
```
`.engram/` is meant to be **committed** — it travels with the repo, is diffable, and any tool/model
can read it. That's the standard-format play.

## Model-agnostic provider (thin, no SDK)
One function `complete({system,user,model})` over `fetch`. Two backends cover ~everything:
- **Anthropic** Messages API (`anthropic/<model>`).
- **OpenAI-compatible** chat completions (`openai/*`, `deepseek/*`, `qwen/*`, Ollama, OpenRouter,
  Vercel AI Gateway) via `OPENAI_BASE_URL` + `OPENAI_API_KEY`.
Default model: a **cheap** one (the thesis). Key from env. `--dry-run` runs the whole cheap pass and
prints what *would* be sent (token estimate) without calling a model — so it's useful with zero keys.

## Where the "taste" lives
`src/prompts.ts`. The extraction prompt encodes the **specificity bar** (copy-paste test, must name
real symbols, reject generics) — the same instruction that made the Haiku run work. This file is the
product's actual IP; everything else is plumbing.

## Layout
```
yc/
  package.json  tsconfig.json  README.md
  src/ cli.ts  scan.ts  extract.ts  review.ts  provider.ts  engram.ts  prompts.ts  render.ts
  00-thesis/ … 03-brain-memory/   # design + validation record (kept)
```

## Definition of done for the MVP demo
`engram extract` on a fresh repo writes a sharp ENGRAM.md whose patterns pass the copy-paste test,
and `engram review` flags a real drift (e.g. quant-study-app's dual-SRS) with a cited receipt —
running on a **cheap** model. That screenshot is the launch.
