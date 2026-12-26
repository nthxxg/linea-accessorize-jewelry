# Business use cases

What each actor does in the business.

![Business use case diagram with customer, staff and admin](../diagrams/usecase-business.svg)

Source: [usecase-business.puml](../diagrams/usecase-business.puml)

The admin is the shop owner and can also do everything that staff do.

| Actor | Use case | Details |
|---|---|---|
| Customer | View products | [UC-01](use-cases/customer.md#uc-01-view-products) |
| Customer | Place an order | [UC-02](use-cases/customer.md#uc-02-place-an-order) |
| Customer | Pay with COD | [UC-05](use-cases/customer.md#uc-05-pay-with-cod) |
| Customer | Pay with VNPay | [UC-06](use-cases/customer.md#uc-06-pay-with-vnpay) |
| Customer | Track an order | [UC-07](use-cases/customer.md#uc-07-track-an-order) |
| Customer | Review a product | [UC-08](use-cases/customer.md#uc-08-review-a-product-partial) |
| Customer | Cancel an order | [UC-09](use-cases/customer.md#uc-09-cancel-an-order) |
| Customer | View order history | [UC-10](use-cases/customer.md#uc-10-view-order-history) |
| Customer, Staff | Request a return | [UC-11](use-cases/customer.md#uc-11-request-a-return) |
| Staff | Manage products | [UC-12](use-cases/staff.md#uc-12-manage-products) |
| Staff | Manage stock | [UC-13](use-cases/staff.md#uc-13-manage-stock) |
| Staff | Process orders | [UC-14](use-cases/staff.md#uc-14-process-an-order) |
| Admin | Manage suppliers | [UC-15](use-cases/admin.md#uc-15-manage-suppliers) |
| Admin | Manage staff | [UC-16](use-cases/admin.md#uc-16-manage-staff) |
| Admin | View reports | [UC-17](use-cases/admin.md#uc-17-view-reports) |
| Admin | Manage vouchers | [UC-18](use-cases/admin.md#uc-18-manage-vouchers) |

Register (UC-03) and sign in (UC-04) are functions of the software. They are in the [system use cases](system-use-cases.md).
