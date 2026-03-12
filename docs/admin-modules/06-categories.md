# Categories

**Route:** `/dashboard/categories`
**Access:** ADMIN only

## Overview

Manage the product category hierarchy used for storefront navigation and filtering.

## Features

- **Category tree** — visual tree of parent → child categories
- **Create category** — name, slug, parent category, display order, image/icon
- **Edit category** — update any field; re-parent by changing parent selection
- **Delete category** — `hasActionPermission("category:delete", role)` guards this action
- **Display order** — drag-and-drop or numeric order field controls storefront sort order

## Data Model

```
Category {
  id, name, slug, parentId?, displayOrder, imageUrl?
}
```

## Key Components

- `src/pages/admin/AdminCategories.tsx`
