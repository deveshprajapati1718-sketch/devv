import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { limited } from "@/lib/ratelimit";
import { contactSchema } from "@/lib/contact";
import { handle } from "@/lib/api";
export const POST = (req: Request) => handle(async () => {
  if (limited("contact:" + (req.headers.get("x-forwarded-for") ?? "local"), 3)) return NextResponse.json({ error: "Too many messages. Please try again in a minute." }, { status: 429 });
  const p = contactSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Please check your name, email and message." }, { status: 400 });
  if (p.data.website) return NextResponse.json({ ok: true }); // bot trap: pretend success, store nothing
  const { website, ...lead } = p.data; void website;
  await prisma.lead.create({ data: lead });
  return NextResponse.json({ ok: true }, { status: 201 });
});
