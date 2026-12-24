"use client";
import { useEffect, useState } from "react";
import { send, input } from "@/lib/client";

type Log = {
  id: string;
  action: string;
  entity: string | null;
  meta: unknown;
  createdAt: string;
  actor: { name: string; email: string } | null;
};

export default function Audit() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [action, setAction] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const r = await send(`/api/audit?limit=200&action=${encodeURIComponent(action)}`, "GET");
    if (r.ok) {
      setLogs(r.data.logs);
      setError("");
    } else setError(r.data.error ?? "Could not load audit history");
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <main className="space-y-5 p-5 md:p-8">
      <div>
        <h1 className="font-display text-3xl font-bold">Audit history</h1>
        <p className="mt-1 text-sm text-ink-500">
          Recent recorded actions for this restaurant. Audit entries are read-only here.
        </p>
      </div>
      <form
        className="card flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
      >
        <input
          value={action}
          onChange={(e) => setAction(e.target.value)}
          placeholder="Filter by action name"
          className={input}
        />
        <button className="btn-primary">Search</button>
      </form>
      {error && (
        <p role="alert" className="text-sm text-terracotta-600">
          {error}
        </p>
      )}
      <section className="card">
        {logs.length === 0 && !error && (
          <p className="text-sm text-ink-500">No matching audit entries.</p>
        )}
        {logs.map((l) => (
          <article key={l.id} className="border-t border-cream-200 py-3 first:border-0">
            <div className="flex flex-wrap justify-between gap-2">
              <b className="text-sm">{l.action}</b>
              <time className="text-xs text-ink-500">
                {new Date(l.createdAt).toLocaleString()}
              </time>
            </div>
            <p className="mt-1 text-xs text-ink-500">
              {l.actor?.name ?? "System / unknown actor"}
              {l.actor?.email ? ` · ${l.actor.email}` : ""}
              {l.entity ? ` · ${l.entity}` : ""}
            </p>
            {l.meta != null && (
              <pre className="mt-2 overflow-x-auto rounded-lg bg-cream-50 p-2 text-xs">
                {JSON.stringify(l.meta, null, 2)}
              </pre>
            )}
          </article>
        ))}
      </section>
    </main>
  );
}
