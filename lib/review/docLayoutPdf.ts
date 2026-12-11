import "server-only";
import type { ResumeLine } from "@/lib/resume/lines";
import { matchLayout, type DocLayout, type PageItems } from "./docLayout";

/** Reads text positions from a PDF and maps resume lines onto them. Returns null if the PDF can't be read. */
export async function computeDocLayout(pdf: Uint8Array, lines: ResumeLine[]): Promise<DocLayout | null> {
  try {
    const { getDocumentProxy, extractTextItems } = await import("unpdf");
    const proxy = await getDocumentProxy(pdf.slice());
    const { items } = await extractTextItems(proxy);
    const pages: PageItems[] = [];
    for (let i = 0; i < proxy.numPages; i++) {
      const page = await proxy.getPage(i + 1);
      const [x0, y0, x1, y1] = page.view;
      pages.push({
        w: x1 - x0,
        h: y1 - y0,
        items: (items[i] ?? []).map((it) => ({ str: it.str, x: it.x - x0, top: y1 - it.y, w: it.width, size: it.fontSize || it.height || 10 })),
      });
    }
    return matchLayout(pages, lines);
  } catch {
    return null;
  }
}
