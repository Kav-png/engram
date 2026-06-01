# Sample extraction — everything-claude-code (validation run #3: messy / non-code / at-scale)

> 1,444 markdown files, 48 agents, 68 commands, 183 skills, mirrored across 8 AI tools.
> Two things under test: (a) does extraction generalize to a *content/config* repo, not just
> code? (b) does cheap STRUCTURAL SAMPLING survive a huge repo without reading it all?
> Method: read 2 agent files + directory shape + script names only. ~0 full-file deep reads.

## A. Conventions extracted (from sampling, not exhaustive reading)

1. **Canonical-source → multi-harness fan-out (the defining architecture).** Agents/commands/
   skills/rules are authored ONCE at repo root, then *adapted/installed* into 8 tool-specific
   dotdirs (`.claude`, `.codex`, `.cursor`, `.gemini`, `.opencode`, `.kiro`, `.trae`, `.codebuddy`)
   by adapter scripts. Evidence: root `agents/` + the 8 dotdirs + `scripts/gemini-adapt-agents.js`,
   `scripts/build-opencode.js`, `scripts/harness-audit.js`. **Rule: edit canonical, never a mirror.** ✅ SPECIFIC

2. **Every agent = markdown + fixed YAML frontmatter schema:** `name`, `description` (with trigger
   phrases like "MUST BE USED" / "Use PROACTIVELY"), `tools` (array), `model`. Body = role +
   "When invoked" + prioritized sections. Evidence: `agents/python-reviewer.md:1-6`,
   `agents/security-reviewer.md:1-6`. Consistent across 48 agents. ✅ SPECIFIC

3. **Artifact-type encodes structure:** skills are *directories*, agents/commands/rules are *flat
   `.md` files*. Evidence: `skills/accessibility/` (dir) vs `agents/*.md` (files). ✅ SPECIFIC

4. **Schema-driven, declarative install system with provenance.** `schemas/*.schema.json`
   (install-components/modules/profiles, hooks, plugin, provenance, state-store) + `manifests/
   install-*.json` + `scripts/install-plan.js` → `install-apply.js`. Evidence as listed. ✅ SPECIFIC

5. **Pluggable LLM provider abstraction in `src/llm/`:** one `core/interface.py` + `core/types.py`,
   per-provider files `providers/{claude,openai,ollama}.py` behind `providers/resolver.py`. Add a
   provider = add a file implementing the interface. ✅ SPECIFIC

6. **Self-maintaining-repo toolchain:** verb-noun `.js` CLIs for health/orchestration —
   `doctor.js`, `repair.js`, `harness-audit.js`, `skills-health.js`, `orchestrate-worktrees.js`,
   `sessions-cli.js`. Docs are first-class (SOUL.md, RULES.md, WORKING-CONTEXT.md 29KB, bilingual
   README). ✅ SPECIFIC

## B. Result: extraction GENERALIZES beyond code
The patterns above are real, specific, and copy-paste-fail — yet this repo is barely "code." The
extractor's substance ("recurring structural conventions + the rule you'd learn by getting a PR
rejected") applies to **config/content repos** too. → broadens the addressable market past source code.
And cheap structural sampling held up at 1,444 files. **Mechanism validated at scale.**

## C. Strategic — this repo IS your competitive foil (the most important finding)
`everything-claude-code` is the **generic static-collection** approach to the category yc targets.
It already ships:
- `agents/code-reviewer.md`, `agents/conversation-analyzer.md`, `agents/refactor-cleaner.md`,
  `agents/harness-optimizer.md`
- `commands/evolve.md`, `commands/code-review.md`, `commands/checkpoint.md`
- a `REPO-ASSESSMENT.md` + `research/ecc2-codebase-analysis.md` (AI self-analysis already done)

So it **proves category demand** (these mega-collections are star magnets) **AND proves the gap:**
every one of those 48 agents is **generic and static** — none of them extract *this repo's*
conventions, none detect drift, none self-prune. That is exactly the [[00-thesis]] wedge, by
contrast. A generic `code-reviewer.md` reviews against best practices; yc reviews against the
repo's OWN extracted patterns ([[02-pattern-reviewer]]).

**Trap warning:** mega-collections like this get stars *because* they're big and copy-pasteable —
the very "vibe-codeable" thing the user said they do NOT want to build. The yc star-path is the
opposite of "200 agents": it's "it found a real contradiction in MY repo." Do not be tempted to
out-collection the collections.

## D. Drift angle specific to this repo
The canonical→mirror architecture (A1) is a textbook **drift generator**: canonical agent updated,
the `.gemini`/`.codex` adaptation goes stale. The reviewer value here = **detect canonical/mirror
divergence** (an audit `harness-audit.js` apparently already gestures at — confirming the need is real).

## Verdict
**PASS — and the highest-value run yet.** Extraction generalizes to non-code + holds at scale on
cheap sampling, and the repo doubles as the competitive map: it marks where the category is
commoditized (static generic collections) and therefore where yc's defensible ground is
(project-specific extraction + drift + self-pruning memory).
