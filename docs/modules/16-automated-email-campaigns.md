# Module 16: Automated Email Campaigns

## 1. Overview & Business Purpose

Enables automated marketing emails triggered by customer behavior (abandoned cart, post-purchase follow-up, welcome series) and manual campaign creation for promotions. Integrates with an email service provider for delivery and analytics.

## 2. Current State

**Existing code:**
- `src/pages/admin/AdminMarketing.tsx` — Focuses on banner management only
- `backend/src/utils/emailTemplates.ts` — Transactional email templates (order confirmation, etc.)
- `backend/prisma/schema.prisma` — `Notification` model (in-app only, not email)
- `src/components/admin/EmailTemplateManager.tsx` — Email template editor UI (mock data)

**What's missing:**
- No campaign builder or scheduler
- No audience segmentation for campaigns
- No automated triggers (abandoned cart, welcome series)
- No email delivery tracking (open rates, click rates)
- No unsubscribe management

## 3. Workflow

```
Admin creates campaign
  └─> Select audience segment (all customers, new, inactive, etc.)
      └─> Choose/edit email template
          └─> Schedule send time (or send immediately)
              └─> Email service delivers to recipients
                  └─> Track opens, clicks, unsubscribes
                      └─> View campaign analytics in dashboard

Automated triggers:
  - Abandoned cart (1hr, 24hr, 72hr after abandonment)
  - Welcome series (immediately, day 3, day 7 after signup)
  - Post-purchase (day 3 after delivery — review request)
  - Win-back (30 days of inactivity)
```

## 4. Data Model

```prisma
model EmailCampaign {
  id            String   @id @default(cuid())
  name          String
  subject       String
  templateId    String?
  htmlContent   String   @db.Text
  audienceQuery String?  // JSON: segment filter criteria
  status        String   @default("DRAFT") // DRAFT, SCHEDULED, SENDING, SENT, CANCELLED
  scheduledAt   DateTime?
  sentAt        DateTime?
  totalSent     Int      @default(0)
  totalOpened   Int      @default(0)
  totalClicked  Int      @default(0)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@map("email_campaigns")
}

model EmailAutomation {
  id          String  @id @default(cuid())
  name        String
  trigger     String  // "ABANDONED_CART", "WELCOME", "POST_PURCHASE", "WINBACK"
  delayMinutes Int    // Delay after trigger event
  subject     String
  htmlContent String  @db.Text
  isActive    Boolean @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@map("email_automations")
}
```

## 5. API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/campaigns` | ADMIN | List campaigns |
| POST | `/campaigns` | ADMIN | Create campaign |
| PUT | `/campaigns/:id` | ADMIN | Update campaign |
| POST | `/campaigns/:id/send` | ADMIN | Send/schedule campaign |
| GET | `/campaigns/:id/stats` | ADMIN | Campaign analytics |
| GET | `/automations` | ADMIN | List automations |
| PUT | `/automations/:id` | ADMIN | Update automation config |
| POST | `/email/unsubscribe` | Public | Unsubscribe handler |

## 6. Frontend Components

- `src/pages/admin/AdminCampaigns.tsx` — Campaign list and builder
- `src/components/admin/CampaignEditor.tsx` — Email content editor with template selection
- `src/components/admin/AudienceSelector.tsx` — Segment picker
- `src/components/admin/AutomationConfig.tsx` — Trigger configuration
- Update `src/pages/admin/AdminMarketing.tsx` — Add campaigns tab alongside banners

## 7. Dependencies

- **Email service**: SendGrid, Mailgun, or Amazon SES
- **Email template engine**: MJML or React Email for responsive templates
- **Job queue**: BullMQ + Redis for scheduled sends and automation triggers
- **Tracking pixel**: For open rate tracking

## 8. Priority

**Tier 4 — Nice-to-Have.** Powerful for driving revenue but requires email service infrastructure. Start with transactional emails (Module 02) before marketing campaigns.
