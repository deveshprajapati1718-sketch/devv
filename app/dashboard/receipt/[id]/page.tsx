"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { send } from "@/lib/client";
import { fmt } from "@/lib/api";
/* eslint-disable @typescript-eslint/no-explicit-any */
export default function Receipt() {
  const { id } = useParams<{ id: string }>(); const [o, setO] = useState<any>(null); const [err, setErr] = useState("");
  useEffect(() => { send(`/api/orders/${id}`, "GET").then((r) => (r.ok ? setO(r.data) : setErr(r.data.error))); }, [id]);
  if (err) return <main className="p-8">{err}</main>; if (!o) return <main className="p-8 text-ink-500">Loading…</main>;
  const $ = (n: number) => fmt(n, o.currency); const paid = o.payments.reduce((a: number, p: any) => a + p.amount, 0); const refunded = o.refunds.reduce((a: number, p: any) => a + p.amount, 0);
  const row = "flex justify-between"; const lines: [string, number][] = [["Subtotal", o.subtotal], ["Discount" + (o.couponCode ? ` (${o.couponCode})` : ""), -o.discount], ["Service charge", o.serviceCharge], ["Tax", o.tax], ["Delivery", o.deliveryFee]];
  return (
    <main className="mx-auto max-w-sm p-5 text-sm">
      <style>{`@media print { .noprint { display: none } body { background: #fff } }`}</style>
      <div className="card space-y-2 font-mono"><h1 className="text-center text-lg font-bold">{o.restaurant}</h1><p className="text-center text-xs">Order #{o.number} · {o.type.replace("_", "-").toLowerCase()}<br />{new Date(o.createdAt).toLocaleString()}</p><hr />
        {o.items.filter((i:any)=>!(Array.isArray(i.modifiers)&&i.modifiers.some((m:any)=>m.kind==="COMBO_COMPONENT"))).map((i: any) => <div key={i.id} className="space-y-0.5"><p className={row}><span>{i.qty} × {i.name}</span><span>{$(i.qty * i.unitPrice)}</span></p>{Array.isArray(i.modifiers)&&i.modifiers.length>0&&<p className="pl-3 text-xs">+ {i.modifiers.map((m:any)=>m.name).join(", ")}</p>}</div>)}{(o.comboLines??[]).map((c:any)=><div key={c.id} className="space-y-0.5"><p className={row}><span>{c.qty} × {c.name} (combo)</span><span>{$(c.qty*c.unitPrice)}</span></p>{Array.isArray(c.includedItems)&&<p className="pl-3 text-xs">Includes: {c.includedItems.map((x:any)=>`${x.qty} × ${x.name}`).join(", ")}</p>}</div>)}<hr />
        {lines.filter(([, v]) => v !== 0).map(([l, v]) => <p key={l} className={row}><span>{l}</span><span>{$(v)}</span></p>)}
        <p className={`${row} text-base font-bold`}><span>TOTAL</span><span>{$(o.total)}</span></p><hr />
        {o.payments.map((p: any) => <p key={p.id} className={row}><span>Paid {p.method.toLowerCase()}</span><span>{$(p.amount)}</span></p>)}
        {refunded > 0 && <p className={row}><span>Refunded</span><span>−{$(refunded)}</span></p>}{o.total - paid > 0 && <p className={`${row} font-bold`}><span>Balance due</span><span>{$(o.total - paid)}</span></p>}
        <p className="pt-2 text-center text-xs">Thank you!</p></div>
      <button className="btn-primary noprint mt-4 w-full" onClick={() => window.print()}>Print receipt</button>
    </main>);
}
