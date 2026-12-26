# Functional requirements

## Status values

| Status | Meaning |
|---|---|
| Implemented | The feature exists in the code and has no open bug in the bug list |
| Known bug | The feature exists, and the listed bugs are open |
| Partial | Only a part of the requirement is built |
| Not built | The requirement is valid, but there is no code for it |

"Implemented" does not mean "tested". The QA project tested 6 modules in depth: sign-in, cart, checkout, vouchers, order status and returns. The other modules were tested in part or not at all.

## Customer side

| ID | Requirement | Status | Notes |
|---|---|---|---|
| FR-01 | A visitor can register and verify the email address | Known bug | LQ-28, LQ-39, LQ-40. The registration limit is missing ([BR-07](business-rules.md)) |
| FR-02 | A user can sign in, stay signed in and sign out | Known bug | LQ-25, LQ-26, LQ-27, LQ-29. The sign-in limit differs ([BR-07](business-rules.md)) |
| FR-03 | A user can reset a forgotten password by email | Partial | It works, but the request limit and the link lifetime differ from the decision ([BR-07, BR-08](business-rules.md)) |
| FR-04 | A visitor can browse by category, search, sort, and filter by price and material | Implemented | |
| FR-05 | A visitor can see product details and choose material and size | Known bug | LQ-52, LQ-108 |
| FR-06 | A visitor can add products to a cart, change quantities and remove them | Known bug | LQ-32, LQ-36, LQ-37, LQ-38 |
| FR-07 | A guest or customer can place an order with a delivery address | Known bug | LQ-46, LQ-47, LQ-48, LQ-62, LQ-66 |
| FR-08 | A guest or customer can apply one voucher to an order | Known bug | LQ-57, LQ-63, LQ-64, LQ-72 |
| FR-09 | A buyer can pay with cash on delivery | Implemented | |
| FR-10 | A buyer can pay online with VNPay | Implemented | Not covered by QA |
| FR-11 | A customer can see the order history and follow the status of an order | Partial | The tracking number is not shown to the customer, and the admin site has no field to enter it. Also LQ-51, LQ-75, LQ-77, LQ-109 |
| FR-12 | A customer can cancel an order that is not shipped yet | Known bug | LQ-76, LQ-78, LQ-79 |
| FR-13 | A customer can review a purchased product. The review is shown after approval | Partial | The API saves reviews, but the review form does not call it: it reports success and nothing is saved. There is no approval step |
| FR-14 | A customer can request a return, with a reason and photos | Known bug | LQ-93, LQ-94, LQ-96, LQ-97. Only whole orders, see [Scope](scope.md) |
| FR-15 | A customer can manage the profile, avatar, password and up to 10 delivery addresses | Implemented | |
| FR-16 | A customer can keep a wishlist and compare products | Partial | Comparing works on its page, but no link in the shop leads to that page. The wishlist page and API exist, but no page calls the API to add a product: the heart button in the search results only changes on screen |
| FR-17 | The system informs the customer about the order | Partial | Some emails are not built. Account messages are saved, but the shop has no link to them. See [Messages to the customer](customer-messages.md) |
| FR-18 | A visitor can read information and policy pages | Known bug | LQ-41 |

## Admin side

| ID | Requirement | Status | Notes |
|---|---|---|---|
| FR-19 | Staff can create and edit products, images, materials, sizes and variants | Known bug | LQ-49, LQ-50 |
| FR-20 | An admin approves a product before it is shown in the shop | Partial | The admin site follows this rule, but the API lets staff create a product that is already `ACTIVE` (found by code review, not reproduced yet) |
| FR-21 | An admin can manage categories, and hide a category with all its products | Implemented | |
| FR-22 | Staff can find an order and move it through its steps | Partial | A delivery that the customer refuses has no status of its own ([open question](known-limitations.md#open-question)). An unpaid VNPay order can be confirmed ([BR-33](business-rules.md)). Also LQ-74, LQ-81, LQ-102 |
| FR-23 | Staff can print an invoice or a delivery note | Implemented | |
| FR-24 | Staff can assign an order to a delivery person | Not built | |
| FR-25 | Staff approve or reject a return, and an admin refunds it | Known bug | LQ-92, LQ-95, LQ-98, LQ-100, LQ-101 |
| FR-26 | An admin can follow online payments and confirm refunds | Partial | A VNPay refund is made by hand outside the system, then recorded. Payment reconciliation has an API but no page |
| FR-27 | Staff can view stock, adjust it, see its history and get low-stock alerts | Partial | The API lets staff increase stock without a goods receipt, so without the approval of an admin, and it does not validate the data (found by code review, not reproduced yet) |
| FR-28 | Staff create a goods receipt, and an admin confirms or rejects it | Implemented | Bulk import has an API but no page |
| FR-29 | An admin can manage suppliers | Partial | A duplicate tax code is not rejected |
| FR-30 | An admin can view customers and lock an account | Known bug | LQ-73 |
| FR-31 | An admin can manage staff accounts | Partial | A new staff member gets no email about the account |
| FR-32 | An admin can see reports on revenue, best sellers, products, orders and customers, and export them | Partial | Export is Excel only, not PDF |
| FR-33 | An admin can manage vouchers | Known bug | LQ-58, LQ-59 |
| FR-34 | An admin can manage home page banners | Partial | Banners are saved, but the home page does not show them |
| FR-35 | The shop can publish blog posts | Partial | The blog API exists. The blog pages show fixed sample posts and there is no page to edit posts |
| FR-36 | An admin can edit email templates and shop settings | Partial | Email templates are used. Shipping, payment and shop settings are saved but have no effect on the shop |
| FR-37 | The system records what staff and admins change | Implemented | |
