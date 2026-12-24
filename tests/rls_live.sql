-- Tenant-isolation check. Run against a MIGRATED database after prisma/rls.sql, as the DB owner/superuser:
--   psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f tests/rls_live.sql
-- Everything runs inside one transaction and is rolled back. Fails loudly (non-zero exit) if isolation is broken.
BEGIN;
INSERT INTO "Restaurant"(id, name, slug) VALUES ('tenant-a', 'A', 'rls-test-a'), ('tenant-b', 'B', 'rls-test-b');
SET LOCAL ROLE restaurantos_app;
DO $$
DECLARE n int;
BEGIN
  PERFORM set_config('app.tenant_id', 'tenant-a', true);
  INSERT INTO "Branch"(id, "restaurantId", name) VALUES ('rls-a1', 'tenant-a', 'A branch');
  PERFORM set_config('app.tenant_id', 'tenant-b', true);
  INSERT INTO "Branch"(id, "restaurantId", name) VALUES ('rls-b1', 'tenant-b', 'B branch');

  SELECT count(*) INTO n FROM "Branch";
  IF n <> 1 THEN RAISE EXCEPTION 'FAIL: tenant B sees % branch rows, expected 1', n; END IF;
  SELECT count(*) INTO n FROM "Branch" WHERE id = 'rls-a1';
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL: tenant B can read tenant A row'; END IF;

  BEGIN
    INSERT INTO "Branch"(id, "restaurantId", name) VALUES ('rls-x', 'tenant-a', 'cross-tenant write');
    RAISE EXCEPTION 'FAIL: tenant B could write a row for tenant A';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;

  UPDATE "Branch" SET name = 'hacked' WHERE id = 'rls-a1';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL: tenant B updated tenant A row'; END IF;

  PERFORM set_config('app.tenant_id', '', true);
  SELECT count(*) INTO n FROM "Branch";
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL: empty tenant sees % rows', n; END IF;
  RAISE NOTICE 'PASS: tenant isolation holds';
END $$;
ROLLBACK;
