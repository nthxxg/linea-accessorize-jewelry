# Stock and purchasing

`InventoryTransaction` is the history of all stock changes: goods received, orders, returns and manual corrections.

| Model | Table | Purpose |
|---|---|---|
| `Supplier` | `suppliers` | Company that delivers goods |
| `GoodsReceiptNote` | `goods_receipt_notes` | Goods receipt: draft, confirmed or rejected |
| `GoodsReceiptNoteItem` | `goods_receipt_note_items` | Line of a goods receipt: quantity ordered, quantity received and unit cost |
| `InventoryTransaction` | `inventory_transactions` | One stock change, with its type and its source |

```mermaid
erDiagram
    Supplier ||--o{ GoodsReceiptNote : "supplierId"
    User ||--o{ GoodsReceiptNote : "staffId"
    User |o--o{ GoodsReceiptNote : "confirmedById"
    User |o--o{ GoodsReceiptNote : "rejectedById"
    GoodsReceiptNote ||--o{ GoodsReceiptNoteItem : "grnId"
    Product ||--o{ GoodsReceiptNoteItem : "productId"
    ProductVariant |o--o{ GoodsReceiptNoteItem : "variantId"
    Product ||--o{ InventoryTransaction : "productId"
    ProductVariant |o--o{ InventoryTransaction : "variantId"
    Supplier |o--o{ InventoryTransaction : "supplierId"
    User |o--o{ InventoryTransaction : "staffId"
    GoodsReceiptNote |o--o{ InventoryTransaction : "grnId"
    Order |o--o{ InventoryTransaction : "orderId"
    OrderItem |o--o{ InventoryTransaction : "orderItemId"
    Supplier {
        String id PK
        String name
        String taxCode
        String address
        String phone
        String email
        String contactPerson
        String paymentTerms
        Boolean isActive
    }
    GoodsReceiptNote {
        String id PK
        String grnCode UK
        String supplierId FK
        String staffId FK
        GrnStatus status
        DateTime receiptDate
        String referenceNumber
        String notes
        Decimal totalCost
        DateTime confirmedAt
        String confirmedById FK
        DateTime rejectedAt
        String rejectedById FK
        String rejectedReason
    }
    GoodsReceiptNoteItem {
        String id PK
        String grnId FK
        String productId FK
        String variantId FK
        Int quantity
        Int receivedQuantity
        Decimal unitCost
    }
    InventoryTransaction {
        String id PK
        String productId FK
        String variantId FK
        InventoryType type
        Int quantity
        Decimal costPrice
        String reason
        String supplierId FK
        String staffId FK
        String grnId FK
        String orderId FK
        String orderItemId FK
    }
```
