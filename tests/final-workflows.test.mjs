import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root,p),'utf8');
test('all new business workflow models have migration and RLS coverage',()=>{
 const schema=read('prisma/schema.prisma'), migration=read('prisma/migrations/20261130_final_business_workflows/migration.sql'), comboMigration=read('prisma/migrations/20261130_order_combo_checkout/migration.sql'), rls=read('prisma/rls.sql');
 const models=['MenuModifierGroup','MenuModifierOption','MenuCombo','MenuComboItem','OrderComboLine','MenuItemSchedule','KitchenStation','KitchenRoute','KitchenTicket','TableWaitlistEntry','TableCombination','StaffShift','CustomerFeedback','LoyaltyTier','MarketingCampaign','LedgerEntry','InventoryValuationSnapshot'];
 for(const model of models){assert.match(schema,new RegExp(`model ${model}\\b`),`${model} missing from Prisma schema`);assert.ok([migration,comboMigration].some(sql=>new RegExp(`CREATE TABLE IF NOT EXISTS \"${model}\"`).test(sql)),`${model} missing from SQL migrations`);assert.ok(rls.includes(`'${model}'`),`${model} missing from tenant RLS list`)}
 assert.match(migration,/ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "modifiers"/);
 assert.match(migration,/ALTER TABLE "DiningTable" ADD COLUMN IF NOT EXISTS "floorX"/);
});
test('advanced workflow APIs and dashboard are present',()=>{
 for(const p of ['app/api/menu/advanced/route.ts','app/api/kitchen/route.ts','app/api/tables/advanced/route.ts','app/api/staff/shifts/route.ts','app/api/crm/advanced/route.ts','app/api/finance/ledger/route.ts','app/api/inventory/valuation/route.ts','app/dashboard/advanced/page.tsx']) assert.ok(fs.existsSync(path.join(root,p)),`${p} missing`);
});
test('server-side modifier pricing is used by order creation',()=>{
 const resolver=read('lib/modifiers.ts'); const orders=read('lib/orders.ts');
 assert.match(resolver,/export function resolveModifierSelection/);
 assert.match(orders,/resolveModifierSelection\(line\.menuItemId/);
 assert.match(orders,/unitPrice: item\.price \+ resolved\.price/);
});

test('menu schedules, loyalty multipliers and active table links are wired into runtime paths',()=>{
 const schema=read('prisma/schema.prisma'), orders=read('lib/orders.ts'), menu=read('app/api/menu/route.ts'), guestMenu=read('app/api/public/[slug]/menu/route.ts'), settings=read('app/api/settings/route.ts'), tables=read('app/api/tables/advanced/route.ts');
 assert.match(schema,/timezone String @default\("Asia\/Kolkata"\)/); assert.match(schema,/diningTableId String\?/);
 assert.match(orders,/isMenuItemAvailableAt\(/); assert.match(orders,/calculateLoyaltyEarn\(/);
 assert.match(menu,/isMenuItemAvailableAt\(/); assert.match(guestMenu,/isMenuItemAvailableAt\(/);
 assert.match(settings,/timeZone: p\.data\.timezone/); assert.match(tables,/assignActiveOrders/);
 assert.ok(fs.existsSync(path.join(root,'prisma/migrations/20261130_schedule_loyalty_table_links/migration.sql')));
});

test('combo checkout is priced from active server-side combo definitions and snapshotted',()=>{
 const schema=read('prisma/schema.prisma'), orders=read('lib/orders.ts'), pos=read('app/dashboard/pos/page.tsx'), guest=read('app/r/[slug]/page.tsx'), receipt=read('app/dashboard/receipt/[id]/page.tsx'), rls=read('prisma/rls.sql');
 assert.match(schema,/model OrderComboLine\b/); assert.match(orders,/comboRecords = .*menuCombo\.findMany/); assert.match(orders,/unitPrice: combo\.price/);
 assert.match(orders,/comboLines: \{ create:/); assert.match(pos,/combos: comboLines\.map/); assert.match(guest,/combos: comboLines\.map/);
 assert.match(receipt,/o\.comboLines/); assert.ok(rls.includes("'OrderComboLine'"));
});
