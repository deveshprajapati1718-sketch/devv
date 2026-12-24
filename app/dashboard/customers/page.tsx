"use client";
import { useCallback, useEffect, useState } from "react";
import { send, input } from "@/lib/client";
type C = { id: string; name: string; phone: string | null; points: number; _count: { orders: number } };
export default function Customers() {
  const [list, setList] = useState<C[]>([]); const [err, setErr] = useState("");
  const load = useCallback(async () => { const r = await send("/api/customers", "GET"); if (r.ok) setList(r.data.customers); else setErr(r.data.error); }, []);
  useEffect(() => { load(); }, [load]);
  return (
    <main className="space-y-6 p-5 md:p-8"><h1 className="font-display text-3xl font-bold">Customers & loyalty</h1>
      <p className="text-sm text-ink-500">Points are earned when an order linked to the customer is completed (rate is a restaurant setting). Redemption, tiers, segments and campaigns are not built yet.</p>
      {err && <p role="alert" className="text-sm text-terracotta-600">{err}</p>}
      <form className="card flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const r = await send("/api/customers", "POST", { name: f.get("n"), phone: f.get("p") || undefined }); setErr(r.ok ? "" : r.data.error); if (r.ok) e.currentTarget.reset(); load(); }}>
        <input name="n" required placeholder="Name" className={input} /><input name="p" placeholder="Phone" className={input} /><button className="btn-primary">Add customer</button></form>
      <section className="card">{!list.length && <p className="text-sm text-ink-500">No customers yet.</p>}
        {list.map((c) => (<div key={c.id} className="flex items-center justify-between border-t border-cream-200 py-2 text-sm first:border-0"><span>{c.name} <span className="text-ink-500">{c.phone}</span></span><span>{c._count.orders} orders · <b>{c.points} pts</b></span></div>))}</section>
    </main>);
}
