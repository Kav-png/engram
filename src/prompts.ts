// Where the taste lives. This file is the actual IP — everything else is plumbing.
import type { ScanResult } from "./scan.ts";
import type { Pattern } from "./engram.ts";

const SPECIFICITY = `A pattern is only worth recording if it is SPECIFIC to THIS repository — the kind of
unwritten rule a new contributor would learn only by getting a pull request rejected.

THE COPY-PASTE TEST (apply to every candidate): would the rule still be true if pasted into an
unrelated repo's README? If YES, it is GENERIC — DROP it. Keep only rules that name real symbols,
files, or idioms from THIS repo. Reject vague advice like "uses async/await", "has types",
"keeps functions small", "good error handling", "follows REST".`;

export function extractionPrompt(scan: ScanResult): { system: string; user: string } {
  const system = `You are Engram, a precise code-archaeology tool. You infer a repository's OWN design
patterns and conventions from sampled source, and you are ruthlessly concrete.

${SPECIFICITY}

Output ONLY JSON (no prose, no markdown fences):
{"patterns":[{"id":"kebab-id","rule":"one sentence naming real symbols/files","kind":"convention|smell|inconsistency","evidence":[{"file":"exact/path/from/samples","line":12}],"consistency":{"followed":N,"total":M},"specificity":"specific","confidence":0.0}]}

Rules:
- Rank by how load-bearing the pattern is. Aim for 6-10 patterns.
- Every pattern needs >=1 evidence site using an EXACT file path from the samples and a best-effort line number.
- Include up to 2 items with kind "inconsistency" or "smell" where the code CONTRADICTS its own convention
  (e.g. one module does X a third different way) — these are the most valuable findings.
- Drop anything that fails the copy-paste test. Never output "specificity":"generic".`;

  const fileBlocks = scan.samples.map((s) => `\n===== ${s.path} =====\n${s.content}`).join("\n");
  const user = `Repository shape (files-per-cluster):\n${scan.tree}\n\nSampled files (${scan.samples.length} of ${scan.fileCount} total):\n${fileBlocks}`;
  return { system, user };
}

export function reviewPrompt(patterns: Pattern[], diff: string): { system: string; user: string } {
  const system = `You are Engram's reviewer. You check a git diff against the repository's OWN established
patterns (provided below). Flag ONLY where the change violates, is inconsistent with, or misses an
established pattern.

Precision over recall: stay SILENT unless you can name the pattern and point to the offending line.
NEVER invent generic best-practice advice. An empty result is a good, valid answer.

Output ONLY JSON:
{"flags":[{"patternId":"id-from-list","severity":"violation|inconsistency|miss","file":"path","line":N,"message":"what is wrong + the fix, citing the established pattern"}]}`;

  const list = patterns.map((p) => `- [${p.id}] (${p.kind}) ${p.rule}`).join("\n");
  const user = `Established patterns:\n${list}\n\nGit diff under review:\n${diff}`;
  return { system, user };
}
