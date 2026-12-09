import { AlignmentType, Document, LevelFormat, Packer, Paragraph, TextRun, HeadingLevel } from "docx";
import { isBulletLine, isSectionHeading, stripBullet } from "@/lib/resume/lines";

/** A clean DOCX of plain resume text: name as Title, section headings as Heading 1, bullets as native list items. */
export async function plainTextToDocx(text: string): Promise<Buffer> {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const children: Paragraph[] = [];
  lines.forEach((line, i) => {
    if (i === 0) children.push(new Paragraph({ heading: HeadingLevel.TITLE, alignment: AlignmentType.CENTER, children: [new TextRun(line)] }));
    else if (i <= 2 && /@|\d{3}.*\d{4}|linkedin/i.test(line)) children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun(line)] }));
    else if (isSectionHeading(line)) children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(line.toUpperCase())] }));
    else if (isBulletLine(line)) children.push(new Paragraph({ numbering: { reference: "bullets", level: 0 }, children: [new TextRun(stripBullet(line))] }));
    else children.push(new Paragraph({ children: [new TextRun(line)] }));
  });
  const doc = new Document({
    creator: "Inside Track Resume Studio",
    title: "Revised Resume",
    styles: {
      default: { document: { run: { font: "Calibri", size: 22 } } },
      paragraphStyles: [
        { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", run: { size: 36, bold: true, color: "000000" }, paragraph: { spacing: { after: 60 } } },
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", run: { size: 24, bold: true, color: "000000" }, paragraph: { spacing: { before: 200, after: 80 }, border: { bottom: { style: "single", size: 6, color: "000000", space: 2 } } } },
      ],
    },
    numbering: { config: [{ reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 260 } } } }] }] },
    sections: [{ properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1008, bottom: 1008, left: 1080, right: 1080 } } }, children }],
  });
  return Packer.toBuffer(doc);
}
