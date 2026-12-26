# Software requirements

What Linea Jewelry must do, and how much of it is built.

| | |
|---|---|
| Product | Linea Jewelry, an online jewelry shop with an admin site |
| Baseline | `main` at `d4c77be`, 25/12/2026 |
| Purpose of the project | Portfolio demo that runs on a local machine. It is not a live shop |
| Tested by | [linea-qa-portfolio](https://github.com/nthxxg/linea-qa-portfolio). `LQ-xx` is a bug and `D-xx` is a product decision recorded there |

| Page | Content |
|---|---|
| [Scope](scope.md) | What is part of the project and what is not |
| [Roles and permissions](roles.md) | Guest, customer, staff and admin |
| [Functional requirements](functional-requirements.md) | FR-01 to FR-37 with their status |
| [Messages to the customer](customer-messages.md) | Emails and account messages |
| [Business rules](business-rules.md) | BR-01 to BR-55 |
| [Non-functional requirements](non-functional-requirements.md) | Speed, accessibility and security |
| [Traceability](traceability.md) | Requirement, use case, endpoint and open bug |
| [Known limitations](known-limitations.md) | Limits without a bug number, and one open question |

## Use cases

- [Customer](use-cases/customer.md): UC-01 to UC-11
- [Staff](use-cases/staff.md): UC-12 to UC-14
- [Admin](use-cases/admin.md): UC-15 to UC-18

## Diagrams

- Use cases: [business](business-use-cases.md), [system](system-use-cases.md)
- Processes: [online order](processes/online-order.md), [delivery](processes/order-delivery.md), [return and refund](processes/return-refund.md), [purchasing](processes/purchasing.md)
- Statuses: [order](order-status.md), [return request](return-status.md)
