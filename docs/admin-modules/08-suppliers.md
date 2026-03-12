# Suppliers

**Route:** `/dashboard/suppliers`
**Access:** ADMIN only

## Overview

Maintain supplier / vendor records used when recording inventory IN transactions.

## Features

- **Supplier list** — name, contact person, phone, email
- **Create supplier** — full contact info form
- **Edit supplier** — update any field
- **Delete supplier** — `hasActionPermission("supplier:delete", role)` required

## Key Components

- `src/pages/admin/AdminSuppliers.tsx`
