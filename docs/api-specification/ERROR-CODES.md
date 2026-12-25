# Error responses and codes

## Response format

```json
{
  "success": false,
  "message": "Thông tin đăng nhập không chính xác",
  "code": "INVALID_CREDENTIALS"
}
```

| Field | When | Meaning |
|---|---|---|
| `message` | Always | Text for the user, mostly in Vietnamese |
| `code` | Some sign-in errors | Fixed code that the frontend can check |
| `meta` | With `EMAIL_NOT_VERIFIED` | Extra data, for example the masked email address |
| `errors` | Validation errors | List of `{ field, message }`, one for each wrong field |

With `NODE_ENV=development` some errors also contain `stack` or database details.

## Error codes

| Code | HTTP status | Meaning |
|---|---|---|
| `INVALID_CREDENTIALS` | 401 | Wrong username or password |
| `ACCOUNT_DISABLED` | 403 | The account is locked |
| `EMAIL_NOT_VERIFIED` | 403 | The email address is not verified. The decided status is 401 (open bug LQ-25) |

`TOKEN_INVALID`, `TOKEN_EXPIRED` and `RATE_LIMITED` are defined in `backend/src/utils/errorCodes.ts`, but no response uses them yet. A wrong or expired token gives 401, and too many requests give 429, both without a code.

## HTTP status codes

| Status | When |
|---|---|
| 400 | Wrong input, or a business rule refuses the request, for example not enough stock |
| 401 | Not signed in, or the token is wrong or expired |
| 403 | Signed in, but the role is not allowed |
| 404 | The record does not exist, or it is hidden from the public |
| 409 | The order was changed by someone else at the same time, or a unique value already exists in the database |
| 429 | Too many requests |
| 500 | Unexpected error |
| 503 | The database has no free connection |

A duplicate email or username at registration gives 400. The decided status is 409 (open bug LQ-28).

## Database errors

`backend/src/middlewares/errorHandler.ts` turns Prisma errors into these responses:

| Prisma code | HTTP status | Cause |
|---|---|---|
| `P2002` | 409 | A unique value already exists |
| `P2003` | 400 | The record refers to something that does not exist |
| `P2025` | 404 | The record to change does not exist |
| `P2034` | 409 | Two transactions were in conflict |
| `P2024` | 503 | No free database connection |
| `P2021`, `P2022` | 500 | A table or column is missing: run the migrations |

## Upload errors

All give 400: file too large, too many files, or a wrong field name.

The message for a file that is too large always says 10 MB, also for return evidence, where the limits are 5 MB for a photo and 50 MB for a video.
