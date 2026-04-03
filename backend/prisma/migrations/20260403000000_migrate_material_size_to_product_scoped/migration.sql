-- Migration: Move Material and Size from category-scoped to product-scoped
-- This fixes the business logic flaw where materials/sizes were shared across all products in a category

-- Step 1: Add productId column (nullable first for data migration)
ALTER TABLE "materials" ADD COLUMN "productId" TEXT;
ALTER TABLE "sizes" ADD COLUMN "productId" TEXT;

-- Step 2: Migrate existing materials — assign to the first product in the same category
-- For each material, find products in the same category that use this material in their variants
UPDATE "materials" m
SET "productId" = (
  SELECT p.id FROM "products" p
  WHERE p."categoryId" = m."categoryId"
  LIMIT 1
)
WHERE m."productId" IS NULL;

-- Step 3: Migrate existing sizes — assign to the first product in the same category
UPDATE "sizes" s
SET "productId" = (
  SELECT p.id FROM "products" p
  WHERE p."categoryId" = s."categoryId"
  LIMIT 1
)
WHERE s."productId" IS NULL;

-- Step 4: Delete orphaned materials/sizes with no matching product
DELETE FROM "materials" WHERE "productId" IS NULL;
DELETE FROM "sizes" WHERE "productId" IS NULL;

-- Step 5: Make productId required
ALTER TABLE "materials" ALTER COLUMN "productId" SET NOT NULL;
ALTER TABLE "sizes" ALTER COLUMN "productId" SET NOT NULL;

-- Step 6: Drop old categoryId columns and constraints
DROP INDEX IF EXISTS "materials_categoryId_value_key";
DROP INDEX IF EXISTS "sizes_categoryId_value_key";
ALTER TABLE "materials" DROP COLUMN "categoryId";
ALTER TABLE "sizes" DROP COLUMN "categoryId";

-- Step 7: Drop product.material and product.color columns
ALTER TABLE "products" DROP COLUMN IF EXISTS "material";
ALTER TABLE "products" DROP COLUMN IF EXISTS "color";

-- Step 8: Add new constraints and indexes
CREATE UNIQUE INDEX "materials_productId_value_key" ON "materials"("productId", "value");
CREATE INDEX "materials_productId_idx" ON "materials"("productId");
CREATE UNIQUE INDEX "sizes_productId_value_key" ON "sizes"("productId", "value");
CREATE INDEX "sizes_productId_idx" ON "sizes"("productId");

-- Step 9: Add foreign key constraints
ALTER TABLE "materials" ADD CONSTRAINT "materials_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "sizes" ADD CONSTRAINT "sizes_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
