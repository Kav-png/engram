# Sample extraction — sindresorhus/ky (live validation run #1)

> Produced by hand-running the [[01-pattern-engine]] method against real source, then
> self-scoring each pattern with the copy-paste test from [[VALIDATION]]. Files read:
> `index.ts`, `core/Ky.ts`, `core/constants.ts`, `errors/{KyError,HTTPError,NonError}.ts`,
> `utils/{is,merge,options,type-guards}.ts`.

## Extracted patterns (ranked by how load-bearing + consistent)

### P1 — `instanceof` is never trusted alone; always paired with a cross-realm fallback
This repo assumes objects may cross JS realms (iframes, Deno/Bun, custom fetch), so every
identity check has a backup.
- Type guards: `isErrorType = instanceof || error?.name === cls.name` — `utils/type-guards.ts:8-9`
- Request/Response checks add `objectToString.call(value) === '[object Request]'` — `core/Ky.ts:78-79, 84-85`
- Errors carry a branded getter `get isKyError(): true` checked as `error?.isKyError === true` — `errors/KyError.ts:11-13`, `utils/type-guards.ts:36`
- **Copy-paste test:** FAILS in a random repo (names ky symbols + cross-realm intent). ✅ SPECIFIC

### P2 — Platform globals are always `globalThis.`-prefixed; capability is centralized as `supportsX`
Never reference `Request`/`fetch`/`FormData` bare. Feature support is detected once into
constants and checked before use.
- `supportsRequestStreams/AbortController/AbortSignal/ResponseStreams/FormData` — `core/constants.ts:4-37`
- Guards before use: `if (!supportsResponseStreams) throw` `core/Ky.ts:243`; `if (supportsAbortController && supportsAbortSignal)` `Ky.ts:408`
- `globalThis.fetch.bind(globalThis)`, `new globalThis.Request(...)` — `Ky.ts:381, 435`
- **Copy-paste test:** FAILS elsewhere. ✅ SPECIFIC

### P3 — Hard-private `#` only; TS `private` is not used; public surface is deliberately tiny
- All state/methods are `#`: `#options`, `#fetch`, `#retry`, `#abortController` … — `core/Ky.ts:350-361` + throughout
- Public surface: `static create()` and `public request` only — `Ky.ts:143, 349`
- **Copy-paste test:** FAILS (a checkable, repo-wide rule). ✅ SPECIFIC

### P4 — One error base, branded names, paired guards — with one *intentional* exclusion
- Lifecycle errors `extends KyError`, set `override name = 'X'` — `errors/HTTPError.ts:15-16`
- Every error has a cross-realm `isX()` guard — `utils/type-guards.ts`
- `SchemaValidationError` is *deliberately* NOT a KyError (documented twice) — `errors/KyError.ts:6`, `type-guards.ts:14`
- **Copy-paste test:** FAILS. ✅ SPECIFIC — and the documented exception is exactly the kind of thing a reviewer ([[02-pattern-reviewer]]) should enforce.

### P5 — Non-Error throws are normalized to `Error` (via `NonError`) before entering the pipeline
- `error instanceof Error ? error : new NonError(error)` — `core/Ky.ts:510`; top-level guard `Ky.ts:259-262`
- `errors/NonError.ts` exists solely for this.
- **Copy-paste test:** FAILS. ✅ SPECIFIC

### P6 — All option combination flows through `validateAndMerge`/`deepMerge`; replace-vs-merge is controlled by module-private Symbols
- Never raw-spread options — `index.ts:12,16,19,25` all call `validateAndMerge`
- Per-key semantics in `deepMerge` (signal→`AbortSignal.any`, context shallow, searchParams, hooks, headers) — `utils/merge.ts:207-312`
- Escape hatches are Symbols: `replaceSymbol` `merge.ts:6`, `deletedParametersSymbol` `merge.ts:146`
- **Copy-paste test:** FAILS. ✅ SPECIFIC

### P7 — Control-flow sentinels are identity-compared `Symbol()`s, never magic strings/null
- `stop = Symbol('stop')` returned by a hook to halt retries — `constants.ts:66`, consumed `Ky.ts:919`
- `timedOutResponseData = Symbol(...)` as a `Promise.race` winner sentinel — `Ky.ts:46, 711-712`
- **Copy-paste test:** FAILS. ✅ SPECIFIC

### P8 — Unused request/response bodies are always cancelled fire-and-forget to prevent stream leaks
- `void body.cancel().catch(() => undefined)` — `core/Ky.ts:740-746`
- Called on every discarded clone/hook path (Deno/Bun leak-safety, noted in comments) — `Ky.ts:248, 292-295, 805-808`
- **Copy-paste test:** FAILS. ✅ SPECIFIC

## Self-score
- `specific_ratio = 8 / 8 = 1.0` (every pattern names real symbols and fails copy-paste). **PASS threshold (≥0.6) cleared.**
- Would a ky contributor hit "how'd it know"? Likely yes on P1, P4-exclusion, P7, P8 — these are the *unwritten* rules you'd only learn by getting a PR rejected.

## Honest caveats (why this is ONE data point, not proof)
1. **n=1, and an easy repo.** Sindre's code is unusually disciplined. Messy enterprise/mono-repos
   will produce noisier candidates. The 5-repo set MUST include 2+ messy ones.
2. **Thesis-critical gap untested:** *I* (a frontier model) read the files and used judgment to
   pick them. The bet is that a **cheap model** + a **cheap structural pre-pass** finds P1/P7
   without hand-holding. That is the real risk — not whether specific patterns exist (they do).
3. **No violation-counting yet.** Consistency is "observed across files read," not an exhaustive
   count. Real consistency % needs the [[02-pattern-reviewer]] pass.

## Verdict
**Premise PASSES, mechanism UNPROVEN.** The output is clearly non-generic — the thesis that a
repo carries extractable, specific taste holds. The remaining risk has moved entirely into
*cheap + automatic extraction* ([[01-pattern-engine]] + [[03-brain-memory]]), which is the
right place to focus next.
