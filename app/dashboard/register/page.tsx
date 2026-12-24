"use client";
import { useCallback, useEffect, useState } from "react";
import { send, input } from "@/lib/client";
import { fmt } from "@/lib/api";
/* eslint-disable @typescript-eslint/no-explicit-any */
export default function Register() {
  const [d, setD] = useState<any>(null); const [err, setErr] = useState(""); const [res, setRes] = useState<any>(null);
  const load = useCallback(async () => { const r = await send("/api/register", "GET"); if (r.ok) setD(r.data); else setErr(r.data.error === "Not allowed" ? "Your role cannot use the cash register." : r.data.error); }, []);
  useEffect(() => { load(); }, [load]);
  if (!d) return <main className="p-8">{err || "Loading…"}</main>;
  const money = (n: number) => fmt(Math.round(n * 100));
  return (
    <main className="space-y-6 p-5 md:p-8"><h1 className="font-display text-3xl font-bold">Cash register</h1>{err && <p role="alert" className="text-sm text-terracotta-600">{err}</p>}
      <p className="text-sm text-ink-500">Cash expected = opening float + cash payments − cash refunds since the shift opened. Card and UPI are shown for reference. Recording payments does not require an open shift.</p>
      {!d.open ? <form className="card flex gap-2" onSubmit={async (e) => { e.preventDefault(); const x = await send("/api/register", "POST", { kind: "open", openingCash: Math.round(Number(new FormData(e.currentTarget).get("c")) * 100) }); setErr(x.ok ? "" : x.data.error); setRes(null); load(); }}><input name="c" type="number" step="0.01" min="0" required placeholder="Opening cash" className={input} /><button className="btn-primary">Open shift</button></form>
        : <div className="card space-y-3"><p>Shift open since {new Date(d.open.openedAt).toLocaleString()} · float {fmt(d.open.openingCash)}</p>
          <p className="text-sm">{Object.entries(d.open.byMethod).map(([m, v]: any) => `${m.toLowerCase()} ${fmt(v)}`).join(" · ") || "No payments yet"}{Object.keys(d.open.refunds).length > 0 && " · refunds " + Object.entries(d.open.refunds).map(([m, v]: any) => `${m.toLowerCase()} ${fmt(v)}`).join(", ")}</p>
          <p className="text-lg font-bold">Expected cash in drawer: {fmt(d.open.expectedCash)}</p>
          <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); const x = await send("/api/register", "POST", { kind: "close", countedCash: Math.round(Number(new FormData(e.currentTarget).get("c")) * 100) }); if (x.ok) { setRes(x.data); setErr(""); } else setErr(x.data.error); load(); }}><input name="c" type="number" step="0.01" min="0" required placeholder="Counted cash" className={input} /><button className="btn-primary">Close shift</button></form></div>}
      {res && <div className="card"><b>Shift closed.</b> Expected {fmt(res.expectedCash)} · counted {fmt(res.countedCash)} · <span className={res.variance === 0 ? "text-mint-600" : "text-terracotta-600"}>{res.variance === 0 ? "balanced" : (res.variance > 0 ? "over by " : "short by ") + fmt(Math.abs(res.variance))}</span></div>}
      <section className="card"><h2 className="mb-2 font-semibold">Recent shifts</h2>{!d.history.length && <p className="text-sm text-ink-500">None yet.</p>}{d.history.map((h: any) => <p key={h.id} className="flex justify-between border-t border-cream-200 py-2 text-sm"><span>{new Date(h.openedAt).toLocaleDateString()} · expected {fmt(h.expectedCash)} · counted {fmt(h.countedCash)}</span><b className={h.countedCash === h.expectedCash ? "text-mint-600" : "text-terracotta-600"}>{h.countedCash - h.expectedCash === 0 ? "balanced" : money((h.countedCash - h.expectedCash) / 100)}</b></p>)}</section>
    </main>);
}
