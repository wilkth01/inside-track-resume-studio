import { useId, type ReactNode } from "react";

export function FormField({ label, tip, error, children, id: idProp, optional }: { label: string; tip?: string; error?: string; optional?: boolean; id?: string; children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode }) {
  const auto = useId();
  const id = idProp || auto;
  const describedBy = [tip ? `${id}-tip` : null, error ? `${id}-err` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label} {optional && <span className="font-normal text-secondary">(optional)</span>}
      </label>
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {tip && <p id={`${id}-tip`} className="field-tip m-0">{tip}</p>}
      {error && <p id={`${id}-err`} className="field-error m-0">{error}</p>}
    </div>
  );
}
