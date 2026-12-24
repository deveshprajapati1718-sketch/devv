import { NextResponse } from "next/server";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";
export const GET = () => handle(async () => {
  const s = await requirePerm("reports:read");
  const db = await withTenant(s.rid, async (tx) => {
    await tx.$queryRaw`SELECT 1`;
    const [orders, staff, ingredients, openOrders] = await Promise.all([
      tx.order.count(), tx.membership.count({ where: { restaurantId: s.rid } }), tx.ingredient.count(),
      tx.order.count({ where: { status: { in: ["NEW", "PREPARING", "READY"] } } }),
    ]);
    return { orders, staff, ingredients, openOrders };
  });
  const checks = [
    { key: "database", label: "Database connection", configured: true, detail: "Tenant-scoped query succeeded" },
    { key: "auth", label: "Authentication secret", configured: !!process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32, detail: "AUTH_SECRET must contain at least 32 characters" },
    { key: "stripe", label: "Stripe payments", configured: !!process.env.STRIPE_SECRET_KEY && !!process.env.STRIPE_WEBHOOK_SECRET, detail: "Secret key and webhook signing secret required" },
    { key: "cloudinary", label: "Menu image storage", configured: !!process.env.CLOUDINARY_CLOUD_NAME && !!process.env.CLOUDINARY_API_KEY && !!process.env.CLOUDINARY_API_SECRET, detail: "Cloud name, API key and API secret required" },
    { key: "delivery", label: "Delivery provider webhooks", configured: !!process.env.DELIVERY_WEBHOOK_SECRET, detail: "Webhook signing secret required" },
    { key: "origin", label: "Production origin", configured: process.env.NODE_ENV !== "production" || !!process.env.APP_URL, detail: "Set APP_URL to the public HTTPS application origin in production" },
  ];
  return NextResponse.json({ environment: process.env.NODE_ENV ?? "unknown", checks, counts: db, configuredCount: checks.filter((c) => c.configured).length, totalChecks: checks.length, note: "Configuration presence only; this does not validate provider credentials or certify production readiness." });
});
