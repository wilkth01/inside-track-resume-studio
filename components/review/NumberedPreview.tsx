import { toLines } from "@/lib/resume/lines";
import { cn } from "@/lib/cn";

/** Clean numbered-line preview so the student can confirm the text was read correctly. */
export function NumberedPreview({ text, className }: { text: string; className?: string }) {
  const lines = toLines(text);
  return (
    <ol aria-label="Resume text as we read it" className={cn("m-0 list-none border border-line-subtle bg-white p-0 text-sm", className)}>
      {lines.map((l) => (
        <li key={l.id} className="flex gap-3 border-b border-line-subtle px-3 py-1.5 last:border-b-0">
          <span className="w-8 shrink-0 text-right font-mono text-xs leading-6 text-muted" aria-hidden="true">{l.n}</span>
          <span className={cn("leading-6", l.kind === "heading" && "font-bold tracking-wide text-heading", l.kind === "bullet" && "pl-3")}>
            {l.kind === "bullet" ? <><span aria-hidden="true" className="mr-2 text-wu-blue">•</span>{l.text}</> : l.text}
          </span>
        </li>
      ))}
    </ol>
  );
}
