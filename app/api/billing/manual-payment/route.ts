import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { handle } from "@/lib/api";

export const POST = (req: Request) => handle(async () => {
  const s = await getSession();
  if (!s?.rid) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  if (s.role !== "OWNER") return NextResponse.json({ error: "Only the restaurant owner can submit payment" }, { status: 403 });
  const parsed = z.object({ planId: z.string().min(1), interval: z.enum(["YEARLY", "LIFETIME"]), utr: z.string().trim().min(6).max(80), note: z.string().trim().max(500).optional() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid plan, payment type and UTR/reference number" }, { status: 400 });
  const plan = await prisma.plan.findUnique({ where: { id: parsed.data.planId } });
  if (!plan) return NextResponse.json({ error: "Plan not found" }, { status: 404 });
  const amount = parsed.data.interval === "YEARLY" ? plan.priceYearly : plan.priceLifetime;
  if (amount <= 0) return NextResponse.json({ error: "This payment option is not currently available. Contact the founder." }, { status: 400 });
  const pending = await prisma.manualPaymentRequest.findFirst({ where: { restaurantId: s.rid, status: "PENDING" } });
  if (pending) return NextResponse.json({ error: "You already have a payment request waiting for review." }, { status: 409 });
  try {
    const request = await prisma.manualPaymentRequest.create({ data: { restaurantId: s.rid, planId: plan.id, interval: parsed.data.interval, amount, currency: plan.currency, utr: parsed.data.utr, note: parsed.data.note } });
    return NextResponse.json({ ok: true, requestId: request.id, message: "Payment details submitted. Access will activate after admin verification." }, { status: 201 });
  } catch { return NextResponse.json({ error: "This UTR/reference may already have been submitted. Check it and try again." }, { status: 409 }); }
});
