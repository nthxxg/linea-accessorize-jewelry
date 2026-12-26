# Scope

## In scope

- **Storefront:** browse products, cart, checkout with or without an account, cash on delivery (COD) or VNPay, order tracking, cancellation, return requests.
- **Admin site:** products, stock, goods receipts, orders, returns, vouchers, suppliers, customers, staff, reports, settings.

## Out of scope

- Integration with a delivery company. Staff update the delivery status by hand.
- Automatic refunds through a payment gateway. Money is sent back by hand and the system records it.
- Returning single items and exchanging a product. A return covers the whole order and always ends in a refund.
- Bank transfer at checkout. The data model has the value `BANK_TRANSFER`, but the checkout page does not offer it.
