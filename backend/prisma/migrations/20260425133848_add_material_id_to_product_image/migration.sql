-- AlterTable
ALTER TABLE "public"."product_images" ADD COLUMN     "materialId" TEXT;

-- CreateIndex
CREATE INDEX "product_images_productId_materialId_idx" ON "public"."product_images"("productId", "materialId");

-- AddForeignKey
ALTER TABLE "public"."product_images" ADD CONSTRAINT "product_images_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "public"."materials"("id") ON DELETE SET NULL ON UPDATE CASCADE;
