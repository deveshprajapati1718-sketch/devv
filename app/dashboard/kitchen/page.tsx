"use client";
import { useCallback, useEffect, useRef, useState } from "react";
type O = { note: string | null; id: string; number: number; type: string; status: string; createdAt: string; items: { id: string; name: string; qty: number }[] };
const DELAY_MIN = 15; // TODO: make per-restaurant configurable
const cols = [["NEW", "New", "bg-violet-100 text-violet-600", "PREPARING", "Start"], ["PREPARING", "Preparing", "bg-amber-100 text-amber-600", "READY", "Mark ready"], ["READY", "Ready", "bg-mint-100 text-mint-600", "COMPLETED", "Handed over"]] as const;
export default function Kitchen() {
  const [orders, setOrders] = useState<O[]>([]); const [now, setNow] = useState(Date.now()); const [sound, setSound] = useState(false); const [err, setErr] = useState("");
  const seen = useRef<Set<string> | null>(null); const ctx = useRef<AudioContext | null>(null);
  const beep = useCallback(() => { const c = ctx.current; if (!c) return; const o = c.createOscillator(); o.connect(c.destination); o.frequency.value = 880; o.start(); o.stop(c.currentTime + 0.25); }, []);
  const load = useCallback(async () => {
    const r = await fetch("/api/orders"); if (!r.ok) return setErr("Cannot load orders (check your role)"); setErr("");
    const d: { orders: O[] } = await r.json(); const ids = new Set(d.orders.map((o) => o.id));
    if (seen.current && d.orders.some((o) => !seen.current!.has(o.id))) beep();
    seen.current = ids; setOrders(d.orders);
  }, [beep]);
  useEffect(() => { load(); const a = setInterval(load, 3000), b = setInterval(() => setNow(Date.now()), 1000); return () => { clearInterval(a); clearInterval(b); }; }, [load]);
  async function move(id: string, status: string) { await fetch(`/api/orders/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }); load(); }
  return (
    <main className="p-5 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-3xl font-bold">Kitchen display</h1>
        <button className="btn-ghost" onClick={() => { ctx.current ??= new AudioContext(); setSound(true); }}>{sound ? "Sound on" : "Enable sound"}</button></div>
      <p className="text-sm text-ink-500">Refreshes every 3 seconds.</p>{err && <p role="alert" className="text-terracotta-600">{err}</p>}
      <div className="mt-5 grid gap-5 lg:grid-cols-3">{cols.map(([st, label, c, next, btn]) => (
        <section key={st} className="space-y-3"><h2 className="flex items-center gap-2 font-semibold"><span className={`badge ${c}`}>{label}</span>{orders.filter((o) => o.status === st).length}</h2>
          {orders.filter((o) => o.status === st).map((o) => { const min = Math.floor((now - new Date(o.createdAt).getTime()) / 60000); const late = min >= DELAY_MIN && st !== "READY";
            return (<div key={o.id} className={`card ${late ? "border-terracotta-500 ring-2 ring-terracotta-400/40" : ""}`}>
              <div className="flex justify-between"><b>#{o.number} · {o.type.replace("_", "-").toLowerCase()}</b><span className={late ? "font-semibold text-terracotta-600" : "text-ink-500"}>{min} min{late ? " · delayed" : ""}</span></div>
              {o.note && <p className="text-sm text-ink-500">{o.note}</p>}<ul className="my-2 text-sm">{o.items.map((i) => <li key={i.id}>{i.qty} × {i.name}</li>)}</ul>
              <div className="flex gap-2">{(st !== "READY" || o.type !== "DELIVERY") ? <button className="btn-primary !py-1.5" onClick={() => move(o.id, next)}>{btn}</button> : <span className="text-sm text-ink-500">Waiting for driver</span>}{st !== "READY" && <button className="btn-ghost !py-1.5" onClick={() => move(o.id, "CANCELLED")}>Cancel</button>}</div></div>); })}</section>))}</div>
    </main>
  );
}
