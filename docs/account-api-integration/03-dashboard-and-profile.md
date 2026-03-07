# 03 — Dashboard & Profile

**Status: DONE**

## AccountDashboard.tsx
- Removed `MOCK_USER`, `MOCK_ORDERS`, `AccountUser`, `RecentOrder` interfaces
- User data from `useAuthStore((s) => s.user)` (already fetched during hydration)
- Recent orders from `useMyOrders({ page: 1, limit: 3 })`
- `fullName` derived from `user.firstName + ' ' + user.lastName`
- `totalOrders` from `ordersData.pagination.total`
- `memberSince` from `user.createdAt`
- Wishlist hardcoded to 0 (no wishlist backend yet)
- Error toast on fetch failure

## EditProfile.tsx
- Removed `MOCK_PROFILE`
- User data from authStore
- **Split "Full Name" into "First Name" + "Last Name"** to match backend `firstName`/`lastName`
- Form schema updated: `fullName` → `firstName` + `lastName`
- Replaced `setTimeout` mock with `useUpdateProfile()` mutation
- On success: `toast.success()` + authStore updated via mutation hook
- On error: `toast.error(getErrorMessage(error))`
- Avatar: preview-only (no upload endpoint yet), noted as TODO

### Files Modified
- `src/pages/account/AccountDashboard.tsx`
- `src/pages/account/EditProfile.tsx`
