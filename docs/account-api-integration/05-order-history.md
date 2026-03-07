# 05 — Order History

**Status: DONE**

## OrderHistory.tsx
- Removed `MOCK_ORDERS` array (12 mock orders)
- Replaced local loading/filtering/pagination with `useMyOrders()` query
- `activeTab` drives `status` param (undefined for "ALL")
- `currentPage` drives `page` param, `limit: 8`
- Server-side pagination: `totalPages` from `data.pagination.totalPages`
- `searchQuery` remains **client-side** filter (backend doesn't support order code search)
- Loading state from React Query `isLoading`
- Error toast on fetch failure
- Page resets to 1 when status tab changes

### Files Modified
- `src/pages/account/OrderHistory.tsx`
