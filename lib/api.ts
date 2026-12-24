import { NextResponse } from "next/server";
/** Wraps a handler: converts requirePerm() Responses and known errors into clean JSON. */
export async function handle(fn: () => Promise<Response>) {
  try { return await fn(); } catch (e) {
    if (e instanceof Response) return NextResponse.json({ error: e.status === 401 ? "Please log in" : e.status === 402 ? "Subscription required. Open Billing to subscribe." : e.status === 403 && e.statusText === "Suspended" ? "This account is suspended. Contact support." : "Not allowed" }, { status: e.status });
    if (e instanceof Error && e.message.startsWith("BAD:")) return NextResponse.json({ error: e.message.slice(4) }, { status: 400 });
    console.error(e); return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
export const bad = (m: string) => new Error("BAD:" + m);
export const fmt = (minor: number, cur = "INR") => new Intl.NumberFormat("en-IN", { style: "currency", currency: cur }).format(minor / 100);
