import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "accent" | "secondary" | "ghost" | "inverse" | "danger";
type Common = { variant?: Variant; size?: "md" | "sm"; className?: string; children: ReactNode };

export function Button({ variant = "primary", size = "md", loading, className, children, disabled, ...rest }: Common & { loading?: boolean } & Omit<ComponentProps<"button">, "children">) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled}
      aria-busy={loading || undefined}
      onClick={loading ? undefined : rest.onClick}
      className={cn("btn", `btn-${variant}`, size === "sm" && "btn-sm", className)}
    >
      {loading && <span className="wu-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant = "primary", size = "md", className, children, href, ...rest }: Common & { href: string } & Omit<ComponentProps<typeof Link>, "href" | "children">) {
  return (
    <Link href={href} {...rest} className={cn("btn", `btn-${variant}`, size === "sm" && "btn-sm", className)}>
      {children}
    </Link>
  );
}
