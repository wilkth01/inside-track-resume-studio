"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function LoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
        if (res.ok) { router.push("/admin"); router.refresh(); return; }
        setError((await res.json().catch(() => ({}))).error ?? "We couldn't sign you in.");
        setBusy(false);
      }}
    >
      <div>
        <label htmlFor="admin-pw" className="field-label">Staff Password</label>
        <input id="admin-pw" type="password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" aria-invalid={error ? true : undefined} aria-describedby={error ? "admin-pw-err" : undefined} />
        {error && <p id="admin-pw-err" role="alert" className="field-error m-0">{error}</p>}
      </div>
      <div><Button type="submit" loading={busy} disabled={!password}><LogIn size={18} aria-hidden="true" /> Sign In</Button></div>
    </form>
  );
}
