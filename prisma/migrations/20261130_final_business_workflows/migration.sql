ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "modifiers" JSONB NOT NULL DEFAULT '[]'::jsonb;
-- RestaurantOS final business workflows. Additive only; does not baseline or rewrite existing tables.
ALTER TABLE "DiningTable" ADD COLUMN IF NOT EXISTS "floorX" INTEGER;
ALTER TABLE "DiningTable" ADD COLUMN IF NOT EXISTS "floorY" INTEGER;
ALTER TABLE "DiningTable" ADD COLUMN IF NOT EXISTS "floorRotation" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "DiningTable" ADD COLUMN IF NOT EXISTS "floorShape" TEXT NOT NULL DEFAULT 'ROUND';

CREATE TABLE IF NOT EXISTS "MenuModifierGroup" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "menuItemId" TEXT NOT NULL, "name" TEXT NOT NULL,
 "required" BOOLEAN NOT NULL DEFAULT false, "minSelect" INTEGER NOT NULL DEFAULT 0, "maxSelect" INTEGER NOT NULL DEFAULT 1,
 "sort" INTEGER NOT NULL DEFAULT 0, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "MenuModifierGroup_restaurantId_menuItemId_idx" ON "MenuModifierGroup"("restaurantId","menuItemId");
CREATE TABLE IF NOT EXISTS "MenuModifierOption" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "groupId" TEXT NOT NULL, "name" TEXT NOT NULL,
 "price" INTEGER NOT NULL DEFAULT 0, "available" BOOLEAN NOT NULL DEFAULT true, "sort" INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS "MenuModifierOption_restaurantId_groupId_idx" ON "MenuModifierOption"("restaurantId","groupId");
CREATE TABLE IF NOT EXISTS "MenuCombo" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "name" TEXT NOT NULL, "description" TEXT,
 "price" INTEGER NOT NULL, "active" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "MenuCombo_restaurantId_active_idx" ON "MenuCombo"("restaurantId","active");
CREATE TABLE IF NOT EXISTS "MenuComboItem" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "comboId" TEXT NOT NULL, "menuItemId" TEXT NOT NULL,
 "quantity" INTEGER NOT NULL DEFAULT 1, CONSTRAINT "MenuComboItem_comboId_fkey" FOREIGN KEY ("comboId") REFERENCES "MenuCombo"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 CONSTRAINT "MenuComboItem_comboId_menuItemId_key" UNIQUE ("comboId","menuItemId"));
CREATE INDEX IF NOT EXISTS "MenuComboItem_restaurantId_comboId_idx" ON "MenuComboItem"("restaurantId","comboId");
CREATE TABLE IF NOT EXISTS "MenuItemSchedule" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "menuItemId" TEXT NOT NULL, "weekday" INTEGER NOT NULL,
 "startMinute" INTEGER NOT NULL, "endMinute" INTEGER NOT NULL, "active" BOOLEAN NOT NULL DEFAULT true);
CREATE INDEX IF NOT EXISTS "MenuItemSchedule_restaurantId_menuItemId_weekday_idx" ON "MenuItemSchedule"("restaurantId","menuItemId","weekday");
CREATE TABLE IF NOT EXISTS "KitchenStation" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "branchId" TEXT, "name" TEXT NOT NULL,
 "color" TEXT NOT NULL DEFAULT '#D97757', "active" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "KitchenStation_restaurantId_branchId_name_key" UNIQUE ("restaurantId","branchId","name"));
CREATE INDEX IF NOT EXISTS "KitchenStation_restaurantId_active_idx" ON "KitchenStation"("restaurantId","active");
CREATE TABLE IF NOT EXISTS "KitchenRoute" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "menuItemId" TEXT NOT NULL, "stationId" TEXT NOT NULL,
 CONSTRAINT "KitchenRoute_restaurantId_menuItemId_key" UNIQUE ("restaurantId","menuItemId"));
CREATE INDEX IF NOT EXISTS "KitchenRoute_restaurantId_stationId_idx" ON "KitchenRoute"("restaurantId","stationId");
CREATE TABLE IF NOT EXISTS "KitchenTicket" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "orderId" TEXT NOT NULL, "orderItemId" TEXT NOT NULL,
 "stationId" TEXT, "status" TEXT NOT NULL DEFAULT 'NEW', "priority" INTEGER NOT NULL DEFAULT 0, "dueAt" TIMESTAMP(3),
 "startedAt" TIMESTAMP(3), "completedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "KitchenTicket_restaurantId_orderItemId_key" UNIQUE ("restaurantId","orderItemId"));
CREATE INDEX IF NOT EXISTS "KitchenTicket_restaurantId_stationId_status_createdAt_idx" ON "KitchenTicket"("restaurantId","stationId","status","createdAt");
CREATE TABLE IF NOT EXISTS "TableWaitlistEntry" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "branchId" TEXT NOT NULL, "guestName" TEXT NOT NULL,
 "phone" TEXT, "partySize" INTEGER NOT NULL, "quotedWaitMinutes" INTEGER, "status" TEXT NOT NULL DEFAULT 'WAITING',
 "seatedTableId" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "seatedAt" TIMESTAMP(3));
CREATE INDEX IF NOT EXISTS "TableWaitlistEntry_restaurantId_branchId_status_createdAt_idx" ON "TableWaitlistEntry"("restaurantId","branchId","status","createdAt");
CREATE TABLE IF NOT EXISTS "TableCombination" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "branchId" TEXT NOT NULL, "tableIds" TEXT[] NOT NULL,
 "label" TEXT, "active" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "TableCombination_restaurantId_branchId_active_idx" ON "TableCombination"("restaurantId","branchId","active");
CREATE TABLE IF NOT EXISTS "StaffShift" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "userId" TEXT NOT NULL, "branchId" TEXT,
 "startsAt" TIMESTAMP(3) NOT NULL, "endsAt" TIMESTAMP(3) NOT NULL, "role" TEXT, "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
 "note" TEXT, "createdBy" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "StaffShift_restaurantId_userId_startsAt_idx" ON "StaffShift"("restaurantId","userId","startsAt");
CREATE INDEX IF NOT EXISTS "StaffShift_restaurantId_startsAt_status_idx" ON "StaffShift"("restaurantId","startsAt","status");
CREATE TABLE IF NOT EXISTS "CustomerFeedback" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "customerId" TEXT, "orderId" TEXT,
 "rating" INTEGER NOT NULL, "comment" TEXT, "source" TEXT NOT NULL DEFAULT 'IN_STORE', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "CustomerFeedback_restaurantId_createdAt_idx" ON "CustomerFeedback"("restaurantId","createdAt");
CREATE INDEX IF NOT EXISTS "CustomerFeedback_restaurantId_customerId_idx" ON "CustomerFeedback"("restaurantId","customerId");
CREATE TABLE IF NOT EXISTS "LoyaltyTier" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "name" TEXT NOT NULL, "minPoints" INTEGER NOT NULL DEFAULT 0,
 "multiplierBp" INTEGER NOT NULL DEFAULT 10000, "benefits" JSONB, "active" BOOLEAN NOT NULL DEFAULT true,
 CONSTRAINT "LoyaltyTier_restaurantId_name_key" UNIQUE ("restaurantId","name"));
CREATE TABLE IF NOT EXISTS "MarketingCampaign" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "name" TEXT NOT NULL, "channel" TEXT NOT NULL DEFAULT 'EMAIL',
 "subject" TEXT, "message" TEXT NOT NULL, "audience" JSONB NOT NULL DEFAULT '{}', "status" TEXT NOT NULL DEFAULT 'DRAFT',
 "scheduledAt" TIMESTAMP(3), "sentAt" TIMESTAMP(3), "createdBy" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS "MarketingCampaign_restaurantId_status_createdAt_idx" ON "MarketingCampaign"("restaurantId","status","createdAt");
CREATE TABLE IF NOT EXISTS "LedgerEntry" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "journalId" TEXT NOT NULL, "accountCode" TEXT NOT NULL,
 "accountName" TEXT NOT NULL, "debit" INTEGER NOT NULL DEFAULT 0, "credit" INTEGER NOT NULL DEFAULT 0,
 "memo" TEXT, "sourceType" TEXT, "sourceId" TEXT, "postedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "createdBy" TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS "LedgerEntry_restaurantId_journalId_idx" ON "LedgerEntry"("restaurantId","journalId");
CREATE INDEX IF NOT EXISTS "LedgerEntry_restaurantId_accountCode_postedAt_idx" ON "LedgerEntry"("restaurantId","accountCode","postedAt");
CREATE TABLE IF NOT EXISTS "InventoryValuationSnapshot" (
 "id" TEXT PRIMARY KEY, "restaurantId" TEXT NOT NULL, "branchId" TEXT, "totalValue" INTEGER NOT NULL,
 "itemCount" INTEGER NOT NULL, "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "detail" JSONB);
CREATE INDEX IF NOT EXISTS "InventoryValuationSnapshot_restaurantId_capturedAt_idx" ON "InventoryValuationSnapshot"("restaurantId","capturedAt");
