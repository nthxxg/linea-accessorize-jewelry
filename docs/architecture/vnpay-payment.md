# VNPay payment

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Backend
    participant V as VNPay
    B->>A: create the order
    B->>A: POST /payments/vnpay/create-url
    A-->>B: payment link, valid for 15 minutes
    B->>V: pay
    V->>A: IPN with the result
    A->>A: check signature and amount, then save PAID and CONFIRMED
    V-->>B: back to the shop
    B->>A: GET /payments/vnpay/verify-return
    A-->>B: status to show, nothing is changed
```

The page the customer returns to is not trusted, because anyone can open its address. Only the IPN, a message from the VNPay server to the backend, records the result of a payment.

VNPay cannot reach `localhost`. To test the IPN on a local machine, the backend needs a public address, for example through a tunnel. The steps are in `backend/.env.example`.
