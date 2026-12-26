# Staff use cases

## UC-12 Manage products

Actor: Staff, Admin  
Goal: Keep the product list correct.

Main flow:

1. Create a product with name, category, price, images, materials and sizes.
2. Generate variants with SKU, price and stock.
3. Send the product for approval.
4. An admin approves it and it is shown in the shop.

Other flows: SKU or name already used: an error is shown. Rejected: the product goes back to `DRAFT`. Image upload fails: the product is not saved.

## UC-13 Manage stock

Actor: Staff, Admin  
Goal: Know the stock and refill it.

Main flow:

1. View stock and low-stock alerts.
2. Create a goods receipt with supplier, items, quantities and costs.
3. When the goods arrive, an admin enters the received quantities and confirms.
4. The system adds them to the stock and records the change.

Other flows: Wrong receipt: an admin rejects it with a reason. Correction after a stock count: adjust the stock by hand.

## UC-14 Process an order

Actor: Staff, Admin  
Goal: Bring an order from received to delivered.

Main flow:

1. A notification about a new order arrives.
2. Check the order and confirm it.
3. Pack it (`PACKAGING`).
4. Hand it to the delivery company (`SHIPPING`).
5. After delivery, set it to `DELIVERED`.

Other flows: Order cannot be fulfilled: an admin cancels it, up to `PACKAGING`. Online payment not received yet: the order must wait. This is not blocked today ([BR-33](../business-rules.md#payment)).
