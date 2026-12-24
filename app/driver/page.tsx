"use client";
import { useCallback, useEffect, useState } from "react";
import { Bike, MapPin, PackageCheck, RefreshCw, Clock3 } from "lucide-react";
import { send } from "@/lib/client";
type DriverOrder = { id: string; number: number; status: string; deliveryStatus: string; deliveryAddress: string | null; note: string | null; createdAt: string; estimatedDeliveryAt: string | null; deliveryAttempts: { id: string; status: string; note: string | null; createdAt: string }[] };
const next: Record<string, { status: string; label: string }> = { ASSIGNED: { status: "OUT_FOR_DELIVERY", label: "Picked up · Start delivery" }, OUT_FOR_DELIVERY: { status: "DELIVERED", label: "Mark delivered" } };
export default function DriverWorkspace() {
  const [orders, setOrders] = useState<DriverOrder[]>([]); const [error, setError] = useState(""); const [busy, setBusy] = useState<string | null>(null); const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const load = useCallback(async () => { const result = await send("/api/delivery", "GET"); if (!result.ok) { setError(result.data.error ?? "Could not load assigned deliveries."); return; } setOrders(result.data.orders ?? []); setUpdatedAt(new Date()); setError(""); }, []);
  useEffect(() => { void load(); const timer = window.setInterval(() => void load(), 10000); return () => window.clearInterval(timer); }, [load]);
  async function advance(orderId: string, status: string, note?: string) { setBusy(orderId); const result = await send("/api/delivery", "POST", { kind: "advance", orderId, status, ...(note ? { note } : {}) }); if (!result.ok) setError(result.data.error ?? "Could not update delivery."); else setError(""); await load(); setBusy(null); }
  async function fail(orderId: string) { const note = window.prompt("Please enter the reason delivery could not be completed:"); if (note === null) return; await advance(orderId, "FAILED", note); }
  return <main className="mx-auto max-w-5xl space-y-5 p-4 md:p-8">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="flex items-center gap-2"><Bike size={28} className="text-terracotta-600"/><h1 className="font-display text-3xl font-bold">My Deliveries</h1></div><p className="mt-1 text-sm text-ink-500">Only orders assigned to your driver account are shown.</p></div><button className="btn-ghost" onClick={() => void load()}><RefreshCw size={16}/> Refresh</button></div>
    {updatedAt && <p className="text-xs text-ink-500">Last updated: {updatedAt.toLocaleTimeString()}</p>}
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="grid gap-4 md:grid-cols-2">{orders.map((order) => <article key={order.id} className="card space-y-3">
      <div className="flex items-start justify-between gap-2"><div><p className="text-xs text-ink-500">DELIVERY ORDER</p><h2 className="text-xl font-bold">#{order.number}</h2></div><span className="badge bg-amber-100 text-amber-700">{order.deliveryStatus.replaceAll("_", " ").toLowerCase()}</span></div>
      <div className="flex items-start gap-2 rounded-xl bg-cream-50 p-3"><MapPin size={18} className="mt-0.5 shrink-0 text-terracotta-600"/><p className="text-sm">{order.deliveryAddress || "No delivery address provided"}</p></div>
      {order.note && <p className="text-sm text-ink-600">Order note: {order.note}</p>}
      {order.estimatedDeliveryAt && <p className="flex items-center gap-2 text-xs text-ink-500"><Clock3 size={14}/> ETA: {new Date(order.estimatedDeliveryAt).toLocaleString()}</p>}
      {order.deliveryAttempts?.length > 0 && <details className="text-xs text-ink-500"><summary className="cursor-pointer font-semibold">Delivery updates ({order.deliveryAttempts.length})</summary><ul className="mt-2 space-y-1">{order.deliveryAttempts.map((attempt) => <li key={attempt.id}>{attempt.status.replaceAll("_", " ")} · {new Date(attempt.createdAt).toLocaleString()}{attempt.note ? ` · ${attempt.note}` : ""}</li>)}</ul></details>}
      {next[order.deliveryStatus] && <button disabled={busy === order.id} className="btn-primary w-full justify-center disabled:opacity-50" onClick={() => void advance(order.id, next[order.deliveryStatus].status)}>{busy === order.id ? "Updating…" : next[order.deliveryStatus].label}</button>}
      {order.deliveryStatus === "OUT_FOR_DELIVERY" && <button disabled={busy === order.id} className="btn-ghost w-full justify-center" onClick={() => void fail(order.id)}>Report delivery failed</button>}
      {order.deliveryStatus === "FAILED" && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">Delivery marked failed. Contact your manager for the next instruction.</p>}
    </article>)}</div>
    {!orders.length && !error && <div className="card py-12 text-center"><PackageCheck size={36} className="mx-auto mb-3 text-mint-600"/><h2 className="font-semibold">No assigned deliveries</h2><p className="mt-1 text-sm text-ink-500">New assignments will appear here automatically.</p></div>}
  </main>;
}
