# Content and settings

These tables have no foreign keys, except the author of a blog post.

| Model | Table | Purpose |
|---|---|---|
| `Banner` | `banners` | Home page banner. Managed by admins but not shown in the shop yet |
| `BlogPost` | `blog_posts` | Blog post. The API exists, but the blog pages show fixed sample posts |
| `EmailTemplate` | `email_templates` | Subject and text of the emails that the system sends |
| `SystemSetting` | `system_settings` | Settings saved as key and value |

```mermaid
erDiagram
    User ||--o{ BlogPost : "authorId"
    Banner {
        String id PK
        String title
        String imageUrl
        String linkUrl
        Int displayOrder
        Boolean isActive
        DateTime startDate
        DateTime endDate
    }
    BlogPost {
        String id PK
        String title
        String slug UK
        String excerpt
        String content
        String coverImage
        String category
        String authorId FK
        BlogPostStatus status
        DateTime publishedAt
    }
    EmailTemplate {
        String id PK
        String name
        String slug UK
        String triggerEvent
        String subject
        String body
        Boolean isActive
    }
    SystemSetting {
        String id PK
        String key UK
        String value
    }
```
