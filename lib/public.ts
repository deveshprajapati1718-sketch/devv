import { NextResponse } from "next/server";
import { prisma } from "./db";
import { limited } from "./ratelimit";
/** Resolves a public restaurant by slug; refuses suspended or lapsed accounts. Returns a Response on failure. */
export async function publicRestaurant(req: Request, slug: string, max = 30) {
  if (limited(`pub:${req.headers.get("x-forwarded-for") ?? "local"}:${new URL(req.url).pathname}`, max)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const r = await prisma.restaurant.findUnique({ where: { slug }, include: { subscription: true } });
  const sub = r?.subscription;
  const lapsed = !sub || ["EXPIRED", "CANCELED"].includes(sub.status) || (sub.status === "TRIALING" && !!sub.trialEndsAt && sub.trialEndsAt < new Date());
  if (!r || r.status === "SUSPENDED" || lapsed) return NextResponse.json({ error: "Ordering is not available right now" }, { status: 404 });
  return r;
}
