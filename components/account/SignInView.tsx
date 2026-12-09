"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn, LogOut, UserRound } from "lucide-react";
import { Button } from "@/components/ui/Button";

type Demo = { email: string; name: string; classYear: string; major: string; note: string };

export function SignInView({ current, demos, guestWork }: { current: { name: string; guest: boolean } | null; demos: Demo[]; guestWork: number }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signIn(body: object, key: string) {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch("/api/auth/signin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "We couldn't sign you in. Try again.");
      router.push("/my");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't sign you in.");
      setBusy(null);
    }
  }

  async function signOut() {
    setBusy("out");
    await fetch("/api/auth/signout", { method: "POST" });
    router.refresh();
    setBusy(null);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <section aria-labelledby="own-h" className="self-start bg-white p-6 shadow-sm md:p-8">
        {current && !current.guest && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-l-4 border-wu-yellow bg-sunken px-4 py-3">
            <p className="m-0 text-[15px]">Signed in as <strong className="text-heading">{current.name}</strong></p>
            <Button variant="secondary" size="sm" loading={busy === "out"} onClick={() => void signOut()}><LogOut size={16} aria-hidden="true" /> Sign Out</Button>
          </div>
        )}
        <h2 id="own-h" className="m-0 mb-2 text-2xl!">{current && !current.guest ? "Switch Account" : "Sign In With Your Name"}</h2>
        <p className="m-0 mb-5 text-[15px] text-secondary">This demo has no passwords. Your work is saved to this email on this computer only.</p>
        {current?.guest && guestWork > 0 && (
          <p className="m-0 mb-5 text-[15px]">You have {guestWork} saved item{guestWork === 1 ? "" : "s"} from this visit. Signing in keeps them.</p>
        )}
        <form onSubmit={(e) => { e.preventDefault(); void signIn({ name, email }, "own"); }} className="flex flex-col gap-4" noValidate>
          <div>
            <label htmlFor="si-name" className="field-label">Full Name</label>
            <input id="si-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
          </div>
          <div>
            <label htmlFor="si-email" className="field-label">Email</label>
            <input id="si-email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </div>
          {error && <p role="alert" className="field-error m-0">{error}</p>}
          <div><Button type="submit" loading={busy === "own"} disabled={!name.trim() || !email.trim()}><LogIn size={18} aria-hidden="true" /> Sign In</Button></div>
        </form>
      </section>

      <section aria-labelledby="demo-h">
        <h2 id="demo-h" className="m-0 mb-1 text-2xl!">Or Try a Demo Student</h2>
        <p className="m-0 mb-5 text-[15px] text-secondary">Demo data. These students are fictional, and each has a resume and past reviews to explore.</p>
        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
          {demos.map((d) => (
            <li key={d.email} className="flex flex-col gap-2 border-t-4 border-wu-blue bg-white p-5 shadow-sm">
              <p className="m-0 flex items-center gap-2 text-lg font-semibold text-heading"><UserRound size={20} className="text-wu-blue" aria-hidden="true" /> {d.name}</p>
              <p className="m-0 text-sm text-secondary">{d.major} · Class of {d.classYear}</p>
              <p className="m-0 flex-1 text-[15px]">{d.note}</p>
              <div><Button variant="secondary" size="sm" loading={busy === d.email} onClick={() => void signIn({ demoEmail: d.email }, d.email)} aria-label={`Sign in as ${d.name}`}>Sign In as {d.name.split(" ")[0]}</Button></div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
