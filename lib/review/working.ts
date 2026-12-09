import { isBulletLine, stripBullet } from "@/lib/resume/lines";

/** Replace the nth non-blank line (L1..Ln) of `text`, keeping its bullet marker and indentation. */
export function applyLineEdit(text: string, lineId: string, replacement: string): string {
  const n = Number(lineId.replace(/^L/, ""));
  const raw = text.split("\n");
  let count = 0;
  const clean = replacement.replace(/\s*\n\s*/g, " ").trim();
  if (!clean) return text;
  for (let i = 0; i < raw.length; i++) {
    if (!raw[i].trim()) continue;
    count++;
    if (count === n) {
      const line = raw[i];
      const indent = line.match(/^\s*/)?.[0] ?? "";
      const body = stripBullet(clean);
      raw[i] = isBulletLine(line) ? `${indent}• ${body}` : `${indent}${clean}`;
      return raw.join("\n");
    }
  }
  return text;
}

/** Text of each non-blank line keyed by id. */
export function lineMap(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  let n = 0;
  for (const l of text.split("\n")) if (l.trim()) out[`L${++n}`] = l.trim();
  return out;
}
