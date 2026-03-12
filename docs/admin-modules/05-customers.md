# Customers

**Route:** `/dashboard/customers`
**Access:** ADMIN + STAFF

## Overview

View registered customers and their order history.

## Role-based Capabilities

| Action | STAFF | ADMIN |
|--------|-------|-------|
| View customer list | ✅ | ✅ |
| View customer detail & order history | ✅ | ✅ |
| Lock / unlock account | ❌ | ✅ |
| Delete account | ❌ | ✅ |

## Features

- **Customer list** — search by name/email, paginated table with registration date and order count
- **Customer detail** — profile info, address book, full order history
- **Account lock** — Admin can lock a customer account to prevent login (e.g., fraud)

## Key Components

- Customer list page
- Customer detail drawer/page
