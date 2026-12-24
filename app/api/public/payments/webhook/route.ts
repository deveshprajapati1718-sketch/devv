import { NextResponse } from "next/server";
import { prisma, withTenant } from "@/lib/db";
import { verifyStripeSignature } from "@/lib/stripe";

/** Stripe webhook for guest checkout. Configure this endpoint in Stripe as:
 * /api/public/payments/webhook
 * Subscribe to checkout.session.completed, checkout.session.async_payment_succeeded,
 * checkout.session.async_payment_failed and checkout.session.expired.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const raw = await req.text();
  if (!verifyStripeSignature(raw, req.headers.get("stripe-signature") ?? "", secret)) {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  let event: { type?: string; data?: { object?: Record<string, unknown> } };
  try { event = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid event" }, { status: 400 }); }
  const session = event.data?.object;
  if (!session || session.mode !== "payment") return NextResponse.json({ received: true });

  const restaurantId = typeof (session.metadata as Record<string, unknown> | undefined)?.restaurantId === "string"
    ? String((session.metadata as Record<string, unknown>).restaurantId) : "";
  const orderId = typeof (session.metadata as Record<string, unknown> | undefined)?.orderId === "string"
    ? String((session.metadata as Record<string, unknown>).orderId) : "";
  const sessionId = typeof session.id === "string" ? session.id : "";
  if (!restaurantId || !orderId || !sessionId) return NextResponse.json({ received: true });

  const success = event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded";
  const failure = event.type === "checkout.session.async_payment_failed" || event.type === "checkout.session.expired";
  if (!success && !failure) return NextResponse.json({ received: true });
  if (success && session.payment_status !== "paid") return NextResponse.json({ received: true });

  const amount = Number(session.amount_total);
  const currency = typeof session.currency === "string" ? session.currency.toUpperCase() : "";
  const updated = await withTenant(restaurantId, async (tx) => {
    const payment = await tx.payment.findFirst({ where: { orderId, providerRef: sessionId, method: "STRIPE" } });
    if (!payment || payment.status !== "PENDING") return false;
    const order = await tx.order.findFirst({ where: { id: orderId } });
    const restaurant = await tx.restaurant.findFirst({ where: { id: restaurantId } });
    if (!order || !restaurant) return false;
    if (success && (amount !== order.total || currency !== restaurant.currency.toUpperCase())) {
      await tx.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
      await tx.auditLog.create({ data: { restaurantId, action: "guest.payment.amount_mismatch", entity: orderId, meta: { expected: order.total, received: amount, currency } } });
      return false;
    }
    await tx.payment.update({ where: { id: payment.id }, data: { status: success ? "PAID" : "FAILED" } });
    await tx.auditLog.create({ data: { restaurantId, action: success ? "guest.payment.paid" : "guest.payment.failed", entity: orderId, meta: { providerRef: sessionId } } });
    return true;
  });
  return NextResponse.json({ received: true, updated });
}
