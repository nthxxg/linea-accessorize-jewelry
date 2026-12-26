# Order with VNPay

The payment of an order that already exists. How the order is created is in [Order with COD](order-cod.md).

## Pay

![Sequence diagram of a VNPay payment with the IPN and the return page](../../diagrams/sequence-order-vnpay.svg)

Source: [sequence-order-vnpay.puml](../../diagrams/sequence-order-vnpay.puml)

The numbers are the answer codes for VNPay.

## Pay again after a failed payment

![Sequence diagram of a second VNPay payment](../../diagrams/sequence-order-vnpay-retry.svg)

Source: [sequence-order-vnpay-retry.puml](../../diagrams/sequence-order-vnpay-retry.puml)

Only a signed-in customer can pay again, from the order page.

Why only the IPN is trusted is explained in [VNPay payment](../vnpay-payment.md).
