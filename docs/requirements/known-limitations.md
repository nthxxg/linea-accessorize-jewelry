# Known limitations

These points were found by code review, not reproduced yet. They have no bug number.

| Area | Limitation |
|---|---|
| Reviews (FR-13) | The API accepts a review from a customer who never bought the product. It only marks the review as not verified |
| Staff accounts (FR-31) | An admin can lock their own account |
| Goods receipts (FR-28) | An inactive supplier is still offered when a goods receipt is created |
| Settings (FR-36) | "Test connection" for the payment gateway always reports success after 2 seconds. It does not contact the gateway |

Missing parts and known bugs are listed in [Functional requirements](functional-requirements.md).

## Open question

What is the status of an order that the customer refuses at the door? The original requirement says `RETURNED`, with no refund. Today `SHIPPING` can only become `DELIVERED`.
