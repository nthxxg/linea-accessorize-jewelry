# Return request status

The statuses of a return request, and what changes them.

```mermaid
stateDiagram-v2
    [*] --> PENDING: customer sends the request
    PENDING --> APPROVED: staff approve
    PENDING --> REJECTED: staff reject
    APPROVED --> COMPLETED: refund recorded
    APPROVED --> REJECTED: approval cancelled
    REJECTED --> [*]
    COMPLETED --> [*]
```

The data model also has the value `REFUND_PROCESSING`. No code sets it.
