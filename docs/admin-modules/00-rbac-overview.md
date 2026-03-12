# RBAC Overview

## Roles

| Role | Description |
|------|-------------|
| `ADMIN` | Full access to all admin modules |
| `STAFF` | Limited access: Dashboard, Products, Orders, Inventory, Customers (read-only) |

## Permission Matrix

| Module | STAFF | ADMIN |
|--------|-------|-------|
| Dashboard | ✅ | ✅ |
| Products | ✅ | ✅ |
| Orders | ✅ | ✅ |
| Inventory | ✅ | ✅ |
| Customers | ✅ (read-only) | ✅ |
| Categories | ❌ | ✅ |
| Brands | ❌ | ✅ |
| Suppliers | ❌ | ✅ |
| Staff | ❌ | ✅ |
| Vouchers | ❌ | ✅ |
| Marketing | ❌ | ✅ |
| Reports | ❌ | ✅ |
| Settings | ❌ | ✅ |
| Content | ❌ | ✅ |
| Audit Logs | ❌ | ✅ |

## Implementation

**Page-level access** is defined in `src/config/permissions.ts` via the `PAGE_ACCESS` map. Each dashboard path maps to an array of roles that may access it.

**`hasPageAccess(path, role)`** — exported function used by:
- `AdminLayout.tsx` — redirects to `/dashboard` if the current URL is not in the user's allowed set
- `SidebarNav` — filters sidebar items to only show accessible pages

**`hasActionPermission(action, role)`** — exported function for fine-grained in-page action gating (e.g. delete buttons, force-cancel).

**Role badge** — displayed in the top bar (`AdminLayout.tsx`) next to the user avatar: gold for ADMIN, blue for STAFF.

**Error boundary** — `AdminErrorBoundary` wraps `<Outlet />` so page-level crashes don't unmount the sidebar/header.

## URL Guard

In `AdminLayout.tsx`:
```tsx
useEffect(() => {
  if (role && !hasPageAccess(pathname, role)) {
    navigate("/dashboard", { replace: true });
  }
}, [pathname, role, navigate]);
```
Staff who type an admin-only URL directly are silently redirected to `/dashboard`.
