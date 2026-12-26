# Business rules

When the code breaks a rule, the rule is written as decided and the open bug is given.

## Accounts

| ID | Rule |
|---|---|
| BR-01 | Username and email are unique. The password has at least 6 characters |
| BR-02 | An account must be verified by email before the first sign-in. The verification link is valid for 24 hours |
| BR-03 | Access tokens last 15 minutes and refresh tokens 7 days. A new sign-in ends the previous session |
| BR-04 | A password change or reset ends all sessions of the user |
| BR-05 | A wrong username and a wrong password give the same message. A locked account must not be revealed when the password is wrong (LQ-27) |
| BR-06 | A locked account loses access at its next action (D35, LQ-73) |
| BR-07 | Limits per IP address: 5 sign-ins per minute, 5 registrations per hour, 3 password reset requests per hour. The code differs today: 10 sign-ins per 15 minutes, no limit on registration, 3 reset requests per 15 minutes |
| BR-08 | A password reset link works once and is valid for 1 hour. The code differs today: 15 minutes |
| BR-09 | When a user registers or signs in, guest orders placed with the same email are added to the account |

## Products and prices

| ID | Rule |
|---|---|
| BR-10 | The shop shows only products with status `ACTIVE` in an active category |
| BR-11 | The price of a variant replaces the price of the product. The sale price is set on the product and is used only when it is lower than the price of the chosen variant |
| BR-12 | A product created by staff needs the approval of an admin before it is shown |
| BR-13 | A deleted product is hidden, not erased, so past orders stay correct |
| BR-14 | The cost price is never sent to guests and customers |
| BR-15 | A category that has products or sub-categories cannot be deleted |

## Orders and delivery

| ID | Rule |
|---|---|
| BR-16 | An account is not required to order. A guest must give an email address (LQ-62) |
| BR-17 | The delivery fee is 30,000 VND for every address. The server sets it and ignores the value sent by the browser |
| BR-18 | Order total = subtotal + delivery fee - discount |
| BR-19 | Name, phone and address are trimmed and must not be empty. The phone number has 10 digits and starts with 0 (D9; LQ-46, LQ-47, LQ-48) |
| BR-20 | Stock is reduced when the order is placed, before any online payment. Stock can never go below 0 |
| BR-21 | An order keeps a copy of the product name, image, options and price at the time of purchase |
| BR-22 | An order code has the form `ORD-YYYYMMDD-NNN` |
| BR-23 | An order moves forward one step at a time and never back: `PENDING`, `CONFIRMED`, `PACKAGING`, `SHIPPING`, `DELIVERED` |
| BR-24 | An order can be cancelled while it is `PENDING`, `CONFIRMED` or `PACKAGING`, by its customer or by an admin (D37). A customer must give a reason |
| BR-25 | Cancelling puts the stock back and gives the voucher use back (D43) |
| BR-26 | If a customer cancels while the shop updates the same order, the first action wins (D39) |
| BR-27 | Admins are notified when a customer cancels a confirmed order (D40, LQ-78) |

## Payment

| ID | Rule |
|---|---|
| BR-28 | A COD payment becomes `PAID` when the order is delivered |
| BR-29 | A VNPay payment link is valid for 15 minutes. The customer can ask for a new link while the order is `PENDING` |
| BR-30 | A result from VNPay is accepted only through its server-to-server message (IPN), after the signature and the amount are checked. The page the customer returns to only shows the result. A payment also changes when the order is delivered or cancelled, when a refund is recorded, and when staff or an admin update it by hand through the API |
| BR-31 | A successful VNPay payment sets the payment to `PAID` and the order to `CONFIRMED` |
| BR-32 | When a paid online order is cancelled, the payment becomes `REFUND_PENDING`. An admin sends the money back and then sets it to `REFUNDED` |
| BR-33 | A VNPay order that is not paid must not be confirmed. The code differs today: neither the server nor the admin page blocks it, and delivering such an order sets its payment to `PAID` |

## Vouchers

| ID | Rule |
|---|---|
| BR-34 | `PERCENTAGE`: subtotal x value / 100, limited by the maximum discount if there is one |
| BR-35 | `FIXED_AMOUNT`: the value, but never more than the subtotal. Delivery is still paid (D18) |
| BR-36 | `FREE_SHIPPING`: the discount equals the delivery fee |
| BR-37 | A voucher works only when it is active, inside its dates, under its total limit, and the subtotal reaches the minimum |
| BR-38 | The limit per customer applies to customers and to guests with the same email (LQ-63) |
| BR-39 | A voucher for some categories or products works only for those items (LQ-64) |
| BR-40 | The code is not case-sensitive (D19, LQ-57). Codes are unique, and the end date is after the start date |

## Returns and refunds

| ID | Rule |
|---|---|
| BR-41 | A return can be requested within 7 days after delivery (D48). `RETURN_WINDOW_DAYS` sets the number of days |
| BR-42 | One return request per order, also after a rejection (D54, D57, LQ-93) |
| BR-43 | No return request when the customer paid 0 for the goods (D53, LQ-94) |
| BR-44 | Evidence is optional: up to 5 files, at most 1 of them a video. A photo is at most 5 MB and a video 50 MB |
| BR-45 | Highest refund = order total - delivery fee. With a free-shipping voucher it is the order total (D49, D50, D61) |
| BR-46 | Staff approve or reject. Only an admin refunds (D58, LQ-100) |
| BR-47 | Damaged goods do not go back into stock automatically (D55, LQ-92) |
| BR-48 | A refund does not give the voucher use back (D56) |
| BR-49 | The shop pays for sending the goods back (D52) |

## Stock and purchasing

| ID | Rule |
|---|---|
| BR-50 | A goods receipt starts as `DRAFT`. An admin confirms or rejects it, and a rejection needs a reason |
| BR-51 | Stock grows by the quantity really received, entered at confirmation, not by the quantity ordered |
| BR-52 | Every stock change is recorded with its type, quantity and cause |
| BR-53 | Stock at or below the minimum level of the product (default 5) sends an alert to staff and admins |
| BR-54 | A supplier with stock transactions cannot be deleted |

## Reviews

| ID | Rule |
|---|---|
| BR-55 | A customer reviews a product once, with 1 to 5 stars, after buying and receiving it. The review is shown after approval (FR-13 is Partial) |
