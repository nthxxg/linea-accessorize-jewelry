# Module 17: Real-Time Chat Support

## 1. Overview & Business Purpose

Provides live chat between customers and support staff directly on the storefront. Enables real-time customer assistance for pre-purchase questions and post-purchase support, improving conversion and satisfaction.

## 2. Current State

**Existing code:**
- No WebSocket or chat infrastructure exists
- `src/pages/about/CustomerCare.tsx` — Static customer care page (contact info only)
- `backend/prisma/schema.prisma` — `Notification` model (one-way, no conversation)
- No real-time communication layer

**What's missing:**
- WebSocket server
- Chat UI (customer widget + agent dashboard)
- Conversation persistence
- Online status / typing indicators
- Chat routing and assignment

## 3. Workflow

```
Customer                      System                        Staff Agent
   |                            |                              |
   |-- Opens chat widget ------>|                              |
   |                            |-- Find available agent ----->|
   |                            |<-- Agent accepts ------------|
   |<-- Connected notification -|                              |
   |                            |                              |
   |-- Sends message ---------->|-- Forward to agent --------->|
   |                            |                              |
   |<-- Receives reply --------|<-- Agent replies ------------|
   |                            |                              |
   |-- Closes chat ------------>|-- Save transcript ---------->|
   |                            |-- Send satisfaction survey   |
```

## 4. Data Model

```prisma
model ChatConversation {
  id          String   @id @default(cuid())
  customerId  String
  customer    User     @relation("CustomerChats", fields: [customerId], references: [id])
  agentId     String?
  agent       User?    @relation("AgentChats", fields: [agentId], references: [id])
  status      String   @default("WAITING") // WAITING, ACTIVE, CLOSED
  rating      Int?     // 1-5 post-chat rating
  messages    ChatMessage[]
  createdAt   DateTime @default(now())
  closedAt    DateTime?

  @@index([customerId])
  @@index([agentId])
  @@map("chat_conversations")
}

model ChatMessage {
  id             String           @id @default(cuid())
  conversationId String
  conversation   ChatConversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  senderId       String
  sender         User             @relation(fields: [senderId], references: [id])
  content        String
  isRead         Boolean          @default(false)
  createdAt      DateTime         @default(now())

  @@map("chat_messages")
}
```

## 5. API Endpoints

### REST
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/chat/conversations` | CUSTOMER | Start new conversation |
| GET | `/chat/conversations` | STAFF / ADMIN | List conversations (queue) |
| GET | `/chat/conversations/:id` | Participant | Get conversation + messages |
| PUT | `/chat/conversations/:id/close` | STAFF / ADMIN | Close conversation |
| PUT | `/chat/conversations/:id/rate` | CUSTOMER | Rate conversation |

### WebSocket Events
| Event | Direction | Description |
|-------|-----------|-------------|
| `chat:message` | Bidirectional | Send/receive message |
| `chat:typing` | Bidirectional | Typing indicator |
| `chat:assign` | Server → Agent | New conversation assigned |
| `chat:close` | Server → Both | Conversation closed |

## 6. Frontend Components

- `src/components/chat/ChatWidget.tsx` — Floating chat bubble + panel (customer-facing)
- `src/components/chat/ChatWindow.tsx` — Message list + input
- `src/pages/admin/AdminChat.tsx` — Agent dashboard with conversation queue
- `src/components/admin/ChatPanel.tsx` — Agent chat interface
- `src/hooks/useChat.ts` — WebSocket connection + message state

## 7. Dependencies

- **Socket.IO** — WebSocket library (server + client)
- **Redis** — For pub/sub in multi-server deployments (optional initially)
- Consider third-party alternatives: Tawk.to, Crisp, Intercom (faster to integrate)

## 8. Priority

**Tier 4 — Nice-to-Have.** Significant development effort for WebSocket infrastructure. Consider a third-party widget (Tawk.to is free) as an interim solution before building custom.
