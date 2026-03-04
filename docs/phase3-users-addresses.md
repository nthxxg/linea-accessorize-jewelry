# Phase 3: Users & Addresses

## Files Created (7)
- `backend/src/validations/userValidation.ts`
- `backend/src/validations/addressValidation.ts`
- `backend/src/services/userService.ts`
- `backend/src/services/addressService.ts`
- `backend/src/controllers/userController.ts`
- `backend/src/controllers/addressController.ts`
- `backend/src/routes/userRoute.ts`

## Key Changes from backend_new
- CityModel → Dropped; addresses use inline province/district/ward in UserAddress
- RoleModel → Dropped; User.role is a Role enum (ADMIN, STAFF, CUSTOMER)
- Default address toggle uses Prisma $transaction to unset all then set one
- Admin delete is soft deactivation (isActive: false)

## Endpoints
| Method | Path | Auth | Description |
|---|---|---|---|
| PUT | /api/users/me | Authenticated | Update profile |
| PUT | /api/users/me/password | Authenticated | Change password |
| GET | /api/users/me/addresses | Authenticated | List addresses |
| POST | /api/users/me/addresses | Authenticated | Create address |
| PUT | /api/users/me/addresses/:id | Authenticated | Update address |
| DELETE | /api/users/me/addresses/:id | Authenticated | Delete address |
| PUT | /api/users/me/addresses/:id/default | Authenticated | Set default |
| GET | /api/users | ADMIN | Paginated user list |
| GET | /api/users/:id | ADMIN | User detail |
| POST | /api/users | ADMIN | Create user |
| PUT | /api/users/:id | ADMIN | Update user |
| DELETE | /api/users/:id | ADMIN | Deactivate user |
