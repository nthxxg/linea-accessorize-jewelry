# Returns

| Model | Table | Purpose |
|---|---|---|
| `ReturnRequest` | `return_requests` | Request to return an order: reason, evidence, refund amount and status |
| `ReturnStatusHistory` | `return_status_history` | Every status change of a return request |

```mermaid
erDiagram
    Order ||--o{ ReturnRequest : "orderId"
    User ||--o{ ReturnRequest : "userId"
    ReturnRequest ||--o{ ReturnStatusHistory : "returnRequestId"
    User |o--o{ ReturnStatusHistory : "changedBy"
    ReturnRequest {
        String id PK
        String orderId FK
        String userId FK
        String reason
        String_list evidence
        ReturnStatus status
        String adminNotes
        Decimal refundAmount
        String refundMethod
        String processedBy
        DateTime processedAt
    }
    ReturnStatusHistory {
        String id PK
        String returnRequestId FK
        ReturnStatus fromStatus
        ReturnStatus toStatus
        String note
        String changedBy FK
    }
```
