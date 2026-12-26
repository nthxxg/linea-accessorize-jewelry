# Return and refund

From the request of the customer to the refund.

```mermaid
flowchart TD
    A([Customer: open a DELIVERED order]) --> B{System: within 7 days?}
    B -- No --> B1[System: return is not possible] --> Z([End])
    B -- Yes --> C[Customer: send reason and optional photos]
    C --> D[System: request PENDING, order RETURN_REQUESTED, notify staff]
    D --> E{Staff: accept?}
    E -- No --> F[Staff: reject with a reason]
    F --> F1[System: request REJECTED, order DELIVERED, email with the reason]
    F1 --> Z
    E -- Yes --> G[Staff: approve and enter the refund amount]
    G --> H[System: request APPROVED, email to customer]
    H --> I{Goods received?}
    I -- No --> J[Staff: cancel the approved request]
    J --> F1
    I -- Yes --> K[Admin: send the money back, record the refund]
    K --> L[System: request COMPLETED, order RETURNED, payment REFUNDED, email]
    L --> M{Goods in good condition?}
    M -- Yes --> N[System: put the goods back in stock] --> Z
    M -- No --> O[Keep the goods out of stock] --> Z
```

Two steps show the decided rule, not the current behaviour: the system also lets staff refund (LQ-100), and it puts all goods back in stock without asking about their condition (LQ-92).
