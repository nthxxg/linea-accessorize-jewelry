# Process and deliver an order

What staff do from a new order to delivery.

```mermaid
flowchart TD
    A([Staff: new order PENDING]) --> B[Staff: check items, address and payment]
    B --> C{Can the order be fulfilled?}
    C -- No --> X[Admin: cancel the order]
    X --> X1[System: status CANCELLED, stock and voucher given back, email to customer]
    X1 --> Z([End])
    C -- Yes --> D[Staff: confirm, status CONFIRMED]
    D --> E[Staff: pack the goods, status PACKAGING]
    E --> F[Staff: hand over to delivery, status SHIPPING]
    F --> G[Delivery company: deliver to the customer]
    G --> H{Delivered?}
    H -- Yes --> I[Staff: status DELIVERED]
    I --> J[System: payment PAID, email and message to customer]
    J --> Z
    H -- No --> K[Staff: contact the customer, deliver again]
    K --> G
```

An order paid with VNPay is confirmed by the system, so it starts at packing. Cancellation is possible until `PACKAGING`. What happens when the customer refuses the goods is still an [open question](../known-limitations.md#open-question).
