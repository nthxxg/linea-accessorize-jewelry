# Return and refund

From the request of the customer to the refund.

![Activity diagram of a return with lanes for customer, staff, admin and system](../../diagrams/activity-return-refund.svg)

Source: [activity-return-refund.puml](../../diagrams/activity-return-refund.puml)

Sequence diagram: [return and refund](../../architecture/sequences/return-refund.md).

Two steps show the decided rule, not the current behaviour: the system also lets staff refund (LQ-100), and it puts all goods back in stock without asking about their condition (LQ-92).
