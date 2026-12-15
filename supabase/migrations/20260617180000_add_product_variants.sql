ALTER TABLE "Product" ADD COLUMN "variants" JSONB DEFAULT '[]'::JSONB;

ALTER TABLE "CartItem" ADD COLUMN "variantId" TEXT;

ALTER TABLE "OrderLineItem" ADD COLUMN "variantId" TEXT;
ALTER TABLE "OrderLineItem" ADD COLUMN "variantName" TEXT;
