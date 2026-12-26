# Sign-in and session

| Token | Lifetime | Where |
|---|---|---|
| Access token (JWT) | 15 minutes | `localStorage`, sent in the `Authorization` header |
| Refresh token (JWT) | 7 days | HTTP-only cookie, and a row in the database |

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Backend
    participant D as Database
    B->>A: POST /auth/signin
    A->>D: check user, delete old refresh tokens, save a new one
    A-->>B: access token, and refresh token as a cookie
    B->>A: request with the access token
    A-->>B: data
    Note over B: less than 60 seconds left, or a 401 response
    B->>A: POST /auth/refresh-token with the cookie
    A->>D: delete the used refresh token, save a new one
    A-->>B: new access token and new cookie
```

- An account has one session. A new sign-in deletes the old refresh token, so the other device is signed out when its access token ends.
- After a password change or reset, all refresh tokens are deleted and `passwordChangedAt` makes older access tokens invalid at once.
- Tokens to reset a password or verify an email are saved only as a hash. Refresh tokens are saved without a hash.
- A guest can order with an email address. When a user with the same email signs in, these orders are added to the account.
