# Audit Logs

**Route:** `/dashboard/audit-logs`
**Access:** ADMIN only

## Overview

Immutable activity trail for all significant actions taken by admin and staff users. Used for compliance, debugging, and accountability.

## Logged Events

| Category | Examples |
|----------|---------|
| Auth | Login, logout, failed login attempts |
| Products | Created, updated, deleted, approved, rejected |
| Orders | Status changed, force-cancelled |
| Inventory | Stock IN/OUT/ADJUSTMENT recorded |
| Customers | Account locked/unlocked |
| Staff | Account created, role changed, locked |
| Settings | Config value changed |
| Vouchers | Created, deactivated |

## Log Entry Fields

```
id, actorId, actorRole, action, entityType, entityId, details (JSON), createdAt
```

## Features

- Filterable by actor, action type, entity type, date range
- Non-deletable — logs are append-only; no delete UI is exposed
- Paginated with oldest-first or newest-first sort
