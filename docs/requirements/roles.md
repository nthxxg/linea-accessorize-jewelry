# Roles and permissions

## Who uses the system

| Role | Who | Can do |
|---|---|---|
| Guest | Visitor without an account | Browse, use a cart, use a voucher, place an order with an email address |
| Customer | Signed-in buyer (`CUSTOMER`) | Everything a guest can do, plus order history, cancellation, returns and saved addresses. Product comparison works on its page, but no link in the shop leads to that page. Wishlist and account messages are only partly built ([FR-16 and FR-17](functional-requirements.md)) |
| Staff | Shop employee (`STAFF`) | Daily work: products, orders, returns, stock, goods receipts |
| Admin | Shop owner (`ADMIN`) | Everything staff can do, plus approvals, cancellation, refunds, vouchers, staff accounts, reports, settings |

## What staff and admin may do

| Action | Staff | Admin |
|---|---|---|
| Create and edit products | Yes | Yes |
| Approve, reject or delete a product | No | Yes |
| Move an order forward, up to delivered | Yes | Yes |
| Cancel an order | No | Yes |
| Approve or reject a return request | Yes | Yes |
| Refund a return | No (open bug LQ-100: the system still allows it) | Yes |
| Confirm the refund of a cancelled, paid order | No | Yes |
| Create a goods receipt | Yes | Yes |
| Confirm, reject or delete a goods receipt | No | Yes |
| View customers | Yes | Yes |
| View the VNPay log | Yes | Yes |
| Edit or lock a customer account | No | Yes |
| Vouchers, staff accounts, email templates, settings, banners | No | Yes |

The pages for categories, suppliers, reports and the audit log are shown to admins only. The API is less strict: staff can call it to read all four, and to create and edit categories and suppliers. Deleting is for admins only.
