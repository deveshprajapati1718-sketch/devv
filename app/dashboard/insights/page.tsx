"use client";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { send } from "@/lib/client";
type I = { kind: string; severity: string; text: string; basis: string; estimate: boolean };
export default function Insights() {
  const [list, setList] = useState<I[] | null>(null); const [err, setErr] = useState("");
  useEffect(() => { send("/api/insights", "GET").then((r) => (r.ok ? setList(r.data.insights) : setErr(r.data.error))); }, []);
  if (err) return <main className="p-8">{err}</main>; if (!list) return <main className="p-8 text-ink-500">Loading…</main>;
  return (
    <main className="space-y-4 p-5 md:p-8"><h1 className="flex items-center gap-2 font-display text-3xl font-bold"><Sparkles className="text-violet-500" />Insights</h1>
      <p className="text-sm text-ink-500">Calculated from your own recorded sales, recipes and stock using fixed rules. Items marked “estimate” are projections, not facts.</p>
      {list.map((i, k) => (<div key={k} className={`card border-l-4 ${i.severity === "warn" ? "border-l-amber-500" : "border-l-violet-500"}`}><p>{i.text} {i.estimate && <span className="badge bg-violet-100 text-violet-600">estimate</span>}</p><p className="mt-1 text-xs text-ink-500">Based on: {i.basis}</p></div>))}
    </main>);
}
