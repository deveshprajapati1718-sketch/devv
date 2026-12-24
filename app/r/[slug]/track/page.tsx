"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { send } from "@/lib/client";
import { fmt } from "@/lib/api";
/* eslint-disable @typescript-eslint/no-explicit-any */
const steps = [["NEW", "Received"], ["PREPARING", "Preparing"], ["READY", "Ready for pickup"], ["COMPLETED", "Served"]];
export default function Track() {
  const { slug } = useParams<{ slug: string }>(); const [o, setO] = useState<any>(null); const [err, setErr] = useState("");
  useEffect(() => { const token = new URLSearchParams(window.location.search).get("token") ?? ""; const load = () => send(`/api/public/${slug}/track?token=${token}`, "GET").then((r) => (r.ok ? setO(r.data) : setErr(r.data.error))); load(); const t = setInterval(load, 4000); return () => clearInterval(t); }, [slug]);
  if (err) return <main className="p-8 text-center">{err}</main>; if (!o) return <main className="p-8 text-ink-500">Loading…</main>;
  const cancelled = o.status === "CANCELLED"; const at = steps.findIndex(([s]) => s === o.status);
  return (
    <main className="mx-auto max-w-md space-y-4 p-5"><h1 className="font-display text-2xl font-bold">{o.restaurant}</h1>
      <div className="card"><p className="text-sm text-ink-500">Order</p><p className="text-3xl font-bold">#{o.number}</p>
        {cancelled ? <p className="mt-3 text-terracotta-600">This order was cancelled. Please speak to the staff.</p> : <ol className="mt-4 space-y-2">{steps.map(([s, l], i) => <li key={s} className={`flex items-center gap-2 text-sm ${i <= at ? "font-semibold text-mint-600" : "text-ink-500"}`}><span className={`h-3 w-3 rounded-full ${i <= at ? "bg-mint-500" : "bg-cream-200"}`} />{l}</li>)}</ol>}</div>
      <div className="card text-sm">{o.items.map((i: any, k: number) => <p key={k}>{i.qty} × {i.name}</p>)}<p className="mt-2 border-t border-cream-200 pt-2 font-semibold">Total {fmt(o.total, o.currency)} · pay at the counter</p></div>
      <p className="text-center text-xs text-ink-500">Keep this page open. It updates automatically.</p></main>);
}
