-- AlterTable
ALTER TABLE "public"."product_images" ADD COLUMN     "publicId" TEXT;

-- AlterTable
ALTER TABLE "public"."products" ADD COLUMN     "metaDescription" TEXT,
ADD COLUMN     "metaTitle" TEXT;
