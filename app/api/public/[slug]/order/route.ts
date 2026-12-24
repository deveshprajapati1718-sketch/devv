import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "crypto";
import { withTenant } from "@/lib/db";
import { publicRestaurant } from "@/lib/public";
import { createOrderTx } from "@/lib/orders";
import { handle, bad } from "@/lib/api";

const schema = z.object({
  type: z.enum(["DINE_IN", "TAKEAWAY"]),
  tableLabel: z.string().trim().max(20).optional(),
  name: z.string().trim().min(1).max(60),
  phone: z.string().trim().regex(/^[0-9+ -]{6,20}$/),
  paymentMethod: z.enum(["PAY_AT_COUNTER", "ONLINE"]).default("PAY_AT_COUNTER"),
  items: z.array(z.object({ menuItemId: z.string(), qty: z.number().int().min(1).max(20), modifierOptionIds: z.array(z.string()).max(30).optional() })).max(30).default([]),
  combos: z.array(z.object({ comboId: z.string(), qty: z.number().int().min(1).max(10) })).max(20).default([]),
}).refine((v) => v.items.length > 0 || v.combos.length > 0, { message: "Add at least one item or combo" });

async function createStripeCheckout(input: {
  orderId: string; restaurantId: string; slug: string; token: string;
  amount: number; currency: string; orderNumber: number;
}) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) throw bad("Online payment is not configured. Please choose pay at counter.");
  const appUrl = process.env.APP_URL;
  if (!appUrl) throw bad("Online payment return URL is not configured.");
  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("success_url", `${appUrl.replace(/\/$/, "")}/r/${input.slug}/track?token=${input.token}&payment=success`);
  params.set("cancel_url", `${appUrl.replace(/\/$/, "")}/r/${input.slug}/track?token=${input.token}&payment=cancelled`);
  params.set("client_reference_id", input.orderId);
  params.set("metadata[restaurantId]", input.restaurantId);
  params.set("metadata[orderId]", input.orderId);
  params.set("metadata[orderNumber]", String(input.orderNumber));
  params.set("payment_intent_data[metadata][restaurantId]", input.restaurantId);
  params.set("payment_intent_data[metadata][orderId]", input.orderId);
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", input.currency.toLowerCase());
  params.set("line_items[0][price_data][unit_amount]", String(input.amount));
  params.set("line_items[0][price_data][product_data][name]", `Restaurant order #${input.orderNumber}`);
  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: params,
    cache: "no-store",
  });
  const data = await response.json().catch(() => null) as { id?: string; url?: string; error?: { message?: string } } | null;
  if (!response.ok || !data?.id || !data.url) throw bad(data?.error?.message ?? "Could not start online payment.");
  return { id: data.id, url: data.url };
}

export const POST = (req: Request, { params }: { params: { slug: string } }) => handle(async () => {
  const r = await publicRestaurant(req, params.slug, 6);
  if (r instanceof Response) return r;
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Please check your name, phone number and items." }, { status: 400 });
  const d = p.data;
  const token = randomBytes(16).toString("hex");
  const o = await withTenant(r.id, async (tx) => {
    let tableNote = ""; let diningTableId: string | undefined;
    if (d.type === "DINE_IN") {
      const t = d.tableLabel ? await tx.diningTable.findFirst({ where: { label: d.tableLabel, status: { not: "RESERVED" } } }) : null;
      if (!t) throw bad("Please scan the QR code on an available table");
      tableNote = ` · Table ${t.label}`; diningTableId = t.id;
    }
    const c = (await tx.customer.findFirst({ where: { phone: d.phone } })) ??
      (await tx.customer.create({ data: { restaurantId: r.id, name: d.name, phone: d.phone } }));
    return createOrderTx(tx, r.id, null, {
      type: d.type, customerId: c.id, diningTableId, note: `${d.name}${tableNote}`,
      publicToken: token, items: d.items, combos: d.combos,
    });
  });

  if (d.paymentMethod === "PAY_AT_COUNTER") {
    return NextResponse.json({ token, number: o.number, total: o.total, payment: "PAY_AT_COUNTER" }, { status: 201 });
  }

  // Create a pending payment before contacting Stripe. A webhook can only settle this payment.
  const pending = await withTenant(r.id, (tx) => tx.payment.create({
    data: { restaurantId: r.id, orderId: o.id, method: "STRIPE", amount: o.total, status: "PENDING", providerRef: `checkout_pending_${o.id}` },
  }));
  try {
    const checkout = await createStripeCheckout({
      orderId: o.id, restaurantId: r.id, slug: params.slug, token,
      amount: o.total, currency: r.currency, orderNumber: o.number,
    });
    await withTenant(r.id, (tx) => tx.payment.update({ where: { id: pending.id }, data: { providerRef: checkout.id } }));
    return NextResponse.json({ token, number: o.number, total: o.total, payment: "ONLINE", checkoutUrl: checkout.url }, { status: 201 });
  } catch (error) {
    await withTenant(r.id, (tx) => tx.payment.update({ where: { id: pending.id }, data: { status: "FAILED" } }));
    throw error;
  }
});
