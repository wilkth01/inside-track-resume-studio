import type { ResumeLine } from "@/lib/resume/lines";

/** Where each resume line sits on the original PDF. Coordinates are PDF points from the page's top-left corner. */
export type Box = { p: number; x: number; y: number; w: number; h: number };
export type DocLayout = { pages: Array<{ w: number; h: number }>; boxes: Record<string, Box[]>; unmatched: string[] };
export type PageItems = { w: number; h: number; items: Array<{ str: string; x: number; top: number; w: number; size: number }> };

/** Lowercase letters and digits only, with accents and ligatures folded, so PDF text and extracted text compare. */
export function norm(s: string): string {
  return s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Orders items into visual rows (top to bottom, left to right), the same order the PDF text extractor uses. */
function rowsOf(page: PageItems) {
  const rows: Array<{ top: number; items: PageItems["items"] }> = [];
  for (const it of page.items) {
    if (!it.str.trim()) continue;
    let row = rows.find((r) => Math.abs(r.top - it.top) < Math.max(2, it.size * 0.35));
    if (!row) rows.push((row = { top: it.top, items: [] }));
    row.items.push(it);
  }
  rows.sort((a, b) => a.top - b.top);
  for (const r of rows) r.items.sort((a, b) => a.x - b.x);
  return rows;
}

/**
 * Finds each line's text in the page text and returns one box per visual row it covers.
 * Lines are searched in order from where the previous match ended, then anywhere, then by their first 30 characters.
 */
export function matchLayout(pages: PageItems[], lines: ResumeLine[]): DocLayout {
  let stream = "";
  const owner: number[] = []; // char index -> flat item index
  const flat: Array<{ p: number; row: number; x: number; top: number; w: number; size: number }> = [];
  pages.forEach((page, p) => {
    rowsOf(page).forEach((row, ri) => {
      for (const it of row.items) {
        const n = norm(it.str);
        if (!n) continue;
        flat.push({ p, row: ri, x: it.x, top: it.top, w: it.w, size: it.size });
        stream += n;
        for (let i = 0; i < n.length; i++) owner.push(flat.length - 1);
      }
    });
  });

  const boxes: DocLayout["boxes"] = {};
  const unmatched: string[] = [];
  let cursor = 0;
  for (const line of lines) {
    const n = norm(line.text);
    if (n.length < 2) { unmatched.push(line.id); continue; }
    let at = stream.indexOf(n, cursor);
    let len = n.length;
    if (at < 0) at = stream.indexOf(n);
    if (at < 0 && n.length > 30) {
      const head = n.slice(0, 30);
      at = stream.indexOf(head, cursor);
      if (at < 0) at = stream.indexOf(head);
      len = Math.min(n.length, stream.length - Math.max(at, 0));
    }
    if (at < 0) { unmatched.push(line.id); continue; }
    cursor = at + len;
    const used = new Set<number>();
    for (let i = at; i < at + len; i++) used.add(owner[i]);
    const byRow = new Map<string, Box & { right: number; bottom: number }>();
    for (const idx of used) {
      const it = flat[idx];
      const key = `${it.p}:${it.row}`;
      const top = it.top - it.size * 0.9;
      const bottom = it.top + it.size * 0.3;
      const b = byRow.get(key);
      if (!b) byRow.set(key, { p: it.p, x: it.x, y: top, w: 0, h: 0, right: it.x + it.w, bottom });
      else { b.x = Math.min(b.x, it.x); b.right = Math.max(b.right, it.x + it.w); b.y = Math.min(b.y, top); b.bottom = Math.max(b.bottom, bottom); }
    }
    boxes[line.id] = [...byRow.values()].map((b) => ({ p: b.p, x: r1(b.x - 2), y: r1(b.y - 1), w: r1(b.right - b.x + 4), h: r1(b.bottom - b.y + 2) }));
  }
  return { pages: pages.map((p) => ({ w: r1(p.w), h: r1(p.h) })), boxes, unmatched };
}

const r1 = (x: number) => Math.round(x * 10) / 10;
