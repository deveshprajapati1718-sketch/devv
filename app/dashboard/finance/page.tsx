"use client";
import { useCallback, useEffect, useState } from "react";
import { send, input } from "@/lib/client";
import { fmt } from "@/lib/api";
type F = { days: number; currency: string; completedOrders: number; subtotal: number; tax: number; total: number; payments: { method: string; amount: number }[]; expenses: { category: string; amount: number }[]; cogsEstimate: number; refundsTotal: number; recent: { id: string; category: string; amount: number; note: string | null; spentAt: string }[] };
export default function Finance() {
  const [days, setDays] = useState(30); const [f, setF] = useState<F | null>(null); const [err, setErr] = useState("");
  const load = useCallback(async () => { const r = await send(`/api/finance?days=${days}`, "GET"); if (r.ok) setF(r.data); else setErr(r.data.error === "Not allowed" ? "Your role does not have access to finance." : r.data.error); }, [days]);
  useEffect(() => { load(); }, [load]);
  if (err && !f) return <main className="p-8">{err}</main>; if (!f) return <main className="p-8 text-ink-500">Loading…</main>;
  const $ = (n: number) => fmt(n, f.currency); const expTotal = f.expenses.reduce((a, e) => a + e.amount, 0); const gross = f.subtotal - f.refundsTotal - f.cogsEstimate; const row = "flex justify-between border-t border-cream-200 py-2 text-sm first:border-0";
  return (
    <main className="space-y-6 p-5 md:p-8"><div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-3xl font-bold">Finance</h1>
      <select value={days} onChange={(e) => setDays(Number(e.target.value))} className={input}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></select></div>
      {err && <p role="alert" className="text-sm text-terracotta-600">{err}</p>}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card"><h2 className="mb-2 font-semibold">Profit & loss <span className="badge bg-mint-100 text-mint-600">recorded</span></h2>
          <p className={row}><span>Sales (net of tax, {f.completedOrders} completed orders)</span><b>{$(f.subtotal)}</b></p>
          <p className={row}><span>Refunds issued</span><b>−{$(f.refundsTotal)}</b></p>
          <p className={row}><span>Cost of goods sold <span className="badge bg-amber-100 text-amber-600">estimate</span></span><b>−{$(f.cogsEstimate)}</b></p>
          <p className={row}><span>Gross profit <span className="badge bg-amber-100 text-amber-600">estimate</span></span><b>{$(gross)}</b></p>
          <p className={row}><span>Expenses</span><b>−{$(expTotal)}</b></p>
          <p className={row}><span>Operating profit <span className="badge bg-amber-100 text-amber-600">estimate</span></span><b>{$(gross - expTotal)}</b></p>
          <p className="mt-3 text-xs text-ink-500">COGS = ingredients used by completed sales × average purchase cost from received purchase orders. Dishes without recipes count as zero cost.</p></section>
        <section className="card"><h2 className="mb-2 font-semibold">Tax collected & payments <span className="badge bg-mint-100 text-mint-600">recorded</span></h2>
          <p className={row}><span>Tax collected (rate set per restaurant)</span><b>{$(f.tax)}</b></p><p className={row}><span>Total billed</span><b>{$(f.total)}</b></p>
          {f.payments.map((p) => <p key={p.method} className={row}><span>Paid by {p.method.toLowerCase()}</span><b>{$(p.amount)}</b></p>)}{!f.payments.length && <p className="text-sm text-ink-500">No payments recorded.</p>}</section>
      </div>
      <form className="card flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); const x = new FormData(e.currentTarget); const r = await send("/api/finance", "POST", { category: x.get("c"), amount: Math.round(Number(x.get("a")) * 100), note: x.get("n") || undefined, spentAt: new Date(String(x.get("d"))).toISOString() }); setErr(r.ok ? "" : r.data.error); if (r.ok) e.currentTarget.reset(); load(); }}>
        <b className="w-full">Record expense</b><input name="c" required placeholder="Category (rent, utilities…)" className={input} /><input name="a" type="number" step="0.01" min="0.01" required placeholder="Amount" className={`${input} w-28`} /><input name="d" type="date" required className={input} /><input name="n" placeholder="Note" className={input} /><button className="btn-primary">Add</button></form>
      <section className="card"><h2 className="mb-2 font-semibold">Recent expenses</h2>{!f.recent.length && <p className="text-sm text-ink-500">None recorded.</p>}{f.recent.map((x) => <p key={x.id} className={row}><span>{x.category} · {new Date(x.spentAt).toLocaleDateString()} {x.note}</span><b>{$(x.amount)}</b></p>)}</section>
    </main>);
}
