# 02 — Service Layer

**Status: DONE**

## Changes Made

### New Services

**`src/services/userService.ts`**
- `updateProfile({ firstName, lastName, phone })` → `PUT /api/users/me`
- `changePassword(currentPassword, newPassword)` → `PUT /api/users/me/password`

**`src/services/addressService.ts`**
- `getAddresses()` → `GET /api/users/me/addresses`
- `createAddress(payload)` → `POST /api/users/me/addresses`
- `updateAddress(id, payload)` → `PUT /api/users/me/addresses/:id`
- `deleteAddress(id)` → `DELETE /api/users/me/addresses/:id`
- `setDefaultAddress(id)` → `PUT /api/users/me/addresses/:id/default`

### Fixed `src/services/orderService.ts`
- `getMyOrders`: `/orders` → `/orders/me`
- `getOrder`: `/orders/${id}` → `/orders/me/${id}`
- `cancelOrder`: `POST /orders/${id}/cancel` → `PUT /orders/me/${id}/cancel`

### React Query Hooks — `src/hooks/useAccountQueries.ts`
- `useAddresses()` — query for address list
- `useCreateAddress()`, `useUpdateAddress()`, `useDeleteAddress()`, `useSetDefaultAddress()` — mutations with cache invalidation
- `useUpdateProfile()` — mutation that syncs authStore
- `useChangePassword()` — mutation
- `useMyOrders(params)` — query with pagination/status params

### Files Created
- `src/services/userService.ts`
- `src/services/addressService.ts`
- `src/hooks/useAccountQueries.ts`

### Files Modified
- `src/services/orderService.ts`
