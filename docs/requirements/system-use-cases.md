# System use cases

The functions of the software for each group of actors, and how the groups work together.

## Guest and customer

![System use case diagram with guest, customer and VNPay](../diagrams/usecase-system-buyer.svg)

Source: [usecase-system-buyer.puml](../diagrams/usecase-system-buyer.puml)

A customer can do everything a guest can do. Placing an order does not need an account.

Not drawn:

- Product reviews ([FR-13](functional-requirements.md)). The form saves nothing, and reported reviews have no page in the admin site.
- Wishlist and product comparison ([FR-16](functional-requirements.md)), and account messages ([FR-17](functional-requirements.md)). No link in the shop leads to these pages.

## Staff

![System use case diagram with staff](../diagrams/usecase-system-staff.svg)

Source: [usecase-system-staff.puml](../diagrams/usecase-system-staff.puml)

Not drawn, because they are not built or have no page: assigning a delivery person ([FR-24](functional-requirements.md)), updating a payment by hand ([BR-30](business-rules.md#payment)), editing a goods receipt ([FR-28](functional-requirements.md)).

## Admin

![System use case diagram with admin](../diagrams/usecase-system-admin.svg)

Source: [usecase-system-admin.puml](../diagrams/usecase-system-admin.puml)

The diagram shows only what an admin can do and staff cannot.

Not drawn, because they are not connected or have no page: payment reconciliation ([FR-26](functional-requirements.md)), bulk import of goods receipts ([FR-28](functional-requirements.md)), banners ([FR-34](functional-requirements.md)), blog editing ([FR-35](functional-requirements.md)), shipping, payment and shop settings ([FR-36](functional-requirements.md)).

## How the actors work together

| Trigger | Who acts next | Result |
|---|---|---|
| A buyer places a COD order | Staff confirm, pack and hand it over | The order is `SHIPPING`, then `DELIVERED` |
| A buyer pays with VNPay | VNPay sends the result to the server | The payment is `PAID` and the order `CONFIRMED`. Staff start with packing |
| A customer cancels a paid VNPay order | An admin sends the money back and confirms the refund | The payment is `REFUNDED` |
| A customer requests a return | Staff approve it, then an admin refunds it | The request is `COMPLETED` and the order `RETURNED` |
| Staff send a product for approval | An admin approves it | The product is `ACTIVE` and the shop shows it |
| Staff create a goods receipt | An admin confirms it with the received quantities | The stock grows |
| Stock reaches the minimum level | Staff create a goods receipt | The stock is refilled after an admin confirms it |
