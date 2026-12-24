"use client";
import { useCallback, useEffect, useState } from "react";
import { send, input } from "@/lib/client";
import { fmt } from "@/lib/api";
/* eslint-disable @typescript-eslint/no-explicit-any */
export default function SettingsPage() {
  const [r, setR] = useState<any>(null); const [coupons, setCoupons] = useState<any[]>([]); const [err, setErr] = useState(""); const [ok, setOk] = useState("");
  const load = useCallback(async () => { const a = await send("/api/settings", "GET"); if (a.ok) setR(a.data); else setErr(a.data.error); const c = await send("/api/coupons", "GET"); if (c.ok) setCoupons(c.data.coupons); }, []);
  useEffect(() => { load(); }, [load]);
  if (!r) return <main className="p-8">{err || "Loading…"}</main>;
  return (
    <main className="space-y-6 p-5 md:p-8"><h1 className="font-display text-3xl font-bold">Settings & coupons</h1>{err && <p role="alert" className="text-sm text-terracotta-600">{err}</p>}{ok && <p className="text-sm text-mint-600">{ok}</p>}
      <form className="card grid gap-3 sm:grid-cols-3" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const x = await send("/api/settings", "POST", { taxRateBp: Math.round(Number(f.get("t")) * 100), serviceChargeBp: Math.round(Number(f.get("s")) * 100), pointsPer: Math.round(Number(f.get("p")) * 100), timezone: String(f.get("tz") || "Asia/Kolkata") }); setErr(x.ok ? "" : x.data.error === "Not allowed" ? "Only the owner can change settings." : x.data.error); setOk(x.ok ? "Saved" : ""); load(); }}>
        <label className="text-sm">Tax rate (%)<input name="t" type="number" step="0.01" min="0" max="100" defaultValue={r.taxRateBp / 100} className={`${input} mt-1 w-full`} /></label>
        <label className="text-sm">Service charge, dine-in (%)<input name="s" type="number" step="0.01" min="0" max="50" defaultValue={r.serviceChargeBp / 100} className={`${input} mt-1 w-full`} /></label>
        <label className="text-sm">Spend per loyalty point<input name="p" type="number" step="0.01" min="0.01" defaultValue={r.pointsPer / 100} className={`${input} mt-1 w-full`} /></label>
        <label className="text-sm">Restaurant timezone (IANA)<input name="tz" type="text" defaultValue={r.timezone || "Asia/Kolkata"} placeholder="Asia/Kolkata" className={`${input} mt-1 w-full`} /></label>
        <p className="text-xs text-ink-500 sm:col-span-3">Menu availability schedules use this timezone. Tax and service charge are applied after any discount. You are responsible for entering the rate that applies to your business.</p><button className="btn-primary sm:col-span-3">Save settings</button></form>
      <form className="card flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const pct = f.get("k") === "PERCENT"; const x = await send("/api/coupons", "POST", { kind: "create", code: f.get("c"), type: f.get("k"), value: pct ? Number(f.get("v")) : Math.round(Number(f.get("v")) * 100), minSubtotal: Math.round(Number(f.get("m") || 0) * 100) }); setErr(x.ok ? "" : x.data.error); if (x.ok) e.currentTarget.reset(); load(); }}>
        <b className="w-full">New coupon</b><input name="c" required placeholder="CODE" className={input} /><select name="k" className={input}><option value="PERCENT">Percent off</option><option value="FIXED">Fixed amount off</option></select><input name="v" type="number" step="0.01" min="0.01" required placeholder="Value" className={`${input} w-28`} /><input name="m" type="number" step="0.01" min="0" placeholder="Min order" className={`${input} w-28`} /><button className="btn-primary">Add</button></form>
      <section className="card">{!coupons.length && <p className="text-sm text-ink-500">No coupons yet.</p>}{coupons.map((c) => <div key={c.id} className="flex items-center justify-between border-t border-cream-200 py-2 text-sm first:border-0"><span><b>{c.code}</b> · {c.kind === "PERCENT" ? `${c.value}% off` : `${fmt(c.value, r.currency)} off`}{c.minSubtotal > 0 && ` · min ${fmt(c.minSubtotal, r.currency)}`}</span>
        <button className="btn-ghost !py-1" onClick={async () => { await send("/api/coupons", "POST", { kind: "toggle", id: c.id, active: !c.active }); load(); }}>{c.active ? "Active" : "Disabled"}</button></div>)}</section>
    </main>);
}
