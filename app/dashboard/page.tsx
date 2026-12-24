"use client";
import { useEffect, useState } from "react";
import { TrendingUp, ShoppingBag, Flame, AlertTriangle, CalendarClock, Wallet } from "lucide-react";
import RevenueChart from "@/components/RevenueChart";
import { send } from "@/lib/client";
import { fmt } from "@/lib/api";
type A = { currency: string; revenueToday: number; ordersToday: number; avgOrder: number; active: number; low: number; pending: number; series: { day: string; revenue: number }[]; top: { name: string; qty: number }[]; hours: number[]; hasData: boolean };
export default function Dashboard() {
  const [a, setA] = useState<A | null>(null); const [err, setErr] = useState("");
  useEffect(() => { send("/api/analytics", "GET").then((r) => (r.ok ? setA(r.data) : setErr(r.data.error === "Not allowed" ? "Your role does not have access to reports." : r.data.error))); }, []);
  if (err) return <main className="p-8 text-ink-700">{err}</main>;
  if (!a) return <main className="p-8 text-ink-500">Loading…</main>;
  const k = [
    { l: "Today's revenue", v: fmt(a.revenueToday, a.currency), i: TrendingUp, c: "bg-mint-100 text-mint-600" }, { l: "Completed orders today", v: String(a.ordersToday), i: ShoppingBag, c: "bg-terracotta-400/15 text-terracotta-600" },
    { l: "Average order value", v: fmt(a.avgOrder, a.currency), i: Wallet, c: "bg-mint-100 text-mint-600" }, { l: "Active orders", v: String(a.active), i: Flame, c: "bg-amber-100 text-amber-600" },
    { l: "Low-stock ingredients", v: String(a.low), i: AlertTriangle, c: "bg-violet-100 text-violet-600" }, { l: "Upcoming reservations", v: String(a.pending), i: CalendarClock, c: "bg-violet-100 text-violet-600" }];
  const peak = a.hours.indexOf(Math.max(...a.hours)); const max = Math.max(...a.hours, 1);
  return (
    <main className="p-5 md:p-8"><h1 className="font-display text-3xl font-bold">Command Center</h1><p className="text-sm text-ink-500">Live figures from your completed orders (last 7 days for charts).</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{k.map(({ l, v, i: I, c }) => (<div key={l} className="card flex items-center gap-4"><span className={`grid h-12 w-12 place-items-center rounded-xl ${c}`}><I size={22} /></span><div><p className="text-sm text-ink-500">{l}</p><p className="text-2xl font-bold">{v}</p></div></div>))}</div>
      {!a.hasData && <div className="card mt-6 text-sm text-ink-500">No completed orders yet. Place an order in POS and mark it completed in the Kitchen to see your numbers here.</div>}
      <div className="mt-6 grid gap-5 xl:grid-cols-3">
        <div className="card xl:col-span-2"><h2 className="mb-3 font-semibold">Revenue, last 7 days</h2><RevenueChart data={a.series} /></div>
        <div className="card"><h2 className="mb-3 font-semibold">Top-selling dishes</h2>{!a.top.length && <p className="text-sm text-ink-500">No sales yet.</p>}
          <ol className="space-y-2 text-sm">{a.top.map((t, i) => <li key={t.name} className="flex justify-between"><span>{i + 1}. {t.name}</span><b>{t.qty}</b></li>)}</ol></div>
      </div>
      {a.hasData && <div className="card mt-5"><h2 className="mb-3 font-semibold">Orders by hour (busiest around {peak}:00)</h2>
        <div className="flex h-24 items-end gap-1">{a.hours.map((n, h) => <div key={h} title={`${h}:00 · ${n}`} className="flex-1 rounded-t bg-amber-500/70" style={{ height: `${(n / max) * 100}%`, minHeight: 2 }} />)}</div></div>}
    </main>);
}
