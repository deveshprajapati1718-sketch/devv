"use client";
import { useCallback, useEffect, useState } from "react";
import { send, input } from "@/lib/client";
import { fmt } from "@/lib/api";
/* eslint-disable @typescript-eslint/no-explicit-any */
export default function Branches() {
  const [d, setD] = useState<any>(null); const [err, setErr] = useState("");
  const load = useCallback(async () => { const r = await send("/api/branches", "GET"); if (r.ok) setD(r.data); else setErr(r.data.error); }, []);
  useEffect(() => { load(); }, [load]);
  async function act(e: React.FormEvent<HTMLFormElement>, body: object) { e.preventDefault(); const r = await send("/api/branches", "POST", body); setErr(r.ok ? "" : r.data.error); if (r.ok) e.currentTarget.reset(); load(); }
  if (!d) return <main className="p-8">{err || "Loading…"}</main>;
  const st = (id: string) => d.stats.find((x: any) => x.branchId === id);
  return (
    <main className="space-y-6 p-5 md:p-8"><h1 className="font-display text-3xl font-bold">Branches</h1>{err && <p role="alert" className="text-sm text-terracotta-600">{err}</p>}
      <p className="text-sm text-ink-500">Your plan allows {d.limit} branch(es). Only the owner can add branches and set branch prices. Inventory is still shared across branches (per-branch stock and transfers are not built).</p>
      <form className="card flex flex-wrap gap-2" onSubmit={(e) => { const f = new FormData(e.currentTarget); act(e, { kind: "branch", name: f.get("n"), address: f.get("a") || undefined }); }}><input name="n" required placeholder="Branch name" className={input} /><input name="a" placeholder="Address" className={`${input} flex-1`} /><button className="btn-primary">Add branch</button></form>
      <section className="card"><h2 className="mb-2 font-semibold">Branch comparison, last 30 days</h2>{d.branches.map((b: any) => <p key={b.id} className="flex justify-between border-t border-cream-200 py-2 text-sm first:border-0"><span>{b.name}</span><span>{st(b.id) ? `${st(b.id).orders} orders · ${fmt(st(b.id).revenue)}` : "no completed orders"}</span></p>)}</section>
      <form className="card flex flex-wrap gap-2" onSubmit={(e) => { const f = new FormData(e.currentTarget); const pr = String(f.get("p")); act(e, { kind: "override", branchId: f.get("b"), menuItemId: f.get("m"), price: pr === "" ? null : Math.round(Number(pr) * 100), available: f.get("v") === "" ? null : f.get("v") === "yes" }); }}>
        <b className="w-full">Branch price / availability override</b><select name="b" required className={input}>{d.branches.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}</select><select name="m" required className={input}>{d.dishes.map((m: any) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        <input name="p" type="number" step="0.01" min="0" placeholder="Price (blank = base)" className={input} /><select name="v" className={input}><option value="">Availability: base</option><option value="yes">Available</option><option value="no">Hidden here</option></select><button className="btn-primary">Save</button></form>
      {!!d.overrides.length && <section className="card"><h2 className="mb-2 font-semibold">Overrides</h2>{d.overrides.map((o: any) => <p key={o.id} className="border-t border-cream-200 py-1.5 text-sm">{d.branches.find((b: any) => b.id === o.branchId)?.name} · {o.menuItem.name} · {o.price == null ? "base price" : fmt(o.price)} · {o.available == null ? "base availability" : o.available ? "available" : "hidden"}</p>)}</section>}
    </main>);
}
