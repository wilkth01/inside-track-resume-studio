import { loadOwnedResume } from "@/lib/draft";
import { coerceResume } from "@/lib/resume/types";
import { buildResumeDocx } from "@/lib/export/resumeDocx";
import { isTemplateId } from "@/lib/templates/meta";
import type { SectionId } from "@/lib/resume/sections";
import { logEvent } from "@/lib/usage";
import { handleError, jsonError } from "@/lib/api";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await loadOwnedResume(id);
    if (!r) return jsonError("We couldn't find that resume.", 404);
    const t = new URL(req.url).searchParams.get("template");
    const template = isTemplateId(t) ? t : isTemplateId(r.templateId) ? r.templateId : "basic";
    const data = coerceResume(r.data);
    const buf = await buildResumeDocx(data, template, r.sectionOrder as SectionId[] | null);
    await logEvent(r.userId, "export_docx", { templateId: template, resumeId: id });
    const base = (data.contact.name || "Resume").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "Resume";
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${base}-${template === "academic" ? "CV" : "Resume"}.docx"`,
      },
    });
  } catch (e) {
    return handleError(e);
  }
}
