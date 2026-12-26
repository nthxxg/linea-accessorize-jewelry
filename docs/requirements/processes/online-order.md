# Online order

From choosing a product to an order that waits for staff.

```mermaid
flowchart TD
    A([Customer: choose product and options]) --> B{System: in stock?}
    B -- No --> B1[System: show out of stock] --> A
    B -- Yes --> C[Customer: add to cart, open checkout]
    C --> D[Customer: enter delivery details]
    D --> E{Voucher used?}
    E -- Yes --> F{System: voucher valid?}
    F -- No --> F1[System: show the reason] --> D
    F -- Yes --> G[System: total with discount]
    E -- No --> G
    G --> H[Customer: choose COD or VNPay]
    H --> I{Signed in?}
    I -- No --> J[Customer: sign in, register or continue as guest with email]
    J --> K
    I -- Yes --> K{System: stock and voucher still valid?}
    K -- No --> K1[System: refuse the order, keep the cart] --> C
    K -- Yes --> L[System: create order PENDING, reduce stock, send email, notify staff]
    L --> M{Payment method}
    M -- COD --> Z([Order waits for staff])
    M -- VNPay --> N[Customer: pay on the VNPay page]
    N --> O{VNPay: result sent to the server}
    O -- Success --> P[System: payment PAID, order CONFIRMED, send email]
    O -- Failure --> Q[System: payment FAILED, order stays PENDING]
    P --> Y([Order ready for packing])
    Q --> R([Signed-in customer can ask for a new payment link])
```
