"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChefHat, RefreshCw, Volume2, Clock3 } from "lucide-react";
type KitchenOrder = { id: string; number: number; type: string; status: string; createdAt: string; note: string | null; items: { id: string; name: string; qty: number }[] };
const columns = [
  { status: "NEW", label: "New orders", next: "PREPARING", action: "Start preparing", tone: "bg-violet-100 text-violet-700" },
  { status: "PREPARING", label: "Preparing", next: "READY", action: "Mark ready", tone: "bg-amber-100 text-amber-700" },
  { status: "READY", label: "Ready for pickup", next: null, action: "", tone: "bg-mint-100 text-mint-700" },
] as const;
export default function KitchenWorkspace() {
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [error, setError] = useState(""); const [busy, setBusy] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now()); const [sound, setSound] = useState(false);
  const seen = useRef<Set<string> | null>(null); const audio = useRef<AudioContext | null>(null);
  const notify = useCallback(() => { if (!sound) return; try { audio.current ??= new AudioContext(); const oscillator = audio.current.createOscillator(); oscillator.connect(audio.current.destination); oscillator.frequency.value = 880; oscillator.start(); oscillator.stop(audio.current.currentTime + 0.18); } catch { /* optional audio */ } }, [sound]);
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/kitchen", { cache: "no-store" });
      if (!response.ok) throw new Error(response.status === 403 ? "Your account does not have kitchen access." : "Could not load kitchen orders.");
      const data = await response.json(); const list: KitchenOrder[] = data.orders ?? [];
      if (seen.current && list.some((order) => !seen.current!.has(order.id))) notify();
      seen.current = new Set(list.map((order) => order.id)); setOrders(list); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load orders."); }
  }, [notify]);
  useEffect(() => { void load(); const refresh = window.setInterval(() => void load(), 4000); const clock = window.setInterval(() => setNow(Date.now()), 1000); return () => { window.clearInterval(refresh); window.clearInterval(clock); }; }, [load]);
  async function update(orderId: string, status: string) {
    setBusy(orderId);
    try {
      const response = await fetch(`/api/orders/${orderId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.error ?? "Could not update order."); }
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update order."); }
    finally { setBusy(null); }
  }
  return <main className="mx-auto max-w-[1800px] space-y-5 p-4 md:p-7">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="flex items-center gap-2"><ChefHat className="text-terracotta-600" size={28}/><h1 className="font-display text-3xl font-bold">Kitchen Display</h1></div><p className="mt-1 text-sm text-ink-500">Live order queue · refreshes automatically every 4 seconds</p></div>
      <div className="flex gap-2"><button className="btn-ghost" onClick={() => { setSound(true); try { audio.current ??= new AudioContext(); void audio.current.resume(); } catch {} }}><Volume2 size={16}/> {sound ? "Sound enabled" : "Enable sound"}</button><button className="btn-ghost" onClick={() => void load()}><RefreshCw size={16}/> Refresh</button></div></div>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="grid items-start gap-4 xl:grid-cols-3">{columns.map((column) => { const matching = orders.filter((order) => order.status === column.status); return <section key={column.status} className="min-h-64 rounded-2xl border border-cream-200 bg-white p-3 shadow-sm">
      <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">{column.label}</h2><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${column.tone}`}>{matching.length}</span></div><div className="space-y-3">
      {matching.map((order) => { const minutes = Math.max(0, Math.floor((now - new Date(order.createdAt).getTime()) / 60000)); const delayed = minutes >= 15 && order.status !== "READY"; return <article key={order.id} className={`rounded-xl border p-3 ${delayed ? "border-red-300 bg-red-50/50" : "border-cream-200"}`}>
        <div className="flex items-start justify-between gap-2"><div><p className="font-bold">Order #{order.number}</p><p className="text-xs uppercase text-ink-500">{order.type.replace("_", " ")}</p></div><span className={`flex items-center gap-1 text-xs ${delayed ? "font-bold text-red-600" : "text-ink-500"}`}><Clock3 size={13}/>{minutes} min{delayed ? " · delayed" : ""}</span></div>
        {order.note && <p className="mt-2 rounded-lg bg-cream-50 p-2 text-sm">Note: {order.note}</p>}
        <ul className="my-3 space-y-1 text-sm">{order.items.map((item) => <li key={item.id} className="flex justify-between gap-2"><span>{item.name}</span><b>× {item.qty}</b></li>)}</ul>
        {column.next && <button disabled={busy === order.id} className="btn-primary w-full justify-center disabled:opacity-50" onClick={() => void update(order.id, column.next!)}>{busy === order.id ? "Updating…" : column.action}</button>}
        {order.status === "READY" && <p className="rounded-lg bg-mint-50 p-2 text-center text-xs font-medium text-mint-700">Ready · waiting for service / delivery handover</p>}
      </article>; })}
      {!matching.length && <p className="rounded-xl border border-dashed border-cream-300 p-6 text-center text-sm text-ink-500">No orders in this queue.</p>}
    </div></section>; })}</div>
  </main>;
}
