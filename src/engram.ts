// The open, model-agnostic artifact format. This file is the moat — keep it stable.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

export type PatternKind = "convention" | "smell" | "inconsistency";

export interface Evidence {
  file: string;
  line: number;
  snippet?: string;
}

export interface Pattern {
  id: string;
  rule: string;
  kind: PatternKind;
  evidence: Evidence[];
  consistency?: { followed: number; total: number; ratio: number };
  specificity: "specific" | "generic";
  confidence: number;
  // Reserved for 03-brain-memory (decay / REM / reinforcement). Present but inert in the MVP.
  createdAt: string;
  lastSeenAt: string;
  accessCount: number;
  strength: number;
}

export interface EngramFile {
  version: number;
  repo: string;
  generatedAt: string;
  model: string;
  patterns: Pattern[];
}

export function engramDir(root: string): string {
  return join(root, ".engram");
}
export function patternsPath(root: string): string {
  return join(engramDir(root), "patterns.json");
}
export function markdownPath(root: string): string {
  return join(engramDir(root), "ENGRAM.md");
}

export function loadEngram(root: string): EngramFile | null {
  const p = patternsPath(root);
  if (!existsSync(p)) return null;
  return JSON.parse(readFileSync(p, "utf8")) as EngramFile;
}

export function saveEngram(root: string, data: EngramFile, markdown: string): void {
  const dir = engramDir(root);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(patternsPath(root), JSON.stringify(data, null, 2) + "\n", "utf8");
  writeFileSync(markdownPath(root), markdown, "utf8");
}
