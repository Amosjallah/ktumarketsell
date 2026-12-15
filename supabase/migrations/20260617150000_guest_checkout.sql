ALTER TABLE "Cart" ALTER COLUMN "userId" DROP NOT NULL;
ALTER TABLE "Cart" ADD COLUMN "sessionId" TEXT;
CREATE UNIQUE INDEX "Cart_sessionId_key" ON "Cart"("sessionId");

ALTER TABLE "Order" ALTER COLUMN "userId" DROP NOT NULL;
ALTER TABLE "Order" ADD COLUMN "guestEmail" TEXT;

DROP FUNCTION IF EXISTS public.finalize_order_payment(text, text, text, text);

CREATE OR REPLACE FUNCTION public.finalize_order_payment(
  p_order_id text,
  p_coupon_id text,
  p_user_id text,
  p_provider text,
  p_session_id text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  o RECORD;
  sub RECORD;
  line RECORD;
  vendor_user_id text;
  pp "PaymentProvider";
BEGIN
  SELECT * INTO o FROM "Order" WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
  IF o.status = 'paid' THEN
    RETURN;
  END IF;

  pp := CASE trim(both FROM coalesce(p_provider, ''))
    WHEN '' THEN 'stripe'::"PaymentProvider"
    WHEN 'manual' THEN 'manual'::"PaymentProvider"
    WHEN 'paystack' THEN 'paystack'::"PaymentProvider"
    WHEN 'moolre' THEN 'moolre'::"PaymentProvider"
    ELSE 'stripe'::"PaymentProvider"
  END;

  FOR sub IN SELECT id FROM "OrderSuborder" WHERE "orderId" = p_order_id
  LOOP
    FOR line IN SELECT "productId", quantity FROM "OrderLineItem" WHERE "suborderId" = sub.id
    LOOP
      UPDATE "Product"
      SET stock = stock - line.quantity, "updatedAt" = now()
      WHERE id = line."productId";
    END LOOP;
  END LOOP;

  IF p_coupon_id IS NOT NULL AND length(trim(p_coupon_id)) > 0 THEN
    UPDATE "Coupon"
    SET "usesCount" = "usesCount" + 1, "updatedAt" = now()
    WHERE id = p_coupon_id;
  END IF;

  UPDATE "Order"
  SET status = 'paid'::"OrderStatus", "paymentProvider" = pp, "updatedAt" = now()
  WHERE id = p_order_id;

  IF p_user_id IS NOT NULL THEN
    DELETE FROM "CartItem"
    WHERE "cartId" IN (SELECT id FROM "Cart" WHERE "userId" = p_user_id);
  ELSIF p_session_id IS NOT NULL THEN
    DELETE FROM "CartItem"
    WHERE "cartId" IN (SELECT id FROM "Cart" WHERE "sessionId" = p_session_id);
  END IF;

  IF p_user_id IS NOT NULL THEN
    INSERT INTO "Notification" (id, "userId", title, body, type, read, meta, "createdAt", "updatedAt")
    VALUES (
      gen_random_uuid()::text,
      p_user_id,
      'Order placed',
      format('Order %s confirmed.', o."orderNumber"),
      'order'::"NotificationType",
      false,
      jsonb_build_object('orderId', p_order_id),
      now(),
      now()
    );
  END IF;

  FOR vendor_user_id IN
    SELECT DISTINCT v."userId"
    FROM "OrderSuborder" s
    JOIN "Vendor" v ON v.id = s."vendorId"
    WHERE s."orderId" = p_order_id
  LOOP
    INSERT INTO "Notification" (id, "userId", title, body, type, read, meta, "createdAt", "updatedAt")
    VALUES (
      gen_random_uuid()::text,
      vendor_user_id,
      'New order',
      format('Order %s includes your products.', o."orderNumber"),
      'order'::"NotificationType",
      false,
      jsonb_build_object('orderId', p_order_id),
      now(),
      now()
    );
  END LOOP;
END;
$fn$;

REVOKE ALL ON FUNCTION public.finalize_order_payment(text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.finalize_order_payment(text, text, text, text, text) TO service_role;
