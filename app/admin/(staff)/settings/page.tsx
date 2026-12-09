import type { Metadata } from "next";
import { db } from "@/lib/db";
import { llmStatus } from "@/lib/llm";
import { estimateCost, MODEL_PRICES } from "@/lib/llm/pricing";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ResetDemo, Retention } from "@/components/admin/SettingsControls";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

const PROVIDER_LABEL: Record<string, string> = { mock: "Mock (offline, no key)", anthropic: "Anthropic", openai: "OpenAI-compatible", "seeded-example": "Seeded example" };
const money = (n: number) => (n === 0 ? "$0.00" : n < 0.01 ? "< $0.01" : `$${n.toFixed(2)}`);
const num = (n: number) => n.toLocaleString("en-US");

export default async function SettingsPage() {
  const status = llmStatus();
  const groups = await db.llmCall.groupBy({
    by: ["provider", "model", "task"],
    _count: { _all: true },
    _sum: { inputTokens: true, outputTokens: true },
    _avg: { latencyMs: true },
    orderBy: [{ provider: "asc" }, { task: "asc" }],
  });
  const failures = await db.llmCall.groupBy({ by: ["provider", "model", "task"], where: { ok: false }, _count: { _all: true } });
  const rows = groups.map((g) => {
    const input = g._sum.inputTokens ?? 0;
    const output = g._sum.outputTokens ?? 0;
    return {
      key: `${g.provider}-${g.model}-${g.task}`, provider: g.provider, model: g.model, task: g.task, calls: g._count._all,
      failed: failures.find((f) => f.provider === g.provider && f.model === g.model && f.task === g.task)?._count._all ?? 0,
      input, output, latency: Math.round(g._avg.latencyMs ?? 0), cost: estimateCost(g.model, input, output), priced: g.model in MODEL_PRICES,
    };
  });
  const real = rows.filter((r) => r.provider !== "seeded-example");
  const total = (rs: typeof rows) => rs.reduce((a, r) => ({ calls: a.calls + r.calls, input: a.input + r.input, output: a.output + r.output, cost: a.cost + r.cost }), { calls: 0, input: 0, output: 0, cost: 0 });
  const tReal = total(real);
  const tSeed = total(rows.filter((r) => r.provider === "seeded-example"));
  const lastSeeded = await db.appState.findUnique({ where: { key: "lastSeededAt" } });
  return (
    <>
      <AdminHeader title="Settings" deck="Model status, token usage and the demo's data controls." />
      <div className="container-page flex flex-col gap-6 pb-12">
        <section aria-labelledby="llm-h" className="bg-white p-5 shadow-sm">
          <h2 id="llm-h" className="m-0 mb-3 text-2xl!">AI Model</h2>
          <dl className="m-0 grid gap-x-6 gap-y-2 sm:grid-cols-[200px_1fr]">
            <dt className="font-semibold">Provider</dt><dd className="m-0">{PROVIDER_LABEL[status.provider]}</dd>
            <dt className="font-semibold">Model</dt><dd className="m-0 font-mono text-sm">{status.model}</dd>
            <dt className="font-semibold">Fast Model</dt><dd className="m-0 font-mono text-sm">{status.fastModel}</dd>
            <dt className="font-semibold">API Key</dt>
            <dd className="m-0">{status.provider === "mock" ? "Not needed in mock mode" : <span className={cn("tag", status.keyPresent ? "tag-navy" : "tag-warn")}>{status.keyPresent ? "Present" : "Missing"}</span>}</dd>
          </dl>
          {status.error && <p role="alert" className="field-error mt-3 mb-0">{status.error} Set it in .env.local and restart the server.</p>}
          <p className="m-0 mt-3 text-sm text-secondary">Switch providers with LLM_PROVIDER (mock, anthropic or openai) in .env.local. Keys are read from the environment and never shown here or sent to the browser.</p>
        </section>

        <section aria-labelledby="usage-h" className="bg-white p-5 shadow-sm">
          <h2 id="usage-h" className="m-0 mb-1 text-2xl!">Usage and Estimated Cost</h2>
          <p className="m-0 mb-3 text-sm text-secondary">
            This server: {num(tReal.calls)} calls, {num(tReal.input + tReal.output)} tokens, {money(tReal.cost)} estimated.
            {tSeed.calls > 0 && <> Rows marked Seeded Example are illustrative history added by the demo seed ({num(tSeed.calls)} calls, {money(tSeed.cost)}) so the table shows what real-provider costs look like; they are not real spend.</>}
            {" "}Estimates use per-million-token prices in lib/llm/pricing.ts.
          </p>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Usage table (scrolls sideways on small screens)">
            <table className="w-full min-w-[860px] border-collapse text-left text-[15px]">
              <caption className="sr-only">LLM calls by provider, model and task</caption>
              <thead>
                <tr className="border-b-2 border-navy text-sm">
                  {["Task", "Provider", "Model", "Calls", "Failed", "Input Tokens", "Output Tokens", "Avg Latency", "Est. Cost"].map((h, i) => <th key={h} scope="col" className={cn("px-3 py-2", i >= 3 && "text-right")}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key} className="border-b border-line-subtle">
                    <td className="px-3 py-2 font-mono text-sm">{r.task}</td>
                    <td className="px-3 py-2">{r.provider === "seeded-example" ? <span className="tag tag-warn">Seeded Example</span> : PROVIDER_LABEL[r.provider] ?? r.provider}</td>
                    <td className="px-3 py-2 font-mono text-sm">{r.model}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{num(r.calls)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{num(r.failed)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{num(r.input)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{num(r.output)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.latency >= 1000 ? `${(r.latency / 1000).toFixed(1)} s` : `${r.latency} ms`}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.priced ? money(r.cost) : "No price set"}</td>
                  </tr>
                ))}
                {!rows.length && <tr><td colSpan={9} className="px-3 py-3 text-secondary">No model calls yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="reset-h" className="bg-white p-5 shadow-sm">
            <h2 id="reset-h" className="m-0 mb-3 text-2xl!">Reset Demo Data</h2>
            <ResetDemo />
            {lastSeeded && <p className="m-0 mt-3 text-sm text-secondary">Last reset {new Date(lastSeeded.value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}.</p>}
          </section>
          <section aria-labelledby="ret-h" className="bg-white p-5 shadow-sm">
            <h2 id="ret-h" className="m-0 mb-3 text-2xl!">Delete Old Student Data</h2>
            <Retention />
          </section>
        </div>
      </div>
    </>
  );
}
