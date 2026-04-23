-- AlterTable
ALTER TABLE "public"."goods_receipt_notes" ADD COLUMN     "confirmedById" TEXT;

-- AddForeignKey
ALTER TABLE "public"."goods_receipt_notes" ADD CONSTRAINT "goods_receipt_notes_confirmedById_fkey" FOREIGN KEY ("confirmedById") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
