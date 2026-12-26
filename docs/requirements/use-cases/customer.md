# Customer use cases

## UC-01 View products

Actor: Guest, Customer  
Goal: Find a product and see its details.

Main flow:

1. Open a category or search.
2. The system lists matching products with image, name and price.
3. Filter by price or material, or sort.
4. Open a product.
5. The system shows images, description, materials, sizes, price and stock.

Other flows: No match: an empty list is shown. Out of stock: the product cannot be added to the cart. Product hidden or its category hidden: 404 page.

## UC-02 Place an order

Actor: Guest, Customer  
Goal: Buy the products in the cart.

Main flow:

1. Add products to the cart.
2. Open checkout.
3. Enter name, phone and address, or use a saved address.
4. Optional: apply a voucher.
5. Choose COD or VNPay.
6. Check the total and confirm.
7. The system checks stock and voucher again, creates the order as `PENDING`, reduces stock and sends an email.

Other flows: Not signed in: choose to sign in, register or continue as a guest with an email. Not enough stock: the order is refused and the cart stays. Voucher not valid: the reason is shown.

## UC-03 Register

Actor: Guest  
Goal: Create an account.

Main flow:

1. Enter first name, last name, email, username and password.
2. The system creates the account and sends a verification link.
3. Open the link.
4. The account is verified.

Other flows: Email or username already used: an error is shown. Link expired after 24 hours: ask for a new one.

## UC-04 Sign in

Actor: Customer, Staff, Admin  
Goal: Get access to the account.

Main flow:

1. Enter username and password.
2. The system checks them, and checks that the account is active and verified.
3. The session starts.

Other flows: Wrong username or password: one general message. Email not verified: a new link can be sent. Password forgotten: a reset link is sent by email.

## UC-05 Pay with COD

Actor: Guest, Customer  
Goal: Pay in cash when the goods arrive.

Main flow:

1. Choose COD at checkout.
2. The order is created with payment `PENDING`.
3. Staff process and send the order.
4. The buyer pays on delivery.
5. Staff set the order to `DELIVERED` and the payment becomes `PAID`.

Other flows: The buyer refuses the goods: not built ([open question](../known-limitations.md#open-question)).

## UC-06 Pay with VNPay

Actor: Guest, Customer, VNPay  
Goal: Pay online.

Main flow:

1. Choose VNPay at checkout.
2. The system creates the order and a payment link.
3. The buyer pays on the VNPay page.
4. VNPay sends the result to the server.
5. The payment becomes `PAID`, the order becomes `CONFIRMED` and an email is sent.

Other flows: Payment fails: the payment becomes `FAILED` and the order stays `PENDING`. A signed-in customer can ask for a new link from the order page. Payment arrives after the order was cancelled: the payment becomes `REFUND_PENDING`.

## UC-07 Track an order

Actor: Customer  
Goal: Know where the order is.

Main flow:

1. Open the order in the account.
2. The system shows the steps from `PENDING` to `DELIVERED` with their dates.

Other flows: Cancelled order: the status is shown. Tracking number: not shown ([FR-11](../functional-requirements.md)).

## UC-08 Review a product (Partial)

Actor: Customer  
Goal: Share an opinion about a purchased product.

Main flow:

1. Open the review form on the product page.
2. Choose 1 to 5 stars and write a text.
3. The review waits for approval.
4. The review is shown on the product page.

Current state: Steps 1 and 2 work on screen, but the form saves nothing. Steps 3 and 4 are not built.

## UC-09 Cancel an order

Actor: Customer  
Goal: Stop an order that is not shipped yet.

Main flow:

1. Open an order in `PENDING`, `CONFIRMED` or `PACKAGING`.
2. Press cancel and choose a reason.
3. The order becomes `CANCELLED`.
4. Stock and voucher use are given back.
5. An email is sent.

Other flows: Already shipped: cancellation is not offered. Paid online: the payment becomes `REFUND_PENDING`. Cancelled during packaging: staff are told to put the goods back.

## UC-10 View order history

Actor: Customer  
Goal: See all past orders.

Main flow:

1. Open the order list.
2. The newest orders come first, with code, date, products, total and status.
3. Filter by status.
4. Open an order for its details.

Other flows: No order: a message is shown.

## UC-11 Request a return

Actor: Customer, Staff, Admin  
Goal: Send goods back and get a refund.

Main flow:

1. The customer opens a `DELIVERED` order and requests a return with a reason and optional photos.
2. The order becomes `RETURN_REQUESTED`.
3. Staff approve the request and enter the refund amount.
4. The customer sends the goods back.
5. An admin pays the money back and records the refund.
6. The request becomes `COMPLETED` and the order `RETURNED`.

Other flows: More than 7 days after delivery: not possible. Rejected: the customer gets the reason and the order is `DELIVERED` again. Goods never arrive: staff cancel the approved request.
