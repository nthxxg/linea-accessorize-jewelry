# Purchase from a supplier

How stock is refilled with a goods receipt.

```mermaid
flowchart TD
    A([Staff: check stock and low-stock alerts]) --> B{Refill needed?}
    B -- No --> Z([End])
    B -- Yes --> C[Staff: choose supplier, create goods receipt DRAFT]
    C --> D[Supplier: deliver the goods]
    D --> E[Staff: check quantity and quality]
    E --> F{Admin: accept the receipt?}
    F -- No --> G[Admin: reject with a reason, status REJECTED]
    G --> Z
    F -- Yes --> H[Admin: enter received quantities, confirm]
    H --> I[System: status CONFIRMED, add stock, record IMPORT]
    I --> Z
```
