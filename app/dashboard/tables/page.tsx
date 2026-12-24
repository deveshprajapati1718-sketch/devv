"use client";
import { useCallback, useEffect, useState } from "react";
import { send, input } from "@/lib/client";
import QrImage from "@/components/QrImage";
type T = { id: string; label: string; seats: number; status: string }; type R = { id: string; guestName: string; partySize: number; startsAt: string; tableId: string | null };
const tone: Record<string, string> = { FREE: "bg-mint-100 text-mint-600", OCCUPIED: "bg-amber-100 text-amber-600", RESERVED: "bg-violet-100 text-violet-600" };
const next: Record<string, string> = { FREE: "OCCUPIED", OCCUPIED: "FREE", RESERVED: "OCCUPIED" };
export default function Tables() {
  const [tables, setTables] = useState<T[]>([]); const [res, setRes] = useState<R[]>([]); const [err, setErr] = useState(""); const [slug, setSlug] = useState("");
  const load = useCallback(async () => { const r = await send("/api/tables", "GET"); if (r.ok) { setTables(r.data.tables); setSlug(r.data.slug); setRes(r.data.reservations); } else setErr(r.data.error); }, []);
  useEffect(() => { load(); }, [load]);
  async function act(body: object, form?: HTMLFormElement) { const r = await send("/api/tables", "POST", body); setErr(r.ok ? "" : r.data.error); if (r.ok) form?.reset(); load(); }
  return (
    <main className="space-y-6 p-5 md:p-8"><h1 className="font-display text-3xl font-bold">Tables & reservations</h1>
      {err && <p role="alert" className="text-sm text-terracotta-600">{err}</p>}
      <form className="card flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); act({ kind: "table", label: f.get("label"), seats: Number(f.get("seats")) }, e.currentTarget); }}>
        <input name="label" required placeholder="Table label (e.g. T1)" className={input} /><input name="seats" type="number" min={1} required placeholder="Seats" className={`${input} w-24`} /><button className="btn-primary">Add table</button></form>
      {!tables.length && <div className="card text-sm text-ink-500">No tables yet.</div>}
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">{tables.map((t) => (
        <button key={t.id} onClick={() => act({ kind: "status", id: t.id, status: next[t.status] })} className="card text-left"><b>{t.label}</b><p className="text-sm text-ink-500">{t.seats} seats</p><span className={`badge mt-2 ${tone[t.status]}`}>{t.status.toLowerCase()}</span></button>))}</div>
      <form className="card flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); act({ kind: "reservation", guestName: f.get("g"), partySize: Number(f.get("p")), startsAt: new Date(String(f.get("t"))).toISOString(), tableId: f.get("tb") || undefined }, e.currentTarget); }}>
        <input name="g" required placeholder="Guest name" className={input} /><input name="p" type="number" min={1} required placeholder="Guests" className={`${input} w-24`} /><input name="t" type="datetime-local" required className={input} />
        <select name="tb" className={input}><option value="">Any table</option>{tables.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select><button className="btn-primary">Reserve</button></form>
      {!!tables.length && slug && <section className="card"><h2 className="mb-1 font-semibold">Table QR codes</h2><p className="mb-3 text-xs text-ink-500">Print and place on each table. Guests scan to order; they pay at the counter.</p>
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">{tables.map((t) => <div key={t.id} className="text-center text-xs"><QrImage value={`${typeof window === "undefined" ? "" : window.location.origin}/r/${slug}?table=${encodeURIComponent(t.label)}`} /><b>{t.label}</b></div>)}</div></section>}
      <section className="card"><h2 className="mb-2 font-semibold">Upcoming reservations</h2>{!res.length && <p className="text-sm text-ink-500">None.</p>}
        {res.map((r) => (<div key={r.id} className="flex items-center justify-between border-t border-cream-200 py-2 text-sm"><span>{r.guestName} · {r.partySize} guests · {new Date(r.startsAt).toLocaleString()}</span><button className="btn-ghost !py-1" onClick={() => act({ kind: "cancel", id: r.id })}>Cancel</button></div>))}</section>
    </main>);
}
