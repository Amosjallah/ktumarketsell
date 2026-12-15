-- Add variants column to Product table
ALTER TABLE "Product"
ADD COLUMN IF NOT EXISTS "variants" JSONB DEFAULT '[]'::jsonb;

-- Add variantId to CartItem table
ALTER TABLE "CartItem"
ADD COLUMN IF NOT EXISTS "variantId" TEXT;

-- Add variant data to OrderLineItem table
ALTER TABLE "OrderLineItem"
ADD COLUMN IF NOT EXISTS "variantId" TEXT,
ADD COLUMN IF NOT EXISTS "variantName" TEXT;
