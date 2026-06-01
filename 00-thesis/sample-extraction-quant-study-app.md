# Sample extraction — quant-study-app (validation run #2, user's own repo)

> The decisive test: a repo the user knows intimately, so the "how'd it know" signal is real.
> Extracted from CODE first (blind to CLAUDE.md), then diffed against the hand-written
> CLAUDE.md. Stack: Next.js 15 App Router (TS/TSX) frontend + FastAPI (Python) backend,
> file-based (no DB). Files read: backend `main.py`, `routes/{notes,flashcards}.py`,
> `lib/{registry,settings}.py`; frontend `lib/{api,constants,flashcard-srs}.ts`,
> `hooks/useDateChange.ts`, `lib/timer-context.tsx`, `components/flashcard-shared.tsx`.

## A. Conventions (specific, evidence-cited, copy-paste-tested)

1. **Routers are prefix-less `APIRouter()`s; all `/api/*` prefixes are assigned centrally in `main.py`.**
   `routes/X.py` defines bare paths (`/{track}/{slug}`); `main.py` mounts with `prefix="/api/X"`.
   Evidence: `routes/notes.py:9`, `routes/flashcards.py:11`, `main.py:89-118`. ✅ SPECIFIC

2. **The filesystem IS the database — there is no DB.** State = `.md` (+YAML frontmatter),
   `.json`, and `registry.yaml` under `NOTES_REPO`, via `read_text()/write_text()`.
   Evidence: `notes.py`, `flashcards.py`, `settings.py:7`, `registry.py:14`. ✅ SPECIFIC

3. **Path-traversal guard on every user-supplied path:** `p.resolve().is_relative_to(NOTES_REPO.resolve())`
   → `HTTPException(400, "Invalid path")`.
   Evidence: `notes.py:31-32`, `flashcards.py:32-33, 396`. ✅ SPECIFIC — **and NOT in CLAUDE.md** (see §B).

4. **Bespoke markdown formats parsed with hand-rolled regex, never a library.** Frontmatter
   (`_FRONTMATTER_RE`), wikilinks (`_WIKILINK_RE`), flashcards (`## Card N` + `**Q/A/S/E:**`).
   Evidence: `notes.py:19-22`, `flashcards.py:55-90`. Carries a documented footgun comment at
   `notes.py:118-125` (never feed body back through `_rebuild_frontmatter`). ✅ SPECIFIC

5. **Module-private helpers are `_`-prefixed and re-imported `as _alias`** (`from lib.registry import
   get_track_dirs as _get_track_dirs`).  Evidence: `notes.py:12`, `flashcards.py:7,14`. ✅ SPECIFIC

6. **All frontend→backend traffic flows through one typed `api` object built on `apiFetch<T>()`**,
   which throws on `!res.ok`. Components never `fetch()` the backend directly.
   Evidence: `lib/api.ts:3-7` + the `api = {…}` namespaces. ✅ SPECIFIC

7. **Tailwind via semantic CSS-variable tokens only** (`text-foreground`, `bg-card`, `border-border`,
   `text-primary`, `text-muted-foreground`), never raw colors; shadcn/ui in `components/ui`.
   Evidence: `flashcard-shared.tsx` throughout, `constants.ts:11-16` (CHAT_PROSE_CLS). ✅ SPECIFIC

8. **Client persistence idiom:** `quant-`-prefixed `localStorage` keys, wrapped in `try/catch {}`
   silent fallback, SSR-guarded by `typeof window === "undefined"`; refs mirror state so interval
   callbacks read latest values; cross-tab sync via `BroadcastChannel` with an echo guard.
   Evidence: `timer-context.tsx:12-54, 84-90, 146-194`. ✅ SPECIFIC

## B. Diff vs. the hand-written CLAUDE.md (the honest comparison)

| Convention | In CLAUDE.md? | Notes |
|---|---|---|
| File-based / no DB (#2) | ✅ Documented well | CLAUDE.md is strong here |
| `api.ts` single gateway (#6) | ✅ Documented | "no raw fetch in components" |
| Math delimiters never `$` | ✅ Documented | + SSR-localStorage, recharts hex, route map |
| Routers + central prefixes (#1) | ✅ As a table | |
| **Path-traversal guard (#3)** | ❌ **MISSING** | A new `_x_path()` could silently omit it. Security-relevant. |
| Bespoke MD format + footgun (#4) | ⚠️ Partial | "## Card N" named; SRS-in-markdown + frontmatter footgun not |
| `_alias` private idiom (#5) | ❌ Missing | |
| localStorage/BroadcastChannel idiom (#8) | ⚠️ Partial | SSR rule yes; key-prefix/echo-guard/refs-mirror no |

**Takeaway:** the CLAUDE.md already captures ~60% of the top conventions — a high bar. The
extractor's durable edge is the other two categories below, which a prose doc structurally can't hold.

## C. Drift & inconsistencies (the reviewer surface — `02-pattern-reviewer`)

A hand-written doc states the *intended* rule; only code-reading finds where the code *diverges*:

1. **TWO disagreeing SM-2 engines (headline).** Backend `_apply_sm2` (int ratings 0-3, writes
   `**S:** due=…` into the `.md`, no reps/lapses) — `flashcards.py:43-52, 101-122`. Frontend
   `applyRating` (string ratings, `localStorage` `fc_srs:…`, reps+lapses, different interval math)
   — `flashcard-srs.ts:21-51, 66-77`. Same concept, two algorithms, two stores, can diverge per card.

2. **`api` convention violated inside `api.ts` itself.** Everything is nested under the `api`
   object — except calendar, which uses standalone exports `listCalendarEvents/createCalendarEvent/…`
   `api.ts:962-998`. Inconsistent shape.

3. **Atomic write applied inconsistently.** `registry.py:23-26` writes `.tmp` then `.replace()`
   (crash-safe); `settings.py:36` writes the JSON directly (not atomic). Same kind of state file.

4. **Design-token rule broken:** raw `text-red-400` at `flashcard-shared.tsx:138` amid otherwise
   semantic tokens (the convention from #7; CLAUDE.md even fixes destructive=`#ef4444` for recharts).

5. **Duplicated date idiom:** `new Date().toISOString().slice(0,10)` copy-pasted across
   `useDateChange.ts:4,7` and `timer-context.tsx:26,122,134` — a shared-util candidate.

6. **`NOTES_REPO = Path(os.environ["NOTES_REPO_PATH"])` re-declared in every module**
   (`main.py:14`, `notes.py:10`, `flashcards.py:12`, `registry.py:13`, `settings.py:6`). CLAUDE.md
   frames this as *intentional* ("no global state shared between routers") — so this is a genuine
   tension to surface to the author, not an obvious bug. Good example of where the tool should
   *ask*, not *assert*.

## Verdict
**Strong PASS on the decisive test — IF the user confirms the "how'd it know" reaction.**
The reframe this run produces: the product's durable edge over CLAUDE.md is **not** "writes a better
doc" (a careful human matches that, as this repo proves). It's (1) surfacing **unwritten enforced
rules** (the path guard) and (2) continuously catching **drift** between stated convention and actual
code (dual SRS, calendar split, atomic-write, token violation). That points the wedge squarely at
[[02-pattern-reviewer]] riding on [[01-pattern-engine]] — "a CLAUDE.md linter," not "a better CLAUDE.md."

## For the user to grade
- Did the dual-SRS / path-guard / calendar-split findings hit "how'd it know" or "already knew"?
- Are any of the 6 drift items false positives? (precision is the product's life-or-death metric)
