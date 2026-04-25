-- AlterTable: thêm cột receivedQuantity (nullable) vào goods_receipt_note_items.
-- Cột này lưu số lượng thực tế ADMIN nhận về kho khi xác nhận GRN. NULL khi DRAFT/REJECTED.
ALTER TABLE "public"."goods_receipt_note_items" ADD COLUMN "receivedQuantity" INTEGER;

-- Backfill: với các GRN đã CONFIRMED trước migration này, giả định nhận đủ số đặt
-- (vì logic cũ cộng tồn kho theo quantity). Đảm bảo tồn kho hiện tại nhất quán
-- với receivedQuantity trên item.
UPDATE "public"."goods_receipt_note_items" gi
SET "receivedQuantity" = gi."quantity"
FROM "public"."goods_receipt_notes" g
WHERE gi."grnId" = g."id" AND g."status" = 'CONFIRMED';
