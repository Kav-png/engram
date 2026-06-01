import { basename } from "node:path";
import { scanRepo } from "./scan.ts";
import { extractionPrompt } from "./prompts.ts";
import { complete, estimateTokens } from "./provider.ts";
import { parseLooseJson } from "./json.ts";
import { saveEngram, type EngramFile, type Pattern, type PatternKind } from "./engram.ts";
import { renderEngramMarkdown } from "./render.ts";

export interface ExtractOpts { model: string; dryRun: boolean; budget?: number; }

export async function runExtract(root: string, opts: ExtractOpts): Promise<void> {
  const scan = scanRepo(root, { budget: opts.budget });
  const { system, user } = extractionPrompt(scan);
  const tok = estimateTokens(system + user);
  console.log(
    `scanned ${scan.fileCount} files → ${scan.clusters.length} clusters · ` +
    `sampled ${scan.samples.length} files (${(scan.sampledBytes / 1024).toFixed(0)} KB, ~${tok} tok)`,
  );

  if (opts.dryRun) {
    console.log(`\n--dry-run — would send these samples to ${opts.model}:`);
    for (const s of scan.samples) console.log(`  ${s.path}  (${(s.bytes / 1024).toFixed(1)} KB)`);
    console.log(`\nTop clusters:\n${scan.tree.split("\n").slice(0, 12).join("\n")}`);
    return;
  }

  const raw = await complete({ system, user, model: opts.model, maxTokens: 4096 });
  const now = new Date().toISOString();
  const patterns = parsePatterns(raw).map((p) => normalize(p, now));
  if (!patterns.length) {
    console.error("Model returned no usable patterns. Raw response:\n" + raw.slice(0, 500));
    process.exit(1);
  }
  const data: EngramFile = { version: 1, repo: basename(root), generatedAt: now, model: opts.model, patterns };
  saveEngram(root, data, renderEngramMarkdown(data));
  console.log(`\n✓ wrote .engram/patterns.json + .engram/ENGRAM.md  (${patterns.length} patterns)`);
  for (const p of patterns) console.log(`  · ${p.rule}`);
}

const KINDS: PatternKind[] = ["convention", "smell", "inconsistency"];

function parsePatterns(raw: string): Record<string, unknown>[] {
  const j = parseLooseJson(raw) as { patterns?: unknown } | unknown[];
  const arr = Array.isArray(j) ? j : (j as { patterns?: unknown }).patterns;
  if (!Array.isArray(arr)) return [];
  return arr.filter((p): p is Record<string, unknown> => !!p && typeof p === "object" && (p as Record<string, unknown>).specificity !== "generic");
}

function normalize(p: Record<string, unknown>, now: string): Pattern {
  const c = p.consistency as { followed?: number; total?: number } | undefined;
  const followed = Number(c?.followed) || 0;
  const total = Number(c?.total) || 0;
  const ev = Array.isArray(p.evidence) ? (p.evidence as Record<string, unknown>[]) : [];
  return {
    id: String(p.id ?? "pattern").trim(),
    rule: String(p.rule ?? "").trim(),
    kind: KINDS.includes(p.kind as PatternKind) ? (p.kind as PatternKind) : "convention",
    evidence: ev.map((e) => ({ file: String(e.file ?? ""), line: Number(e.line) || 0, snippet: e.snippet ? String(e.snippet) : undefined })),
    consistency: total ? { followed, total, ratio: +(followed / total).toFixed(2) } : undefined,
    specificity: "specific",
    confidence: typeof p.confidence === "number" ? p.confidence : 0.7,
    createdAt: now,
    lastSeenAt: now,
    accessCount: 0,
    strength: 1.0,
  };
}
