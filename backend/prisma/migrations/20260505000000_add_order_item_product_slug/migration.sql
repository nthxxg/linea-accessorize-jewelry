-- Add productSlug snapshot to OrderItem so reorder & cart links keep working
-- after admins rename products (slug changes).
ALTER TABLE "public"."order_items" ADD COLUMN "productSlug" TEXT;

-- Backfill from current Product.slug. NOTE: this is best-effort — historical
-- orders for products whose slug was changed before this migration ran will
-- get the *current* slug, not the order-time slug. That data is unrecoverable.
UPDATE "public"."order_items" oi
SET "productSlug" = p."slug"
FROM "public"."products" p
WHERE oi."productId" = p."id"
  AND oi."productSlug" IS NULL;
