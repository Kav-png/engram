// Lightweight .env loader — reads KEY=VALUE from .env / .env.local without overriding
// anything already in the environment. No dependency; standard CLI convenience.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

export function loadDotenv(...dirs: string[]): void {
  const seen = new Set<string>();
  for (const dir of dirs) {
    if (!dir || seen.has(dir)) continue;
    seen.add(dir);
    for (const name of [".env", ".env.local"]) {
      const p = join(dir, name);
      if (!existsSync(p)) continue;
      let text = "";
      try { text = readFileSync(p, "utf8"); } catch { continue; }
      for (const line of text.split("\n")) {
        const t = line.trim();
        if (!t || t.startsWith("#")) continue;
        const eq = t.indexOf("=");
        if (eq === -1) continue;
        const k = t.slice(0, eq).trim();
        let v = t.slice(eq + 1).trim();
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
          v = v.slice(1, -1);
        }
        if (k && process.env[k] === undefined) process.env[k] = v;
      }
    }
  }
}
