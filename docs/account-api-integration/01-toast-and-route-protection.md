# 01 — Toast Migration & Route Protection

**Status: DONE**

## Changes Made

### Toast Migration (ManageAddresses, ChangePassword)
- Replaced `import { toast } from "@/hooks/use-toast"` with `import { toast } from "sonner"`
- Converted all `toast({ title, description, className })` calls to `toast.success(title, { description })`
- Removed unused `className` overrides (sonner handles styling)

### AccountSidebar — Vietnamese to English
- `"Đang đăng xuất..."` → `"Signing out..."`
- `"Đăng xuất thành công"` → `"Signed out successfully"`
- `"Đăng xuất thất bại"` → `"Sign out failed. Please try again."`

### ProtectedRoute Component
- Created `src/components/auth/ProtectedRoute.tsx`
- Mirrors GuestRoute pattern but inverted: redirects to `/signin` if not authenticated
- Wrapped all `/account` routes in App.tsx with `<ProtectedRoute />`

### Files Modified
- `src/pages/account/ManageAddresses.tsx`
- `src/pages/account/ChangePassword.tsx`
- `src/components/account/AccountSidebar.tsx`
- `src/App.tsx`

### Files Created
- `src/components/auth/ProtectedRoute.tsx`
