import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { withTenant } from "@/lib/db";
import { completionEffects } from "@/lib/orders";
import { verifyDeliveryWebhook } from "@/lib/delivery-webhook";

const payloadSchema = z.object({
  eventId: z.string().trim().min(1).max(180),
  restaurantId: z.string().trim().min(1).max(128),
  orderId: z.string().trim().min(1).max(128),
  status: z.enum(["PICKED_UP", "DELIVERED", "FAILED"]),
  occurredAt: z.string().datetime().optional(),
}).strict();

export async function POST(req: Request, { params }: { params: { provider: string } }) {
  const provider = params.provider.toLowerCase();
  if (!/^[a-z0-9_-]{2,40}$/.test(provider)) return NextResponse.json({ error: "Unsupported provider" }, { status: 404 });
  const secret = process.env.DELIVERY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Delivery webhook is not configured" }, { status: 503 });

  const raw = await req.text();
  if (raw.length > 32_000) return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  const signature = req.headers.get("x-delivery-signature") ?? "";
  if (!verifyDeliveryWebhook(raw, signature, secret)) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });

  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const input = payloadSchema.safeParse(parsed);
  if (!input.success) return NextResponse.json({ error: "Invalid event payload" }, { status: 400 });
  const e = input.data;

  try {
    await withTenant(e.restaurantId, async (tx) => {
      await tx.deliveryProviderEvent.create({ data: {
        restaurantId: e.restaurantId, provider, providerEventId: e.eventId,
        orderId: e.orderId, eventType: e.status, payload: parsed as Prisma.InputJsonValue,
        ...(e.occurredAt ? { providerOccurredAt: new Date(e.occurredAt) } : {}),
      } });

      const target = e.status === "PICKED_UP" ? "OUT_FOR_DELIVERY" : e.status;
      const updated = await tx.order.updateMany({
        where: {
          id: e.orderId, restaurantId: e.restaurantId, type: "DELIVERY", status: "READY",
          ...(e.status === "PICKED_UP" ? { deliveryStatus: "ASSIGNED" } : { deliveryStatus: "OUT_FOR_DELIVERY" }),
        },
        data: { deliveryStatus: target, ...(e.status === "DELIVERED" ? { status: "COMPLETED" } : {}) },
      });
      if (!updated.count) throw new Error("DELIVERY_TRANSITION_CONFLICT");
      const current = await tx.order.findFirst({ where: { id: e.orderId, restaurantId: e.restaurantId }, select: { driverId: true } });
      await tx.deliveryAttempt.create({ data: {
        restaurantId: e.restaurantId, orderId: e.orderId, driverId: current?.driverId ?? null,
        status: target, source: "PROVIDER", provider, providerEventId: e.eventId,
        note: `Provider event ${e.eventId}`,
      } });
      await tx.auditLog.create({ data: {
        restaurantId: e.restaurantId, actorId: null,
        action: `delivery.provider.${e.status.toLowerCase()}`,
        entity: e.orderId, meta: { provider, eventId: e.eventId },
      } });
      if (e.status === "DELIVERED") await completionEffects(tx, e.restaurantId, e.orderId);
    });
    return NextResponse.json({ ok: true, received: true }, { status: 200 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ ok: true, duplicate: true }, { status: 200 });
    }
    if (error instanceof Error && error.message === "DELIVERY_TRANSITION_CONFLICT") {
      return NextResponse.json({ error: "Order is not in a state that accepts this delivery event" }, { status: 409 });
    }
    console.error("Delivery provider webhook failed", error);
    return NextResponse.json({ error: "Could not process delivery event" }, { status: 500 });
  }
}
