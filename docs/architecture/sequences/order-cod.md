# Order with COD

A buyer places an order and pays in cash on delivery.

![Sequence diagram of an order with cash on delivery](../../diagrams/sequence-order-cod.svg)

Source: [sequence-order-cod.puml](../../diagrams/sequence-order-cod.puml)

Everything in the transaction is saved together, or nothing is saved. An order with VNPay is created in the same way and continues in [Order with VNPay](order-vnpay.md).
