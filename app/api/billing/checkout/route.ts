import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { handle } from "@/lib/api";
// Creates a Stripe Checkout Session (subscription mode). Success is ONLY recorded by the verified webhook, never by this redirect.
export const POST = (req: Request) => handle(async () => {
  const s = await getSession(); if (!s?.rid) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  if (s.role !== "OWNER") return NextResponse.json({ error: "Only the owner can manage billing" }, { status: 403 });
  const key = process.env.STRIPE_SECRET_KEY; if (!key) return NextResponse.json({ error: "Payments are not configured on this server yet." }, { status: 503 });
  const p = z.object({ planId: z.string(), interval: z.enum(["MONTHLY", "YEARLY"]) }).safeParse(await req.json().catch(() => null)); if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const plan = await prisma.plan.findUnique({ where: { id: p.data.planId } }); if (!plan) return NextResponse.json({ error: "Plan not found" }, { status: 404 });
  const app = process.env.APP_URL ?? "http://localhost:3000"; // amount always comes from the DB, never the client
  const form = new URLSearchParams({ mode: "subscription", success_url: `${app}/dashboard/billing?paid=1`, cancel_url: `${app}/dashboard/billing`, client_reference_id: s.rid,
    "metadata[restaurantId]": s.rid, "metadata[planId]": plan.id, "metadata[interval]": p.data.interval, "subscription_data[metadata][restaurantId]": s.rid,
    "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": plan.currency.toLowerCase(), "line_items[0][price_data][unit_amount]": String(p.data.interval === "YEARLY" ? plan.priceYearly : plan.priceMonthly),
    "line_items[0][price_data][recurring][interval]": p.data.interval === "YEARLY" ? "year" : "month", "line_items[0][price_data][product_data][name]": `RestaurantOS ${plan.name}` });
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" }, body: form });
  const j = await r.json(); if (!r.ok) { console.error("stripe", j?.error?.message); return NextResponse.json({ error: "Could not start checkout" }, { status: 502 }); }
  return NextResponse.json({ url: j.url });
});
