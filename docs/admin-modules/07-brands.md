# Brands

**Route:** `/dashboard/brands`
**Access:** ADMIN only

## Overview

Manage jewelry brands sold in the store.

## Features

- **Brand list** — name, logo thumbnail, product count
- **Create brand** — name, slug, logo upload, description
- **Edit brand** — update any field
- **Delete brand** — `hasActionPermission("brand:delete", role)` required; blocked if brand has active products

## Key Components

- `src/pages/admin/AdminBrands.tsx`
