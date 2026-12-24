import { NextResponse } from "next/server";
import { prisma, withTenant } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { handle } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = (req: Request) =>
  handle(async () => {
    const s = await requireAdmin();
    const rid = new URL(req.url).searchParams.get("restaurantId")?.trim() ?? "";

    if (!rid) {
      return NextResponse.json(
        { error: "restaurantId is required." },
        { status: 400 }
      );
    }

    const grant = await prisma.supportAccess.findFirst({
      where: {
        restaurantId: rid,
        adminId: s.uid,
        status: "APPROVED",
        expiresAt: { gt: new Date() },
      },
    });

    if (!grant) {
      return NextResponse.json(
        {
          error:
            "No active owner-approved access for this restaurant. Request access first.",
        },
        { status: 403 }
      );
    }

    const summary = await withTenant(rid, async (tx) => {
      const [orders, customers, latest] = await Promise.all([
        tx.order.count(),
        tx.customer.count(),
        tx.order.findMany({
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            number: true,
            status: true,
            total: true,
            createdAt: true,
          },
        }),
      ]);

      await tx.auditLog.create({
        data: {
          restaurantId: rid,
          actorId: s.uid,
          action: "support.viewed",
          meta: { grant: grant.id },
        },
      });

      return { orders, customers, latest };
    });

    await prisma.platformAudit.create({
      data: {
        actorId: s.uid,
        action: "admin.view",
        restaurantId: rid,
        meta: { grant: grant.id },
      },
    });

    return NextResponse.json({ ...summary, expiresAt: grant.expiresAt });
  });
