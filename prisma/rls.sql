-- Run AFTER `prisma migrate`. The app must connect as a NON-superuser role without BYPASSRLS.
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['Branch','MenuCategory','MenuItem','Order','OrderItem','OrderComboLine','Payment','AuditLog','DiningTable','Reservation','Ingredient','RecipeLine','StockMovement','Supplier','SupplierPriceQuote','SupplierInvoice','SupplierInvoiceLine','SupplierInvoicePayment','PurchaseOrder','PurchaseOrderLine','PurchaseReceipt','PurchaseReceiptLine','Customer','LoyaltyTransaction','Expense','Attendance','DeliveryZone','DeliveryProviderEvent','DeliveryAttempt','BranchMenuItem','Coupon','Refund','RegisterShift','StockBatch','InventoryWaste','BranchInventory','InventoryTransfer','EmployeeLeave','PayrollRecord','MenuModifierGroup','MenuModifierOption','MenuCombo','MenuComboItem','MenuItemSchedule','KitchenStation','KitchenRoute','KitchenTicket','TableWaitlistEntry','TableCombination','StaffShift','CustomerFeedback','LoyaltyTier','MarketingCampaign','LedgerEntry','InventoryValuationSnapshot'] LOOP
  EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
  EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
  EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I', t);
  EXECUTE format($p$CREATE POLICY tenant_isolation ON %I
    USING ("restaurantId" = current_setting('app.tenant_id', true))
    WITH CHECK ("restaurantId" = current_setting('app.tenant_id', true))$p$, t);
 END LOOP; END $$;
