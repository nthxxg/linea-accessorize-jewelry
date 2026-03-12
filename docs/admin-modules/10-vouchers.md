# Vouchers

**Route:** `/dashboard/vouchers`
**Access:** ADMIN only

## Overview

Create discount vouchers that customers apply at checkout.

## Voucher Types

| Type | Description |
|------|-------------|
| `PERCENT` | Percentage discount off the order total |
| `FIXED` | Fixed VND amount off the order total |
| `FREE_SHIPPING` | Waives shipping fee |

## Validation Rules

- **Min order value** — voucher only applies if cart total ≥ threshold
- **Usage limit** — max total redemptions; set to `null` for unlimited
- **Per-user limit** — max times a single user can redeem
- **Date range** — `validFrom` / `validTo` window

## Features

- Create / edit / deactivate vouchers
- View usage statistics (redemption count, total discount given)
