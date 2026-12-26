# VNPay payment

The sequence diagrams are in [Order with VNPay](sequences/order-vnpay.md).

The page the customer returns to is not trusted, because anyone can open its address. Only the IPN, a message from the VNPay server to the backend, records the result of a payment.

VNPay cannot reach `localhost`. To test the IPN on a local machine, the backend needs a public address, for example through a tunnel. The steps are in `backend/.env.example`.
