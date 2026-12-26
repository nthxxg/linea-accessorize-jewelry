# Process and deliver an order

What staff do from a new order to delivery.

![Activity diagram of order processing with lanes for staff, admin, system, delivery company and customer](../../diagrams/activity-order-delivery.svg)

Source: [activity-order-delivery.puml](../../diagrams/activity-order-delivery.puml)

Sequence diagram: [deliver or cancel an order](../../architecture/sequences/order-delivery.md).

An order paid with VNPay is confirmed by the system, so it starts at packing. Cancellation is possible until `PACKAGING`. What happens when the customer refuses the goods is still an [open question](../known-limitations.md#open-question).
