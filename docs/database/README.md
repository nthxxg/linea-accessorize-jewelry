# Database

PostgreSQL, accessed through Prisma. The schema is in [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma). Its 36 tables are described in six groups.

![Database diagram with 36 tables, their keys and their relations](../diagrams/database-overview.svg)

Source: [database-overview.puml](../diagrams/database-overview.puml)

The diagram shows only keys. The pages below show the other columns.

| Group | Models |
|---|---|
| [Accounts and activity](accounts.md) | `User`, `UserAddress`, `RefreshToken`, `PasswordResetToken`, `EmailVerificationToken`, `Notification`, `AuditLog` |
| [Catalogue](catalogue.md) | `Category`, `Product`, `ProductImage`, `ProductVariant`, `ProductVariantAttribute`, `Material`, `Size`, `Review`, `WishlistItem` |
| [Cart, orders and payment](orders.md) | `CartItem`, `Order`, `OrderItem`, `OrderStatusHistory`, `Payment`, `VNPayLog`, `Voucher`, `VoucherUsage`, `VoucherCategory`, `VoucherProduct` |
| [Returns](returns.md) | `ReturnRequest`, `ReturnStatusHistory` |
| [Stock and purchasing](stock.md) | `Supplier`, `GoodsReceiptNote`, `GoodsReceiptNoteItem`, `InventoryTransaction` |
| [Content and settings](content.md) | `Banner`, `BlogPost`, `EmailTemplate`, `SystemSetting` |

In the diagrams, `PK` is the primary key, `FK` a foreign key and `UK` a unique value. Tables without columns belong to another group. `createdAt` and `updatedAt` are left out.

## Rules enforced by the database

| Rule | How |
|---|---|
| Stock never goes below 0 | Check constraints on `products` and `product_variants` |
| One review for each user and product | Unique (`productId`, `userId`) |
| A product is in a wishlist once | Unique (`userId`, `productId`) |
| A voucher is used at most once on an order | `VoucherUsage.orderId` is unique |
| One payment for each order | `Payment.orderId` is unique |

## Values that are not deleted

| What | How it is hidden |
|---|---|
| Product | Status `DELETED`, so past orders and reports still work |
| User | `isActive` is false |

## Changing the schema

Create a migration and keep the existing data. Run in `backend/`:

```bash
npx prisma migrate dev --name short_description
```

`npm run prisma:migrate:reset` deletes all data. Use it only on a local test database.
