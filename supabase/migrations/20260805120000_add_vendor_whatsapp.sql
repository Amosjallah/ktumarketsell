-- Add whatsappNumber column to Vendor table
ALTER TABLE "Vendor" ADD COLUMN IF NOT EXISTS "whatsappNumber" TEXT NOT NULL DEFAULT '';
