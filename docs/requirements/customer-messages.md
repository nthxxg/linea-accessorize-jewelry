# Messages to the customer

This page gives the details of FR-17: which emails and account messages a customer gets.

| Event | Email | Message in the account | Status |
|---|---|---|---|
| Order placed | Yes, also to a guest | No | Implemented |
| VNPay payment received | Yes, also to a guest | No | Implemented |
| Order confirmed by staff | No | No | Not built |
| Order handed to delivery | No | No | Not built |
| Order delivered | Customers only | Saved, no link | Partial. Known bug LQ-81: a guest gets no email |
| Order cancelled | Customers only | No | Known bug LQ-76 |
| Return approved, rejected or refunded | Yes | Saved, no link | Partial. Known bug LQ-95 |

"Saved, no link" means that the server stores the message and the page `/thong-bao` can show it, but only the admin site has a bell that leads to this page. A customer has to type the address.
