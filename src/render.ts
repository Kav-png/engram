import type { EngramFile, Pattern } from "./engram.ts";

export function renderEngramMarkdown(data: EngramFile): string {
  const out: string[] = [];
  out.push(`# ENGRAM — ${data.repo}`, "");
  out.push(`> ${data.patterns.length} project-specific patterns, extracted by \`engram\` using \`${data.model}\`.`);
  out.push(`> Generated ${data.generatedAt}. Generated file — re-run \`engram extract\` to refresh.`, "");

  const byKind = (k: Pattern["kind"]) => data.patterns.filter((p) => p.kind === k);
  const section = (title: string, ps: Pattern[]) => {
    if (!ps.length) return;
    out.push(`## ${title}`, "");
    ps.forEach((p, i) => {
      out.push(`### ${i + 1}. ${p.rule}`);
      const meta: string[] = [];
      if (p.consistency) meta.push(`consistency ${p.consistency.followed}/${p.consistency.total}`);
      meta.push(`confidence ${p.confidence}`);
      out.push(`*${meta.join(" · ")}*`);
      for (const e of p.evidence) out.push(`- \`${e.file}${e.line ? ":" + e.line : ""}\``);
      out.push("");
    });
  };
  section("Conventions", byKind("convention"));
  section("⚠ Inconsistencies & smells", [...byKind("inconsistency"), ...byKind("smell")]);
  return out.join("\n") + "\n";
}

export interface Flag { patternId: string; severity: string; file: string; line?: number; message: string; }

export function renderFlags(flags: Flag[]): string {
  if (!flags.length) return "✓ No drift — the changes conform to the repo's established patterns.";
  const icon = (s: string) => (s === "violation" ? "✗" : s === "inconsistency" ? "⚠" : "•");
  const head = `Found ${flags.length} issue${flags.length === 1 ? "" : "s"}:\n`;
  return head + flags
    .map((f) => `${icon(f.severity)} ${f.file}${f.line ? ":" + f.line : ""}  [${f.patternId}]\n  ${f.message}`)
    .join("\n\n");
}
