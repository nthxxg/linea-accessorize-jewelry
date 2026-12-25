# Software Requirements Specification: Linea Jewelry

| | |
|---|---|
| Product | Linea Jewelry, an online jewelry shop with an admin site |
| Baseline | `main` at `d4c77be`, 25/12/2026 |
| Purpose of the project | Portfolio demo that runs on a local machine. It is not a live shop |
| Tested by | [linea-qa-portfolio](https://github.com/nthxxg/linea-qa-portfolio). `LQ-xx` is a bug and `D-xx` is a product decision recorded there |

## Tóm tắt tiếng Việt

Tài liệu này mô tả website bán trang sức Linea **phải làm gì** và **hiện đã làm tới đâu**.

- **4 vai trò:** khách vãng lai, khách có tài khoản, nhân viên (STAFF), quản trị viên (ADMIN).
- **37 yêu cầu chức năng** (mục 2). Mỗi yêu cầu có trạng thái thật: đã làm, còn lỗi đã biết, làm một phần, hoặc chưa làm.
- **55 quy tắc nghiệp vụ** (mục 3): phí ship cố định 30.000 đồng, 3 loại mã giảm giá, huỷ đơn được tới lúc đóng gói, trả hàng trong 7 ngày, tiền hoàn không vượt quá số khách đã trả cho hàng hoá.
- **18 use case, 4 quy trình và 2 sơ đồ trạng thái** (mục 4 đến 6) được vẽ theo code hiện tại.
- **Bảng truy vết** (mục 8) nối yêu cầu với use case, API và bug đang mở.
- **Giới hạn đã biết** (mục 9) và **câu hỏi mở** (mục 10) là những điểm chưa làm đúng hoặc chưa chốt.

Khi code làm khác quy tắc đã chốt, tài liệu ghi quy tắc đúng kèm mã bug, không ghi lỗi thành yêu cầu.

## Contents

1. [Scope and roles](#1-scope-and-roles)
2. [Functional requirements](#2-functional-requirements)
3. [Business rules](#3-business-rules)
4. [Use cases](#4-use-cases)
5. [Business processes](#5-business-processes)
6. [State diagrams](#6-state-diagrams)
7. [Non-functional requirements](#7-non-functional-requirements)
8. [Traceability](#8-traceability)
9. [Known limitations](#9-known-limitations)
10. [Open questions](#10-open-questions)

---

## 1. Scope and roles

### 1.1 In scope

- **Storefront:** browse products, cart, checkout with or without an account, cash on delivery (COD) or VNPay, order tracking, cancellation, return requests.
- **Admin site:** products, stock, goods receipts, orders, returns, vouchers, suppliers, customers, staff, reports, settings.

### 1.2 Out of scope

- Integration with a delivery company. Staff update the delivery status by hand.
- Automatic refunds through a payment gateway. Money is sent back by hand and the system records it.
- Returning single items and exchanging a product. A return covers the whole order and always ends in a refund.
- Bank transfer at checkout. The data model has the value `BANK_TRANSFER`, but the checkout page does not offer it.

### 1.3 Roles

| Role | Who | Can do |
|---|---|---|
| Guest | Visitor without an account | Browse, use a cart, use a voucher, place an order with an email address |
| Customer | Signed-in buyer (`CUSTOMER`) | Everything a guest can do, plus order history, cancellation, returns, product comparison and saved addresses. Wishlist and account messages are only partly built (FR-16, FR-17) |
| Staff | Shop employee (`STAFF`) | Daily work: products, orders, returns, stock, goods receipts |
| Admin | Shop owner (`ADMIN`) | Everything staff can do, plus approvals, cancellation, refunds, vouchers, staff accounts, reports, settings |

### 1.4 What staff and admin may do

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
| Edit or lock a customer account | No | Yes |
| Vouchers, staff accounts, email templates, settings, banners | No | Yes |

The pages for categories, suppliers, reports and the audit log are shown to admins only. The API is less strict: staff can call it to read all four, and to create and edit categories and suppliers. Deleting is for admins only.

---

## 2. Functional requirements

**Status values**

| Status | Meaning |
|---|---|
| Implemented | The feature exists in the code and has no open bug in the bug list |
| Known bug | The feature exists, and the listed bugs are open |
| Partial | Only a part of the requirement is built |
| Not built | The requirement is valid, but there is no code for it |

"Implemented" does not mean "tested". The QA project tested 6 modules in depth: sign-in, cart, checkout, vouchers, order status and returns. The other modules were tested in part or not at all.

### 2.1 Customer side

| ID | Requirement | Status | Notes |
|---|---|---|---|
| FR-01 | A visitor can register and verify the email address | Known bug | LQ-28, LQ-39, LQ-40. The registration limit is missing (BR-07) |
| FR-02 | A user can sign in, stay signed in and sign out | Known bug | LQ-25, LQ-26, LQ-27, LQ-29. The sign-in limit differs (BR-07) |
| FR-03 | A user can reset a forgotten password by email | Partial | It works, but the request limit and the link lifetime differ from the decision (BR-07, BR-08) |
| FR-04 | A visitor can browse by category, search, sort, and filter by price and material | Implemented | |
| FR-05 | A visitor can see product details and choose material and size | Known bug | LQ-52, LQ-108 |
| FR-06 | A visitor can add products to a cart, change quantities and remove them | Known bug | LQ-32, LQ-36, LQ-37, LQ-38 |
| FR-07 | A guest or customer can place an order with a delivery address | Known bug | LQ-46, LQ-47, LQ-48, LQ-62, LQ-66 |
| FR-08 | A guest or customer can apply one voucher to an order | Known bug | LQ-57, LQ-63, LQ-64, LQ-72 |
| FR-09 | A buyer can pay with cash on delivery | Implemented | |
| FR-10 | A buyer can pay online with VNPay | Implemented | Not covered by QA |
| FR-11 | A customer can see the order history and follow the status of an order | Partial | The tracking number is not shown to the customer, and the admin site has no field to enter it. Also LQ-51, LQ-75, LQ-77, LQ-109 |
| FR-12 | A customer can cancel an order that is not shipped yet | Known bug | LQ-76, LQ-78, LQ-79 |
| FR-13 | A customer can review a purchased product. The review is shown after approval | Partial | The API saves reviews, but the "Viết đánh giá" form does not call it: the form reports success and nothing is saved. There is no approval step |
| FR-14 | A customer can request a return, with a reason and photos | Known bug | LQ-93, LQ-94, LQ-96, LQ-97. Only whole orders, see 1.2 |
| FR-15 | A customer can manage the profile, avatar, password and up to 10 delivery addresses | Implemented | |
| FR-16 | A customer can keep a wishlist and compare products | Partial | Comparing works. The wishlist page and API exist, but no page calls the API to add a product: the heart button in the search results only changes on screen |
| FR-17 | The system informs the customer about the order | Partial | Some emails are not built. Account messages are saved, but the shop has no link to them. See 2.3 |
| FR-18 | A visitor can read information and policy pages | Known bug | LQ-41 |

### 2.2 Admin side

| ID | Requirement | Status | Notes |
|---|---|---|---|
| FR-19 | Staff can create and edit products, images, materials, sizes and variants | Known bug | LQ-49, LQ-50 |
| FR-20 | An admin approves a product before it is shown in the shop | Partial | The admin site follows this rule, but the API lets staff create a product that is already `ACTIVE` (found by code review, not reproduced yet) |
| FR-21 | An admin can manage categories, and hide a category with all its products | Implemented | |
| FR-22 | Staff can find an order and move it through its steps | Partial | A delivery that the customer refuses has no status of its own (Q1). An unpaid VNPay order can be confirmed (BR-33). Also LQ-74, LQ-81, LQ-102 |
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

### 2.3 Messages to the customer (FR-17)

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

---

## 3. Business rules

When the code breaks a rule, the rule is written as decided and the open bug is given.

### 3.1 Accounts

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

### 3.2 Products and prices

| ID | Rule |
|---|---|
| BR-10 | The shop shows only products with status `ACTIVE` in an active category |
| BR-11 | The price of a variant replaces the price of the product. The sale price is set on the product and is used only when it is lower than the price of the chosen variant |
| BR-12 | A product created by staff needs the approval of an admin before it is shown |
| BR-13 | A deleted product is hidden, not erased, so past orders stay correct |
| BR-14 | The cost price is never sent to guests and customers |
| BR-15 | A category that has products or sub-categories cannot be deleted |

### 3.3 Orders and delivery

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

### 3.4 Payment

| ID | Rule |
|---|---|
| BR-28 | A COD payment becomes `PAID` when the order is delivered |
| BR-29 | A VNPay payment link is valid for 15 minutes. The customer can ask for a new link while the order is `PENDING` |
| BR-30 | A result from VNPay is accepted only through its server-to-server message (IPN), after the signature and the amount are checked. The page the customer returns to only shows the result. A payment also changes when the order is delivered or cancelled, when a refund is recorded, and when staff or an admin update it by hand through the API |
| BR-31 | A successful VNPay payment sets the payment to `PAID` and the order to `CONFIRMED` |
| BR-32 | When a paid online order is cancelled, the payment becomes `REFUND_PENDING`. An admin sends the money back and then sets it to `REFUNDED` |
| BR-33 | A VNPay order that is not paid must not be confirmed. The code differs today: neither the server nor the admin page blocks it, and delivering such an order sets its payment to `PAID` |

### 3.5 Vouchers

| ID | Rule |
|---|---|
| BR-34 | `PERCENTAGE`: subtotal x value / 100, limited by the maximum discount if there is one |
| BR-35 | `FIXED_AMOUNT`: the value, but never more than the subtotal. Delivery is still paid (D18) |
| BR-36 | `FREE_SHIPPING`: the discount equals the delivery fee |
| BR-37 | A voucher works only when it is active, inside its dates, under its total limit, and the subtotal reaches the minimum |
| BR-38 | The limit per customer applies to customers and to guests with the same email (LQ-63) |
| BR-39 | A voucher for some categories or products works only for those items (LQ-64) |
| BR-40 | The code is not case-sensitive (D19, LQ-57). Codes are unique, and the end date is after the start date |

### 3.6 Returns and refunds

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

### 3.7 Stock and purchasing

| ID | Rule |
|---|---|
| BR-50 | A goods receipt starts as `DRAFT`. An admin confirms or rejects it, and a rejection needs a reason |
| BR-51 | Stock grows by the quantity really received, entered at confirmation, not by the quantity ordered |
| BR-52 | Every stock change is recorded with its type, quantity and cause |
| BR-53 | Stock at or below the minimum level of the product (default 5) sends an alert to staff and admins |
| BR-54 | A supplier with stock transactions cannot be deleted |

### 3.8 Reviews

| ID | Rule |
|---|---|
| BR-55 | A customer reviews a product once, with 1 to 5 stars, after buying and receiving it. The review is shown after approval (FR-13 is Partial) |

---

## 4. Use cases

The 18 use cases come from the original project report and were corrected to match the code.

### Customer

#### UC-01 View products
- **Actor:** Guest, Customer
- **Goal:** Find a product and see its details.
- **Main flow:** 1. Open a category or search. 2. The system lists matching products with image, name and price. 3. Filter by price or material, or sort. 4. Open a product. 5. The system shows images, description, materials, sizes, price and stock.
- **Other flows:** No match: an empty list is shown. Out of stock: the product cannot be added to the cart. Product hidden or its category hidden: 404 page.

#### UC-02 Place an order
- **Actor:** Guest, Customer
- **Goal:** Buy the products in the cart.
- **Main flow:** 1. Add products to the cart. 2. Open checkout. 3. Enter name, phone and address, or use a saved address. 4. Optional: apply a voucher. 5. Choose COD or VNPay. 6. Check the total and confirm. 7. The system checks stock and voucher again, creates the order as `PENDING`, reduces stock and sends an email.
- **Other flows:** Not signed in: choose to sign in, register or continue as a guest with an email. Not enough stock: the order is refused and the cart stays. Voucher not valid: the reason is shown.

#### UC-03 Register
- **Actor:** Guest
- **Goal:** Create an account.
- **Main flow:** 1. Enter first name, last name, email, username and password. 2. The system creates the account and sends a verification link. 3. Open the link. 4. The account is verified.
- **Other flows:** Email or username already used: an error is shown. Link expired after 24 hours: ask for a new one.

#### UC-04 Sign in
- **Actor:** Customer, Staff, Admin
- **Goal:** Get access to the account.
- **Main flow:** 1. Enter username and password. 2. The system checks them, and checks that the account is active and verified. 3. The session starts.
- **Other flows:** Wrong username or password: one general message. Email not verified: a new link can be sent. Password forgotten: a reset link is sent by email.

#### UC-05 Pay with COD
- **Actor:** Guest, Customer
- **Goal:** Pay in cash when the goods arrive.
- **Main flow:** 1. Choose COD at checkout. 2. The order is created with payment `PENDING`. 3. Staff process and send the order. 4. The buyer pays on delivery. 5. Staff set the order to `DELIVERED` and the payment becomes `PAID`.
- **Other flows:** The buyer refuses the goods: not built (Q1).

#### UC-06 Pay with VNPay
- **Actor:** Guest, Customer, VNPay
- **Goal:** Pay online.
- **Main flow:** 1. Choose VNPay at checkout. 2. The system creates the order and a payment link. 3. The buyer pays on the VNPay page. 4. VNPay sends the result to the server. 5. The payment becomes `PAID`, the order becomes `CONFIRMED` and an email is sent.
- **Other flows:** Payment fails: the payment becomes `FAILED` and the order stays `PENDING`. A signed-in customer can ask for a new link from the order page. Payment arrives after the order was cancelled: the payment becomes `REFUND_PENDING`.

#### UC-07 Track an order
- **Actor:** Customer
- **Goal:** Know where the order is.
- **Main flow:** 1. Open the order in the account. 2. The system shows the steps from `PENDING` to `DELIVERED` with their dates.
- **Other flows:** Cancelled order: the status is shown. Tracking number: not shown (FR-11).

#### UC-08 Review a product (Partial)
- **Actor:** Customer
- **Goal:** Share an opinion about a purchased product.
- **Main flow:** 1. Open the product page and press "Viết đánh giá". 2. Choose 1 to 5 stars and write a text. 3. The review waits for approval. 4. The review is shown on the product page.
- **Current state:** Steps 1 and 2 work on screen, but the form saves nothing. Steps 3 and 4 are not built.

#### UC-09 Cancel an order
- **Actor:** Customer
- **Goal:** Stop an order that is not shipped yet.
- **Main flow:** 1. Open an order in `PENDING`, `CONFIRMED` or `PACKAGING`. 2. Press cancel and choose a reason. 3. The order becomes `CANCELLED`. 4. Stock and voucher use are given back. 5. An email is sent.
- **Other flows:** Already shipped: cancellation is not offered. Paid online: the payment becomes `REFUND_PENDING`. Cancelled during packaging: staff are told to put the goods back.

#### UC-10 View order history
- **Actor:** Customer
- **Goal:** See all past orders.
- **Main flow:** 1. Open the order list. 2. The newest orders come first, with code, date, products, total and status. 3. Filter by status. 4. Open an order for its details.
- **Other flows:** No order: a message is shown.

#### UC-11 Request a return
- **Actor:** Customer, Staff, Admin
- **Goal:** Send goods back and get a refund.
- **Main flow:** 1. The customer opens a `DELIVERED` order and requests a return with a reason and optional photos. 2. The order becomes `RETURN_REQUESTED`. 3. Staff approve the request and enter the refund amount. 4. The customer sends the goods back. 5. An admin pays the money back and records the refund. 6. The request becomes `COMPLETED` and the order `RETURNED`.
- **Other flows:** More than 7 days after delivery: not possible. Rejected: the customer gets the reason and the order is `DELIVERED` again. Goods never arrive: staff cancel the approved request.

### Staff

#### UC-12 Manage products
- **Actor:** Staff, Admin
- **Goal:** Keep the product list correct.
- **Main flow:** 1. Create a product with name, category, price, images, materials and sizes. 2. Generate variants with SKU, price and stock. 3. Send the product for approval. 4. An admin approves it and it is shown in the shop.
- **Other flows:** SKU or name already used: an error is shown. Rejected: the product goes back to `DRAFT`. Image upload fails: the product is not saved.

#### UC-13 Manage stock
- **Actor:** Staff, Admin
- **Goal:** Know the stock and refill it.
- **Main flow:** 1. View stock and low-stock alerts. 2. Create a goods receipt with supplier, items, quantities and costs. 3. When the goods arrive, an admin enters the received quantities and confirms. 4. The system adds them to the stock and records the change.
- **Other flows:** Wrong receipt: an admin rejects it with a reason. Correction after a stock count: adjust the stock by hand.

#### UC-14 Process an order
- **Actor:** Staff, Admin
- **Goal:** Bring an order from received to delivered.
- **Main flow:** 1. A notification about a new order arrives. 2. Check the order and confirm it. 3. Pack it (`PACKAGING`). 4. Hand it to the delivery company (`SHIPPING`). 5. After delivery, set it to `DELIVERED`.
- **Other flows:** Order cannot be fulfilled: an admin cancels it, up to `PACKAGING`. Online payment not received yet: the order must wait. This is not blocked today (BR-33).

### Admin

#### UC-15 Manage suppliers
- **Actor:** Admin
- **Goal:** Keep supplier data for purchasing.
- **Main flow:** 1. View the supplier list. 2. Add a supplier with name, tax code, address, phone, email and contact person. 3. Edit it, or mark it as inactive.
- **Other flows:** Supplier has stock transactions: it cannot be deleted. Duplicate tax code: should be rejected, not built.

#### UC-16 Manage staff
- **Actor:** Admin
- **Goal:** Give employees the right access.
- **Main flow:** 1. Open the staff list. 2. Create an account with name, username, email, password and role. 3. Edit, lock or unlock an account. A locked account cannot sign in.
- **Other flows:** Email or username already used: an error is shown. Email to the new staff member: not built.

#### UC-17 View reports
- **Actor:** Admin
- **Goal:** Understand how the shop is doing.
- **Main flow:** 1. Open reports. 2. Choose a period for the revenue report. 3. See revenue, orders by status, best sellers, products and customers. 4. Export to Excel.
- **Other flows:** No data: an empty state is shown. Export to PDF: not built.

#### UC-18 Manage vouchers
- **Actor:** Admin
- **Goal:** Run promotions.
- **Main flow:** 1. View the voucher list. 2. Create a voucher with code, type (percentage, fixed amount or free shipping), value, dates, limits and minimum order. 3. Edit it or switch it off.
- **Other flows:** Code already used: an error is shown. End date not after start date: an error is shown. Total limit reached: the voucher is refused at checkout.

---

## 5. Business processes

### QT1 Online order

```mermaid
flowchart TD
    A([Customer: choose product and options]) --> B{System: in stock?}
    B -- No --> B1[System: show out of stock] --> A
    B -- Yes --> C[Customer: add to cart, open checkout]
    C --> D[Customer: enter delivery details]
    D --> E{Voucher used?}
    E -- Yes --> F{System: voucher valid?}
    F -- No --> F1[System: show the reason] --> D
    F -- Yes --> G[System: total with discount]
    E -- No --> G
    G --> H[Customer: choose COD or VNPay]
    H --> I{Signed in?}
    I -- No --> J[Customer: sign in, register or continue as guest with email]
    J --> K
    I -- Yes --> K{System: stock and voucher still valid?}
    K -- No --> K1[System: refuse the order, keep the cart] --> C
    K -- Yes --> L[System: create order PENDING, reduce stock, send email, notify staff]
    L --> M{Payment method}
    M -- COD --> Z([Order waits for staff])
    M -- VNPay --> N[Customer: pay on the VNPay page]
    N --> O{VNPay: result sent to the server}
    O -- Success --> P[System: payment PAID, order CONFIRMED, send email]
    O -- Failure --> Q[System: payment FAILED, order stays PENDING]
    P --> Y([Order ready for packing])
    Q --> R([Signed-in customer can ask for a new payment link])
```

### QT2 Purchase from a supplier

```mermaid
flowchart TD
    A([Staff: check stock and low-stock alerts]) --> B{Refill needed?}
    B -- No --> Z([End])
    B -- Yes --> C[Staff: choose supplier, create goods receipt DRAFT]
    C --> D[Supplier: deliver the goods]
    D --> E[Staff: check quantity and quality]
    E --> F{Admin: accept the receipt?}
    F -- No --> G[Admin: reject with a reason, status REJECTED]
    G --> Z
    F -- Yes --> H[Admin: enter received quantities, confirm]
    H --> I[System: status CONFIRMED, add stock, record IMPORT]
    I --> Z
```

### QT3 Process and deliver an order

```mermaid
flowchart TD
    A([Staff: new order PENDING]) --> B[Staff: check items, address and payment]
    B --> C{Can the order be fulfilled?}
    C -- No --> X[Admin: cancel the order]
    X --> X1[System: status CANCELLED, stock and voucher given back, email to customer]
    X1 --> Z([End])
    C -- Yes --> D[Staff: confirm, status CONFIRMED]
    D --> E[Staff: pack the goods, status PACKAGING]
    E --> F[Staff: hand over to delivery, status SHIPPING]
    F --> G[Delivery company: deliver to the customer]
    G --> H{Delivered?}
    H -- Yes --> I[Staff: status DELIVERED]
    I --> J[System: payment PAID, email and message to customer]
    J --> Z
    H -- No --> K[Staff: contact the customer, deliver again]
    K --> G
```

An order paid with VNPay is confirmed by the system, so it starts at packing. Cancellation is possible until `PACKAGING`. What happens when the customer refuses the goods is open (Q1).

### QT4 Return and refund

```mermaid
flowchart TD
    A([Customer: open a DELIVERED order]) --> B{System: within 7 days?}
    B -- No --> B1[System: return is not possible] --> Z([End])
    B -- Yes --> C[Customer: send reason and optional photos]
    C --> D[System: request PENDING, order RETURN_REQUESTED, notify staff]
    D --> E{Staff: accept?}
    E -- No --> F[Staff: reject with a reason]
    F --> F1[System: request REJECTED, order DELIVERED, email with the reason]
    F1 --> Z
    E -- Yes --> G[Staff: approve and enter the refund amount]
    G --> H[System: request APPROVED, email to customer]
    H --> I{Goods received?}
    I -- No --> J[Staff: cancel the approved request]
    J --> F1
    I -- Yes --> K[Admin: send the money back, record the refund]
    K --> L[System: request COMPLETED, order RETURNED, payment REFUNDED, email]
    L --> M{Goods in good condition?}
    M -- Yes --> N[System: put the goods back in stock] --> Z
    M -- No --> O[Keep the goods out of stock] --> Z
```

Two steps show the decided rule, not the current behaviour: the system also lets staff refund (LQ-100), and it puts all goods back in stock without asking about their condition (LQ-92).

---

## 6. State diagrams

### 6.1 Order

```mermaid
stateDiagram-v2
    [*] --> PENDING: order placed
    PENDING --> CONFIRMED: staff confirm or payment received
    CONFIRMED --> PACKAGING: staff
    PACKAGING --> SHIPPING: staff
    SHIPPING --> DELIVERED: staff
    PENDING --> CANCELLED: customer or admin
    CONFIRMED --> CANCELLED: customer or admin
    PACKAGING --> CANCELLED: customer or admin
    DELIVERED --> RETURN_REQUESTED: customer, within 7 days
    RETURN_REQUESTED --> DELIVERED: return rejected or cancelled
    RETURN_REQUESTED --> RETURNED: refund recorded
    CANCELLED --> [*]
    RETURNED --> [*]
```

`DELIVERED` is the normal end of an order. It changes only if the customer requests a return.

### 6.2 Return request

```mermaid
stateDiagram-v2
    [*] --> PENDING: customer sends the request
    PENDING --> APPROVED: staff approve
    PENDING --> REJECTED: staff reject
    APPROVED --> COMPLETED: refund recorded
    APPROVED --> REJECTED: approval cancelled
    REJECTED --> [*]
    COMPLETED --> [*]
```

The data model also has the value `REFUND_PROCESSING`. No code sets it.

---

## 7. Non-functional requirements

### 7.1 Measured targets

Measured on 25/12/2026 on one local machine with 8 products. Source: performance report in the QA repository.

| ID | Requirement | Target | Measured | Result |
|---|---|---|---|---|
| NFR-01 | The product list API is fast with 10 virtual users | p95 below 500 ms | 14.5 to 15.6 ms | Met |
| NFR-02 | The product list API is stable under the same load | Below 1% failed requests | 0 of 1,800 | Met |
| NFR-03 | The main content appears quickly on mobile (LCP) | At most 2.5 s | 47.3 s home, 11.8 s list, 11.5 s detail | Not met, LQ-104 |
| NFR-04 | The layout does not jump while loading (CLS) | At most 0.1 | 0 on 3 pages | Met |
| NFR-05 | The page is not blocked while loading (TBT) | At most 200 ms | 23 to 35 ms | Met |
| NFR-06 | Pages are accessible (Lighthouse score) | At least 90 | 91 home, 86 list, 83 detail | Not met, LQ-105, LQ-106 |
| NFR-07 | A product can be added to the cart with the keyboard only | Possible | Possible | Met |

### 7.2 Built into the code, checked by reading

| ID | Requirement | How |
|---|---|---|
| NFR-08 | Passwords are not readable in the database | bcrypt hash |
| NFR-09 | Scripts on the page cannot read the refresh token | HTTP-only cookie |
| NFR-10 | Reset and verification tokens are not readable in the database | Only a hash is saved |
| NFR-11 | Guessing passwords and flooding emails is limited | Rate limits on sign-in and on emails. The numbers differ from the decision, and registration has no limit (BR-07) |
| NFR-12 | Every admin API checks the role on the server | Middleware on the route |
| NFR-13 | An order is saved completely or not at all | Database transaction |
| NFR-14 | Stock cannot become negative | Check constraint in the database |
| NFR-15 | The user interface is in Vietnamese | Exceptions: LQ-32, LQ-77 |

### 7.3 Not measured

Behaviour under heavy load, availability, backup and recovery, and support for different browsers. There are no targets for these because the app runs only as a local demo.

---

## 8. Traceability

Every endpoint in `backend/src` belongs to one requirement. "UC -" means that the requirement is not part of the 18 use cases.

| FR | UC | Endpoints | Open bugs |
|---|---|---|---|
| FR-01 | UC-03 | `POST /api/auth/signup`<br>`POST /api/auth/verify-email`<br>`POST /api/auth/resend-verification`<br>`POST /api/auth/resend-verification-by-email` | LQ-28, LQ-39, LQ-40 |
| FR-02 | UC-04 | `POST /api/auth/signin`<br>`POST /api/auth/logout`<br>`POST /api/auth/refresh-token`<br>`GET /api/auth/me` | LQ-25, LQ-26, LQ-27, LQ-29 |
| FR-03 | UC-04 | `POST /api/auth/forgot-password`<br>`POST /api/auth/reset-password` | |
| FR-04 | UC-01 | `GET /api/products`<br>`GET /api/products/autocomplete`<br>`GET /api/materials/distinct` | |
| FR-05 | UC-01 | `GET /api/products/slug/:slug`<br>`GET /api/products/by-id/:id`<br>`GET /api/products/related/:slug`<br>`GET /api/products/:productId/variants`<br>`GET /api/materials`<br>`GET /api/sizes` | LQ-52, LQ-108 |
| FR-06 | UC-02 | `GET, POST, DELETE /api/cart`<br>`PUT, DELETE /api/cart/:productId` | LQ-32, LQ-36, LQ-37, LQ-38 |
| FR-07 | UC-02 | `POST /api/orders` | LQ-46, LQ-47, LQ-48, LQ-62, LQ-66 |
| FR-08 | UC-02 | `GET /api/vouchers/public`<br>`POST /api/vouchers/validate` | LQ-57, LQ-63, LQ-64, LQ-72 |
| FR-09 | UC-05 | `PUT /api/payments/:orderId/manual` | |
| FR-10 | UC-06 | `POST /api/payments/vnpay/create-url`<br>`GET /api/payments/vnpay/ipn`<br>`GET /api/payments/vnpay/callback`<br>`GET /api/payments/vnpay/verify-return` | |
| FR-11 | UC-07, UC-10 | `GET /api/orders/me`<br>`GET /api/orders/me/:id` | LQ-51, LQ-75, LQ-77, LQ-109 |
| FR-12 | UC-09 | `PUT /api/orders/me/:id/cancel` | LQ-76, LQ-78, LQ-79 |
| FR-13 | UC-08 | `GET, POST /api/reviews`<br>`GET /api/reviews/product/:productId`<br>`PUT, DELETE /api/reviews/:id`<br>`POST /api/reviews/:id/report`<br>`PUT /api/reviews/:id/dismiss-report` | |
| FR-14 | UC-11 | `POST /api/orders/me/:id/return`<br>`GET /api/returns/upload-signature`<br>`POST /api/returns/upload-evidence` | LQ-93, LQ-94, LQ-96, LQ-97 |
| FR-15 | - | `PUT /api/users/me`<br>`PUT /api/users/me/password`<br>`POST /api/users/me/uploadAvatar`<br>`GET, POST /api/users/me/addresses`<br>`PUT, DELETE /api/users/me/addresses/:id`<br>`PUT /api/users/me/addresses/:id/default` | |
| FR-16 | - | `GET /api/wishlist`<br>`POST, DELETE /api/wishlist/:productId` | |
| FR-17 | - | `GET /api/notifications`<br>`PUT /api/notifications/:id/read`<br>`PUT /api/notifications/read-all`<br>`DELETE /api/notifications/:id` | LQ-76, LQ-81, LQ-95 |
| FR-18 | - | No API, fixed pages | LQ-41 |
| FR-19 | UC-12 | `GET /api/products/admin`<br>`POST /api/products`<br>`GET, PUT, DELETE /api/products/:id`<br>`POST /api/products/images/upload`<br>`DELETE /api/products/images`<br>`GET /api/products/:productId/variants/admin`<br>`POST /api/products/:productId/variants/generate`<br>`DELETE /api/products/:productId/variants/bulk`<br>`PUT, DELETE /api/products/:productId/variants/:variantId`<br>`POST /api/materials`<br>`GET, PUT, DELETE /api/materials/:id`<br>`POST /api/sizes`<br>`GET, PUT, DELETE /api/sizes/:id` | LQ-49, LQ-50 |
| FR-20 | UC-12 | `PATCH /api/products/bulk-status` | |
| FR-21 | - | `GET, POST /api/categories`<br>`GET /api/categories/tree`<br>`GET, PUT, DELETE /api/categories/:id` | |
| FR-22 | UC-14 | `GET /api/orders`<br>`GET /api/orders/:id`<br>`PUT /api/orders/:id/status`<br>`PUT /api/orders/:id/cancel` | LQ-74, LQ-81, LQ-102 |
| FR-23 | UC-14 | Uses `GET /api/orders/:id` | |
| FR-24 | - | Not built | |
| FR-25 | UC-11 | `GET /api/returns`<br>`GET /api/returns/:id`<br>`PUT /api/returns/:id/approve`<br>`PUT /api/returns/:id/reject`<br>`PUT /api/returns/:id/cancel`<br>`POST /api/returns/:id/refund` | LQ-92, LQ-95, LQ-98, LQ-100, LQ-101 |
| FR-26 | UC-06, UC-09 | `GET /api/vnpay-logs`<br>`GET /api/payments/reconcile`<br>`PUT /api/payments/:orderId/confirm-refund` | |
| FR-27 | UC-13 | `GET, POST /api/inventory`<br>`GET /api/inventory/stats`<br>`GET /api/inventory/transactions`<br>`GET /api/inventory/low-stock` | |
| FR-28 | UC-13 | `GET, POST /api/grn`<br>`GET, PUT, DELETE /api/grn/:id`<br>`PUT /api/grn/:id/confirm`<br>`PUT /api/grn/:id/reject`<br>`POST /api/grn/bulk-import` | |
| FR-29 | UC-15 | `GET, POST /api/suppliers`<br>`GET, PUT, DELETE /api/suppliers/:id` | |
| FR-30 | - | `GET /api/users`<br>`GET, PUT, DELETE /api/users/:id`<br>`GET /api/users/:id/analytics` | LQ-73 |
| FR-31 | UC-16 | `POST /api/users`, and the endpoints of FR-30 | |
| FR-32 | UC-17 | `GET /api/reports/dashboard`<br>`GET /api/reports/revenue`<br>`GET /api/reports/revenue-comparison`<br>`GET /api/reports/revenue-by-category`<br>`GET /api/reports/orders-by-status`<br>`GET /api/reports/products-by-status`<br>`GET /api/reports/products-by-category`<br>`GET /api/reports/top-selling`<br>`GET /api/reports/customer-analytics`<br>`GET /api/reports/export` | |
| FR-33 | UC-18 | `GET, POST /api/vouchers`<br>`GET, PUT, DELETE /api/vouchers/:id` | LQ-58, LQ-59 |
| FR-34 | - | `GET, POST /api/banners`<br>`GET /api/banners/all`<br>`PUT, DELETE /api/banners/:id` | |
| FR-35 | - | `GET, POST /api/blog`<br>`GET /api/blog/slug/:slug`<br>`GET /api/blog/admin`<br>`GET /api/blog/admin/:id`<br>`PUT, DELETE /api/blog/:id` | |
| FR-36 | - | `GET /api/email-templates`<br>`GET, PUT /api/email-templates/:slug`<br>`GET /api/settings`<br>`GET, PUT, DELETE /api/settings/:key` | |
| FR-37 | - | `GET /api/audit-logs` | |
| System | - | `GET /api/health`<br>`GET /api/openapi.json` | |

Open bugs about quality, not about one feature: LQ-104 (NFR-03), LQ-105 and LQ-106 (NFR-06).

---

## 9. Known limitations

These points were found by code review, not reproduced yet. They have no bug number.

| Area | Limitation |
|---|---|
| Reviews (FR-13) | The API accepts a review from a customer who never bought the product. It only marks the review as not verified |
| Staff accounts (FR-31) | An admin can lock their own account |
| Goods receipts (FR-28) | An inactive supplier is still offered when a goods receipt is created |
| Settings (FR-36) | "Test connection" for the payment gateway always reports success after 2 seconds. It does not contact the gateway |

See also FR-20 and FR-27. Parts that are missing or have known bugs are listed in section 2.

---

## 10. Open questions

| ID | Question | Today |
|---|---|---|
| Q1 | What is the status of an order that the customer refuses at the door? The original requirement says `RETURNED`, with no refund | `SHIPPING` can only become `DELIVERED` |
