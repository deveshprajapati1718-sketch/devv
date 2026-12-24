import { NextResponse } from "next/server";
import { withTenant, prisma } from "@/lib/db";
import { requirePerm } from "@/lib/session";
import { handle } from "@/lib/api";
export const GET = (req: Request) => handle(async () => {
  const s = await requirePerm("reports:read"); const q = new URL(req.url).searchParams;
  const take = Math.min(Math.max(Number(q.get("limit")) || 100, 1), 250);
  const action = q.get("action")?.slice(0, 80);
  const logs = await withTenant(s.rid, (tx) => tx.auditLog.findMany({ where: { restaurantId: s.rid, ...(action ? { action: { contains: action, mode: "insensitive" as const } } : {}) }, orderBy: { createdAt: "desc" }, take }));
  const ids = [...new Set(logs.map((l) => l.actorId).filter((x): x is string => !!x))];
  const actors = ids.length ? await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, email: true } }) : [];
  const byId = new Map(actors.map((a) => [a.id, { name: a.name, email: a.email }]));
  return NextResponse.json({ logs: logs.map((l) => ({ id: l.id, action: l.action, entity: l.entity, meta: l.meta, createdAt: l.createdAt, actor: l.actorId ? byId.get(l.actorId) ?? null : null })) });
});
