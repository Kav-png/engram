// The cheap structural pass — NO LLM. Walks the repo, clusters by shape, and samples a
// representative, budget-bounded slice. This is the efficiency core: tokens are the budget.
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative, extname, dirname } from "node:path";

const DENY_DIRS = new Set([
  "node_modules", "dist", "build", "out", "coverage", "target", "vendor", "venv",
  "__pycache__", "site-packages",
]);
const DENY_EXT = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".svg", ".ico", ".webp", ".pdf", ".lock", ".zip",
  ".gz", ".tar", ".woff", ".woff2", ".ttf", ".eot", ".mp3", ".mp4", ".mov", ".bin",
  ".wasm", ".pyc", ".map", ".ics", ".csv", ".parquet",
  ".ai", ".sketch", ".fig", ".psd", ".eps", ".webm", ".avif", ".heic", ".ipynb",
]);
const DENY_FILE = new Set([
  "package-lock.json", "yarn.lock", "pnpm-lock.yaml", "poetry.lock", "Cargo.lock",
  "uv.lock", ".DS_Store",
]);

const MAX_FILE_BYTES = 16 * 1024; // never send more than 16 KB of any single file
const DEFAULT_BUDGET = 120 * 1024; // total source budget handed to the model

export interface SampleFile { path: string; bytes: number; content: string; }
export interface Cluster { key: string; dir: string; ext: string; count: number; files: string[]; }
export interface ScanResult {
  root: string;
  fileCount: number;
  clusters: Cluster[];
  samples: SampleFile[];
  sampledBytes: number;
  tree: string;
}

function loadGitignore(root: string): string[] {
  const p = join(root, ".gitignore");
  if (!existsSync(p)) return [];
  return readFileSync(p, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => l.replace(/^\//, "").replace(/\/$/, ""));
}

// Light, approximate .gitignore matching — segment / prefix / simple glob. Good enough; cheap.
function ignored(rel: string, patterns: string[]): boolean {
  const segs = rel.split("/");
  for (const pat of patterns) {
    if (pat.includes("*")) {
      const re = new RegExp("^" + pat.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");
      if (re.test(rel) || segs.some((s) => re.test(s))) return true;
    } else if (segs.includes(pat) || rel === pat || rel.startsWith(pat + "/")) {
      return true;
    }
  }
  return false;
}

function walk(root: string, gitignore: string[]): string[] {
  const out: string[] = [];
  const stack = [root];
  while (stack.length) {
    const cur = stack.pop()!;
    let entries;
    try { entries = readdirSync(cur, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      const full = join(cur, e.name);
      const rel = relative(root, full);
      if (e.isDirectory()) {
        if (e.name.startsWith(".") || DENY_DIRS.has(e.name) || ignored(rel, gitignore)) continue;
        stack.push(full);
      } else if (e.isFile()) {
        if (DENY_FILE.has(e.name) || e.name.includes(".min.")) continue;
        if (DENY_EXT.has(extname(e.name).toLowerCase())) continue;
        if (ignored(rel, gitignore)) continue;
        out.push(full);
      }
    }
  }
  return out;
}

const ENTRY = /(^|\/)(index|main|cli|app|mod|__init__|server|router|routes|api)\.\w+$/i;

export function scanRepo(root: string, opts: { budget?: number; perCluster?: number } = {}): ScanResult {
  const budget = opts.budget ?? DEFAULT_BUDGET;
  const files = walk(root, loadGitignore(root));

  const clusterMap = new Map<string, Cluster>();
  for (const f of files) {
    const rel = relative(root, f);
    const ext = extname(f).toLowerCase() || "(none)";
    const dir = dirname(rel);
    const key = `${dir}/*${ext}`;
    let c = clusterMap.get(key);
    if (!c) { c = { key, dir, ext, count: 0, files: [] }; clusterMap.set(key, c); }
    c.count++;
    c.files.push(rel);
  }
  const clusters = [...clusterMap.values()].sort((a, b) => b.count - a.count);

  // Sample entrypoints first, then spread EVENLY across the cluster's size distribution
  // (small + medium + large) so a 30-file cluster speaks louder than a 3-file one, and big
  // important files aren't crowded out by a pile of tiny ones. cap ~= sqrt(cluster size).
  const pick = (c: Cluster): string[] => {
    const cap = opts.perCluster ?? Math.min(6, Math.max(1, Math.ceil(Math.sqrt(c.count))));
    const sized = c.files
      .map((rel) => {
        let size = 0;
        try { size = statSync(join(root, rel)).size; } catch { /* ignore */ }
        return { rel, size };
      })
      .sort((a, b) => a.size - b.size);
    const entries = sized.filter((x) => ENTRY.test(x.rel)).map((x) => x.rel);
    const rest = sized.filter((x) => !ENTRY.test(x.rel));
    const n = Math.max(0, Math.min(cap - entries.length, rest.length));
    const spread: string[] = [];
    for (let i = 0; i < n; i++) spread.push(rest[Math.floor(((i + 0.5) * rest.length) / n)]!.rel);
    return [...new Set([...entries, ...spread])].slice(0, cap);
  };

  const samples: SampleFile[] = [];
  let sampledBytes = 0;
  for (const c of clusters) {
    if (sampledBytes >= budget) break;
    for (const rel of pick(c)) {
      if (sampledBytes >= budget) break;
      let content = "";
      try { content = readFileSync(join(root, rel), "utf8"); } catch { continue; }
      if (!content.trim()) continue;
      const sliced = content.length > MAX_FILE_BYTES ? content.slice(0, MAX_FILE_BYTES) + "\n…[truncated]…\n" : content;
      const bytes = Buffer.byteLength(sliced, "utf8");
      if (sampledBytes + bytes > budget && samples.length) continue;
      samples.push({ path: rel, bytes, content: sliced });
      sampledBytes += bytes;
    }
  }

  const tree = clusters.slice(0, 40).map((c) => `${String(c.count).padStart(4)}  ${c.dir}/*${c.ext}`).join("\n");
  return { root, fileCount: files.length, clusters, samples, sampledBytes, tree };
}
