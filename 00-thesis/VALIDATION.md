# 00 — Validation protocol (run this BEFORE writing product code)

> The point: prove the cold-start extraction produces output that is **specific**, not
> generic. If it can't, the whole thesis ([[00-thesis]]) needs rework and no amount of
> clever memory mechanism ([[03-brain-memory]]) saves it.

## Hypothesis under test
> Reading a repo's code (not its docs) yields design patterns specific enough that an
> engineer who knows the repo says "whoa, how did it know that."

## The decisive metric: SPECIFIC vs GENERIC

**The copy-paste test (the one filter that matters):**
Take each extracted pattern statement and paste it into an *unrelated* repo's README.
- Still true there? → **GENERIC** → score 0. Worthless.
- False / nonsensical there? → **SPECIFIC** → counts.

A SPECIFIC pattern:
- Names real symbols / files / layers in THIS repo (`errors flow through withContext()`).
- Carries a consistency % and cites outliers.
- Tells you something you'd otherwise learn only after weeks in the codebase.

A GENERIC pattern (reject):
- "Use async/await", "keep functions small", "handle errors" — true of any repo.
- No repo-specific symbol. Survives the copy-paste test.

## Procedure
1. Pick 5 real repos. **At least 2 the tester knows intimately** (their own) — that's the
   only place the "how'd it know" signal is real.
2. Cold-extract by hand/method: read representative files, emit ≤8 ranked patterns, each
   with evidence (file:line) + a consistency estimate.
3. Self-score every pattern with the copy-paste test → `specific_ratio = specific / total`.
4. **Blind test:** show the artifact to 3 engineers who know that repo. Ask one question:
   *"Did anything here make you go 'how did it know that'?"* Count yeses.

## Pass / kill criteria
- **PASS (build 01 with conviction):** `specific_ratio ≥ 0.6` AND ≥2/3 engineers hit the
  "how'd it know" moment on their own repo.
- **WEAK (rework extraction):** specific but no "whoa" — patterns are correct yet obvious.
- **KILL (rework thesis):** mostly generic, or engineers shrug. The repo's real value
  isn't extractable cheaply → pivot.

## Scoring sheet (copy per repo)
```
repo: __________   tester knows it? Y/N
pattern                              specific? (copy-paste test)   evidence cited?
1. ________________________________   [ ]                          [ ]
2. ________________________________   [ ]                          [ ]
...
specific_ratio: ___/___        "how'd it know" yeses: ___/3
verdict: PASS / WEAK / KILL
```

## Status log
- [x] repo 1 (public, method demo) — **sindresorhus/ky → PASS**, specific_ratio 8/8.
      See [sample-extraction-ky.md](sample-extraction-ky.md).
- [x] **cheap-model test (Haiku) → STRONG PASS.** Haiku, choosing its OWN 7 files, independently
      reproduced P1 (cross-realm guards), P3 (`#`-private), P5 (NonError), P6 (replaceOption), P7
      (Symbol sentinels) + the per-request option-clone. Accurate line numbers, 39k tokens, 50s.
      Missed only the subtle ones (deliberate SchemaValidationError exclusion, fire-and-forget body
      cancel). See [sample-extraction-ky-haiku.md](sample-extraction-ky-haiku.md). **Thesis de-risked:
      core taste transfers to the cheap tier.**
- [x] repo 2 (user's own) — **quant-study-app → PASS pending user grade.** Found unwritten path-guard
      + a real dual-SRS inconsistency CLAUDE.md misses. See [sample-extraction-quant-study-app.md](sample-extraction-quant-study-app.md).
      Reframe: product = "CLAUDE.md linter", not "better CLAUDE.md".
- [x] non-code / at-scale repo — **everything-claude-code → PASS (highest-value run).** Extraction
      generalizes to a 1,444-file content/config repo via cheap sampling; doubles as the competitive
      map. See [sample-extraction-everything-claude-code.md](sample-extraction-everything-claude-code.md)
      and [[reference-competitive-foil-ecc]].
- [ ] 1 deliberately MESSY *code* repo with genuinely low consistency (still untested — both code
      repos so far were clean; this is the last real gap before building)
- [ ] user confirms the "how'd it know" reaction on the quant-study-app findings
- [ ] precision audit: are any of the 6 drift items false positives?

## Scoreboard (3 runs)
| Run | Repo | Type | Verdict |
|---|---|---|---|
| 1 | sindresorhus/ky | clean TS lib | PASS (8/8 specific) |
| 1b | ky via **Haiku** | cheap-model | STRONG PASS (found the core patterns) |
| 2 | quant-study-app | user's full-stack app | PASS — found unwritten rule + real dual-SRS drift CLAUDE.md misses |
| 3 | everything-claude-code | 1.4k-file config/meta | PASS — generalizes to non-code; = competitive foil |

**Premise: bought. Mechanism (cheap + at scale): bought. Open gap: a genuinely messy code repo + user precision grade.**
