"use client";
import { useCallback, useEffect, useState } from "react";
import { send, input } from "@/lib/client";
import { fmt } from "@/lib/api";
/* eslint-disable @typescript-eslint/no-explicit-any */
const next: Record<string, [string, string]> = { ASSIGNED: ["OUT_FOR_DELIVERY", "Picked up"], OUT_FOR_DELIVERY: ["DELIVERED", "Delivered"] };
export default function Delivery() {
  const [d, setD] = useState<any>({ zones: [], orders: [], drivers: [] }); const [err, setErr] = useState("");
  const load = useCallback(async () => { const r = await send("/api/delivery", "GET"); if (r.ok) setD(r.data); else setErr(r.data.error); }, []);
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);
  async function act(body: object, form?: HTMLFormElement) { const r = await send("/api/delivery", "POST", body); setErr(r.ok ? "" : r.data.error); if (r.ok) form?.reset(); load(); }
  return (
    <main className="space-y-6 p-5 md:p-8"><h1 className="font-display text-3xl font-bold">Delivery</h1>{err && <p role="alert" className="text-sm text-terracotta-600">{err}</p>}
      <p className="text-sm text-ink-500">Delivery orders are created in POS (address + zone). Staff can assign a driver and set an ETA. Signed provider webhooks can now advance assigned deliveries and complete orders; see the Phase 19 setup guide for the endpoint and payload contract. No live Swiggy/Zomato connector is included without partner credentials.</p>
      <form className="card flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); act({ kind: "zone", name: f.get("n"), fee: Math.round(Number(f.get("f")) * 100) }, e.currentTarget); }}>
        <b className="w-full">Delivery zones</b><input name="n" required placeholder="Zone name" className={input} /><input name="f" type="number" step="0.01" min="0" required placeholder="Fee" className={`${input} w-28`} /><button className="btn-primary">Add zone</button>
        <p className="w-full text-sm text-ink-500">{d.zones.map((z: any) => `${z.name} (${fmt(z.fee)})`).join(" · ") || "No zones yet."}</p></form>
      <section className="space-y-3">{!d.orders.length && <div className="card text-sm text-ink-500">No active deliveries.</div>}
        {d.orders.map((o: any) => (<div key={o.id} className="card"><div className="flex flex-wrap justify-between gap-2"><b>#{o.number} · {o.note}</b><span className="badge bg-amber-100 text-amber-600">{o.deliveryStatus.toLowerCase().replaceAll("_", " ")}</span></div>
          <p className="text-sm text-ink-700">{o.deliveryAddress}</p><p className="text-xs text-ink-500">{o.estimatedDeliveryAt ? `ETA: ${new Date(o.estimatedDeliveryAt).toLocaleString()} · ` : "ETA not set · "}Kitchen: {o.status.toLowerCase()} · total {fmt(o.total)} incl. delivery {fmt(o.deliveryFee)} · {o.deliveryStatus === "FAILED" ? "failed, contact customer" : ""}</p>
          {o.deliveryAttempts?.length > 0 && <details className="mt-3 rounded-lg border border-cream-200 p-3"><summary className="cursor-pointer text-sm font-semibold">Delivery history ({o.deliveryAttempts.length})</summary><ol className="mt-2 space-y-2">{o.deliveryAttempts.map((a: any) => <li key={a.id} className="border-l-2 border-mint-300 pl-3 text-xs"><b>{a.status.toLowerCase().replaceAll("_", " ")}</b> · {a.source.toLowerCase()} · {new Date(a.createdAt).toLocaleString()}{a.driverId ? ` · ${d.drivers.find((x: any) => x.id === a.driverId)?.name ?? "Driver"}` : ""}{a.note ? <p className="text-ink-500">{a.note}</p> : null}</li>)}</ol></details>}
          <div className="mt-2 flex flex-wrap gap-2">
            {["UNASSIGNED", "ASSIGNED", "FAILED"].includes(o.deliveryStatus) && d.drivers.length > 0 && <select defaultValue={o.driverId ?? ""} onChange={(e) => e.target.value && act({ kind: "assign", orderId: o.id, driverId: e.target.value })} className={input}><option value="">Assign driver…</option>{d.drivers.map((x: any) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}
            {! ["DELIVERED", "FAILED"].includes(o.deliveryStatus) && <form className="flex gap-1" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const value = String(f.get("eta")); if (value) act({ kind: "eta", orderId: o.id, estimatedDeliveryAt: new Date(value).toISOString() }); }}><input aria-label="Estimated delivery" name="eta" type="datetime-local" className={input}/><button className="btn-ghost !py-1.5">Set ETA</button></form>}
            {next[o.deliveryStatus] && <button className="btn-primary !py-1.5" onClick={() => act({ kind: "advance", orderId: o.id, status: next[o.deliveryStatus][0] })}>{next[o.deliveryStatus][1]}</button>}
            {o.deliveryStatus === "OUT_FOR_DELIVERY" && <button className="btn-ghost !py-1.5" onClick={() => { const note = window.prompt("Reason for failed delivery (optional):") ?? ""; act({ kind: "advance", orderId: o.id, status: "FAILED", note }); }}>Failed</button>}</div></div>))}</section>
    </main>);
}
