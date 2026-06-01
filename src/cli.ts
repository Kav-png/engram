#!/usr/bin/env node
import { parseArgs } from "node:util";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runExtract } from "./extract.ts";
import { runReview } from "./review.ts";
import { loadDotenv } from "./env.ts";

const DEFAULT_MODEL = process.env.ENGRAM_MODEL ?? "anthropic/claude-haiku-4-5";

function printHelp(): void {
  console.log(`engram — read a repo's own patterns, then review changes for drift against them.

Usage:
  engram extract [path]        Cold-start: scan, sample, and write .engram/
  engram review  [path]        Review the working-tree diff against .engram/

Options:
  --model <provider/name>      Default: ${DEFAULT_MODEL}  (env: ENGRAM_MODEL)
  --dry-run                    Run the cheap pass only; no model call, no API key needed
  --staged                     (review) Review staged changes instead of the working tree
  --json                       (review) Emit JSON
  --budget <KB>                (extract) Source budget sent to the model (default 120)
  -h, --help

Keys (pick one):  ANTHROPIC_API_KEY   |   OPENAI_API_KEY [+ OPENAI_BASE_URL]`);
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    model: { type: "string" },
    "dry-run": { type: "boolean", default: false },
    staged: { type: "boolean", default: false },
    json: { type: "boolean", default: false },
    budget: { type: "string" },
    help: { type: "boolean", short: "h", default: false },
  },
});

const cmd = positionals[0];
const path = resolve(positionals[1] ?? ".");
const model = values.model ?? DEFAULT_MODEL;

// Auto-load .env / .env.local from cwd, the target repo, and Engram's own dir (no override).
loadDotenv(process.cwd(), path, fileURLToPath(new URL("..", import.meta.url)));

if (values.help || !cmd) {
  printHelp();
  process.exit(0);
}

if (cmd === "extract") {
  await runExtract(path, {
    model,
    dryRun: values["dry-run"],
    budget: values.budget ? parseInt(values.budget, 10) * 1024 : undefined,
  });
} else if (cmd === "review") {
  await runReview(path, {
    model,
    staged: values.staged,
    dryRun: values["dry-run"],
    json: values.json,
  });
} else {
  console.error(`Unknown command: ${cmd}\n`);
  printHelp();
  process.exit(1);
}
