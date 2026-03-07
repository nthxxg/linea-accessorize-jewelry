# 04 — Addresses & Password

**Status: DONE**

## ManageAddresses.tsx
- Removed `MOCK_ADDRESSES` and local `Address` interface
- Uses `UserAddress` type from `api.types.ts`
- **Fixed field mapping:** `street` → `addressDetail`, `city` → `province`
- Updated Zod schema to match backend fields
- Updated AddressDialog form fields
- Replaced local state CRUD with mutation hooks:
  - Save → `useCreateAddress()` / `useUpdateAddress()`
  - Delete → `useDeleteAddress()`
  - Set default → `useSetDefaultAddress()`
- Loading state from `useAddresses()` query with skeleton UI
- Sonner toasts: success/error on each operation
- Added loading spinner to save button

## ChangePassword.tsx
- Replaced `setTimeout` mock with `useChangePassword()` mutation
- On success: `toast.success()` → `logout()` → `navigate("/signin")`
- On error: `toast.error()` + inline server error message
- Uses `useAuthStore` logout to clear session after password change

### Files Modified
- `src/pages/account/ManageAddresses.tsx`
- `src/pages/account/ChangePassword.tsx`
