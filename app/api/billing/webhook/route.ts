import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyStripeSignature } from "@/lib/stripe";
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET; if (!secret) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const raw = await req.text();
  if (!verifyStripeSignature(raw, req.headers.get("stripe-signature") ?? "", secret)) return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  const ev = JSON.parse(raw); const o = ev.data.object;
  const bySub = (id: string) => prisma.subscription.findFirst({ where: { providerSubId: id } });
  if (ev.type === "checkout.session.completed" && o.metadata?.restaurantId && o.payment_status !== "unpaid") {
    const rid = o.metadata.restaurantId as string;
    await prisma.subscription.update({ where: { restaurantId: rid }, data: { planId: o.metadata.planId, interval: o.metadata.interval, status: "ACTIVE", provider: "stripe", providerSubId: o.subscription } });
    await prisma.restaurant.updateMany({ where: { id: rid, status: "TRIAL" }, data: { status: "ACTIVE" } });
  } else if (ev.type === "invoice.paid" || ev.type === "invoice.payment_failed") {
    const sub = o.subscription ? await bySub(o.subscription) : null;
    if (sub) {
      const paid = ev.type === "invoice.paid";
      await prisma.subscription.update({ where: { id: sub.id }, data: paid ? { status: "ACTIVE", currentPeriodEnd: new Date((o.lines?.data?.[0]?.period?.end ?? 0) * 1000) } : { status: "PAST_DUE" } }); // PAST_DUE keeps access during Stripe's retry window
      await prisma.platformPayment.create({ data: { restaurantId: sub.restaurantId, amount: paid ? o.amount_paid : o.amount_due, currency: String(o.currency).toUpperCase(), status: paid ? "PAID" : "FAILED", providerRef: o.id, invoiceUrl: o.hosted_invoice_url ?? null } }).catch(() => null); // unique providerRef => duplicate deliveries are ignored
    }
  } else if (ev.type === "customer.subscription.deleted") {
    const sub = await bySub(o.id); if (sub) await prisma.subscription.update({ where: { id: sub.id }, data: { status: "CANCELED" } });
  }
  return NextResponse.json({ received: true });
}
