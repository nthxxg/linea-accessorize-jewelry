# Order status

The statuses of an order, and who can change them.

```mermaid
stateDiagram-v2
    [*] --> PENDING: order placed
    PENDING --> CONFIRMED: staff confirm or payment received
    CONFIRMED --> PACKAGING: staff
    PACKAGING --> SHIPPING: staff
    SHIPPING --> DELIVERED: staff
    PENDING --> CANCELLED: customer or admin
    CONFIRMED --> CANCELLED: customer or admin
    PACKAGING --> CANCELLED: customer or admin
    DELIVERED --> RETURN_REQUESTED: customer, within 7 days
    RETURN_REQUESTED --> DELIVERED: return rejected or cancelled
    RETURN_REQUESTED --> RETURNED: refund recorded
    CANCELLED --> [*]
    RETURNED --> [*]
```

`DELIVERED` is the normal end of an order. It changes only if the customer requests a return.
