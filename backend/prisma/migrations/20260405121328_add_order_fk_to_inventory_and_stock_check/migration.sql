-- AlterTable
ALTER TABLE "public"."inventory_transactions" ADD COLUMN     "orderId" TEXT,
ADD COLUMN     "orderItemId" TEXT;

-- CreateIndex
CREATE INDEX "inventory_transactions_orderId_idx" ON "public"."inventory_transactions"("orderId");

-- AddForeignKey
ALTER TABLE "public"."inventory_transactions" ADD CONSTRAINT "inventory_transactions_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "public"."orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."inventory_transactions" ADD CONSTRAINT "inventory_transactions_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "public"."order_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- S2: CHECK constraints to prevent negative stock
ALTER TABLE "public"."products" ADD CONSTRAINT "products_stock_non_negative" CHECK ("stockQuantity" >= 0);
ALTER TABLE "public"."product_variants" ADD CONSTRAINT "product_variants_stock_non_negative" CHECK ("stockQuantity" >= 0);
