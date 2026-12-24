export async function send(url: string, method: string, body?: object) {
  const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({})); return { ok: r.ok, data };
}
export const input = "rounded-xl border border-cream-200 bg-cream-50 px-3 py-2 text-sm";
