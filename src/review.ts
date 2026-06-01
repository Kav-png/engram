import { execFileSync } from "node:child_process";
import { loadEngram, type Pattern } from "./engram.ts";
import { reviewPrompt } from "./prompts.ts";
import { complete } from "./provider.ts";
import { parseLooseJson } from "./json.ts";
import { renderFlags, type Flag } from "./render.ts";

export interface ReviewOpts { model: string; staged: boolean; dryRun: boolean; json: boolean; }

export async function runReview(root: string, opts: ReviewOpts): Promise<void> {
  const engram = loadEngram(root);
  if (!engram) {
    console.error("No .engram found here. Run `engram extract` first.");
    process.exit(1);
  }

  const args = ["diff", "--unified=3"];
  if (opts.staged) args.push("--staged");
  let diff = "";
  try {
    diff = execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  } catch (e) {
    console.error("git diff failed:", (e as Error).message);
    process.exit(1);
  }
  if (!diff.trim()) {
    console.log(`No ${opts.staged ? "staged " : ""}changes to review.`);
    return;
  }

  const changed = parseChangedFiles(diff);
  const matched = matchPatterns(engram.patterns, changed);
  const relevant = matched.length ? matched : engram.patterns;
  console.log(`reviewing ${changed.length} changed file(s) against ${relevant.length}/${engram.patterns.length} pattern(s)…`);

  if (opts.dryRun) {
    console.log(relevant.map((p) => `  · [${p.id}] ${p.rule}`).join("\n"));
    return;
  }

  const { system, user } = reviewPrompt(relevant, diff);
  const raw = await complete({ system, user, model: opts.model, maxTokens: 2048 });
  const flags = parseFlags(raw);

  if (opts.json) {
    console.log(JSON.stringify({ flags }, null, 2));
    return;
  }
  console.log("\n" + renderFlags(flags));
}

function parseChangedFiles(diff: string): string[] {
  const files: string[] = [];
  for (const line of diff.split("\n")) {
    const m = line.match(/^\+\+\+ b\/(.+)$/);
    if (m && m[1] && m[1] !== "/dev/null") files.push(m[1]);
  }
  return files;
}

// Cheap relevance: a pattern is in-scope if its evidence shares a directory or extension with a change.
function matchPatterns(patterns: Pattern[], changed: string[]): Pattern[] {
  const dirOf = (f: string) => f.split("/").slice(0, -1).join("/");
  const extOf = (f: string) => f.slice(f.lastIndexOf("."));
  const dirs = new Set(changed.map(dirOf));
  const exts = new Set(changed.map(extOf));
  return patterns.filter((p) =>
    p.evidence.some((e) => changed.includes(e.file) || dirs.has(dirOf(e.file)) || exts.has(extOf(e.file))),
  );
}

function parseFlags(raw: string): Flag[] {
  try {
    const j = parseLooseJson(raw) as { flags?: unknown } | unknown[];
    const arr = Array.isArray(j) ? j : (j as { flags?: unknown }).flags;
    return Array.isArray(arr) ? (arr as Flag[]) : [];
  } catch {
    return [];
  }
}
