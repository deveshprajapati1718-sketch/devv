-- Add a phone contact field to website enquiries without changing existing lead records.
ALTER TABLE "Lead" ADD COLUMN IF NOT EXISTS "phone" TEXT;
