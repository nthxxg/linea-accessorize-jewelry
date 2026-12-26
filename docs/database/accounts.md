# Accounts and activity

Customers, staff and admins share one table. The role decides what they can do.

| Model | Table | Purpose |
|---|---|---|
| `User` | `users` | Customer, staff or admin account. `passwordChangedAt` makes older access tokens invalid |
| `UserAddress` | `user_addresses` | Saved delivery addresses, at most 10 for each user |
| `RefreshToken` | `refresh_tokens` | Current sign-in session. A new sign-in deletes the old one |
| `PasswordResetToken` | `password_reset_tokens` | One-time link to reset a password. Only the hash of the token is saved (`tokenHash`); the old column `token` is no longer filled |
| `EmailVerificationToken` | `email_verification_tokens` | One-time link to verify an email address. Also saved as `tokenHash` |
| `Notification` | `notifications` | Message inside the account, for example a new order or low stock |
| `AuditLog` | `audit_logs` | Who changed what, and sign-in events |

```mermaid
erDiagram
    User ||--o{ UserAddress : "userId"
    User ||--o{ RefreshToken : "userId"
    User ||--o{ PasswordResetToken : "userId"
    User ||--o{ EmailVerificationToken : "userId"
    User ||--o{ Notification : "userId"
    User |o--o{ AuditLog : "userId"
    User {
        String id PK
        String email UK
        String username UK
        String passwordHash
        String firstName
        String lastName
        String phone
        String avatarUrl
        String avatarId
        Role role
        Boolean isActive
        DateTime emailVerifiedAt
        DateTime passwordChangedAt
    }
    UserAddress {
        String id PK
        String userId FK
        String recipientName
        String phone
        String province
        Int provinceCode
        String district
        Int districtCode
        String ward
        Int wardCode
        String addressDetail
        Boolean isDefault
    }
    RefreshToken {
        String id PK
        String token UK
        String userId FK
        DateTime expiresAt
    }
    PasswordResetToken {
        String id PK
        String token UK
        String tokenHash UK
        String userId FK
        DateTime expiresAt
        DateTime usedAt
    }
    EmailVerificationToken {
        String id PK
        String token UK
        String tokenHash UK
        String userId FK
        DateTime expiresAt
        DateTime usedAt
    }
    Notification {
        String id PK
        String userId FK
        NotificationType type
        String title
        String message
        String linkUrl
        Boolean isRead
    }
    AuditLog {
        String id PK
        String userId FK
        String action
        String entity
        String entityId
        String details
        String ipAddress
    }
```
