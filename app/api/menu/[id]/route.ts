import { NextResponse } from "next/server";
import { z } from "zod";
import { withTenant } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";

export const PATCH = (req: Request, { params }: { params: { id: string } }) => handle(async () => {
  const s = await requirePerm("menu:write");
  const p = z.object({
    available: z.boolean().optional(),
    imageUrl: z.string().url().max(1000).refine((v) => v.startsWith("https://"), "Image URL must use HTTPS").nullable().optional(),
  }).refine((v) => v.available !== undefined || v.imageUrl !== undefined, "No changes supplied")
    .safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const r = await withTenant(s.rid, (tx) => tx.menuItem.updateMany({ where: { id: params.id }, data: p.data }));
  return r.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not found" }, { status: 404 });
});
