import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();
async function main() {
  for (const p of [
    { name: "Starter", priceMonthly: 99900, priceYearly: 999000, priceLifetime: 0, maxBranches: 1 },
    { name: "Professional", priceMonthly: 249900, priceYearly: 2499000, priceLifetime: 0, maxBranches: 5 },
    { name: "Enterprise", priceMonthly: 599900, priceYearly: 5999000, priceLifetime: 0, maxBranches: 999 },
  ]) await prisma.plan.upsert({ where: { name: p.name }, update: {}, create: p });
  const email = process.env.SEED_ADMIN_EMAIL, pw = process.env.SEED_ADMIN_PASSWORD;
  if (email && pw) await prisma.user.upsert({ where: { email }, update: {}, create: { email, name: "Super Admin", passwordHash: await bcrypt.hash(pw, 12), isSuperAdmin: true } });
  if (process.env.SEED_DEMO === "true") { // LOCAL DEMO ONLY
    const rid = "demo-restaurant-0001", plan = await prisma.plan.findUniqueOrThrow({ where: { name: "Professional" } });
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.tenant_id', ${rid}, true)`;
      if (await tx.restaurant.findUnique({ where: { id: rid } })) return;
      const u = await tx.user.create({ data: { email: "owner@demo.local", name: "Demo Owner", passwordHash: await bcrypt.hash("Demo@12345678", 12) } });
      await tx.restaurant.create({ data: { id: rid, name: "Demo Bistro", slug: "demo-bistro", taxRateBp: 500 } });
      await tx.membership.create({ data: { userId: u.id, restaurantId: rid, role: "OWNER" } });
      await tx.subscription.create({ data: { restaurantId: rid, planId: plan.id, status: "ACTIVE" } });
      await tx.branch.create({ data: { restaurantId: rid, name: "Main branch" } });
      const c = await tx.menuCategory.create({ data: { restaurantId: rid, name: "Starters" } });
      await tx.menuItem.createMany({ data: [{ restaurantId: rid, categoryId: c.id, name: "Paneer Tikka", price: 24900 }, { restaurantId: rid, categoryId: c.id, name: "Chicken Wings", price: 28900, isVeg: false }] });
    });
  }
}
main().finally(() => prisma.$disconnect());
