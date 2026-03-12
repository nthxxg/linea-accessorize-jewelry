# Module 10 — SEO Management

## 1. Overview & Business Purpose

Implement comprehensive SEO optimization for the Linea Jewelry storefront, including dynamic meta tags, Open Graph tags, structured data (JSON-LD), and automated sitemap generation. Currently, all page titles and meta descriptions are hardcoded or missing entirely, which limits organic search visibility. This module enables the marketing team to manage SEO metadata per product, category, and brand, and ensures search engines can properly index and display rich results for jewelry products.

## 2. Current State

### Existing code

| Asset | Path | Notes |
|-------|------|-------|
| HTML entry | `index.html` | Static `<title>Linea Jewelry</title>` and a single hardcoded meta description. No OG tags. |
| Product page | `src/pages/ProductDetail.tsx` | Renders product data but sets no `<title>` or meta tags dynamically. |
| Category page | `src/pages/CategoryPage.tsx` | No dynamic meta tags. |
| App router | `src/App.tsx` | React Router v6 — no per-route head management. |
| Prisma schema | `backend/prisma/schema.prisma` | **No SEO fields** on Product, Category, or Brand models. |

### Limitations

- **No dynamic `<title>` or `<meta>` tags**: every page shows the same "Linea Jewelry" title in browser tabs and search results.
- **No Open Graph / Twitter Card tags**: social media shares show generic or missing previews.
- **No structured data**: Google cannot generate rich snippets (product price, availability, reviews).
- **No sitemap.xml**: search engines rely on crawling alone to discover pages.
- **No robots.txt management**: no control over crawl directives.
- **No canonical URLs**: risk of duplicate content across routes (e.g., `/product/ring-1` vs `/product/ring-1?ref=home`).

## 3. Workflow

### Meta tag rendering flow

1. Page component loads data (product, category, or static content).
2. `<SEOHead>` component receives title, description, OG image, canonical URL, and structured data props.
3. `react-helmet-async` injects `<title>`, `<meta>`, `<link rel="canonical">`, and `<script type="application/ld+json">` into `<head>`.
4. For admin-managed pages, SEO fields come from the API (Product.metaTitle, etc.). Fallbacks use product name / category name.

### Sitemap generation flow

1. Cron job or on-demand admin trigger calls sitemap generation endpoint.
2. Backend queries all published products, categories, brands, and static pages.
3. Generates `sitemap.xml` with `<loc>`, `<lastmod>`, `<changefreq>`, `<priority>`.
4. Writes to `/public/sitemap.xml` or serves dynamically at `/sitemap.xml`.
5. `robots.txt` references the sitemap URL.

### Admin SEO workflow

1. Admin edits a product → SEO section shows `metaTitle`, `metaDescription`, `ogImage` fields.
2. Live preview shows how the listing will appear in Google search results.
3. Admin saves → SEO fields persisted to database.
4. SEO audit tool highlights products/categories missing meta descriptions.

## 4. Data Model

### Modified Prisma models

```prisma
model Product {
  // ... existing fields ...
  metaTitle       String?   @db.VarChar(70)
  metaDescription String?   @db.VarChar(160)
  ogImage         String?   // URL for Open Graph image, falls back to primary product image
}

model Category {
  // ... existing fields ...
  metaTitle       String?   @db.VarChar(70)
  metaDescription String?   @db.VarChar(160)
  ogImage         String?
}

model Brand {
  // ... existing fields ...
  metaTitle       String?   @db.VarChar(70)
  metaDescription String?   @db.VarChar(160)
  ogImage         String?
}
```

### New Prisma model

```prisma
model SeoRedirect {
  id          String   @id @default(cuid())
  fromPath    String   @unique
  toPath      String
  statusCode  Int      @default(301)  // 301 permanent or 302 temporary
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([fromPath])
}
```

## 5. API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/sitemap.xml` | Public | Dynamically generated XML sitemap containing all published products, categories, brands, and static pages. |
| `GET` | `/robots.txt` | Public | Serves robots.txt with sitemap reference and crawl directives. |
| `PATCH` | `/api/admin/products/:id/seo` | Admin | Update SEO fields (metaTitle, metaDescription, ogImage) for a product. |
| `PATCH` | `/api/admin/categories/:id/seo` | Admin | Update SEO fields for a category. |
| `PATCH` | `/api/admin/brands/:id/seo` | Admin | Update SEO fields for a brand. |
| `GET` | `/api/admin/seo/audit` | Admin | Returns list of products/categories/brands missing meta descriptions, sorted by traffic importance. |
| `GET` | `/api/admin/seo/redirects` | Admin | List all URL redirects. |
| `POST` | `/api/admin/seo/redirects` | Admin | Create a URL redirect (fromPath, toPath, statusCode). |
| `DELETE` | `/api/admin/seo/redirects/:id` | Admin | Delete a redirect. |

## 6. Frontend Components

### New components

| Component | Path | Purpose |
|-----------|------|---------|
| `SEOHead` | `src/components/seo/SEOHead.tsx` | Reusable component using `react-helmet-async`. Accepts `title`, `description`, `ogImage`, `canonicalUrl`, `structuredData` props. Renders all meta/OG/Twitter/JSON-LD tags. |
| `ProductJsonLd` | `src/components/seo/ProductJsonLd.tsx` | Generates `schema.org/Product` structured data with `name`, `image`, `description`, `sku`, `offers` (price in VND, availability), `brand`. |
| `BreadcrumbJsonLd` | `src/components/seo/BreadcrumbJsonLd.tsx` | Generates `schema.org/BreadcrumbList` structured data from breadcrumb navigation. |
| `SeoFieldsEditor` | `src/components/admin/SeoFieldsEditor.tsx` | Admin form section with metaTitle (char count), metaDescription (char count), OG image upload, and Google preview snippet. |
| `SeoAuditDashboard` | `src/components/admin/SeoAuditDashboard.tsx` | Admin page listing entities missing SEO metadata, with links to edit. |
| `RedirectManager` | `src/components/admin/RedirectManager.tsx` | Admin CRUD for URL redirects with from/to path inputs and status code selector. |

### Modified components

| Component | Path | Changes |
|-----------|------|---------|
| `ProductDetail` | `src/pages/ProductDetail.tsx` | Add `<SEOHead>` with product metaTitle (fallback: product name), metaDescription (fallback: shortDescription), OG image, canonical URL. Add `<ProductJsonLd>`. |
| `CategoryPage` | `src/pages/CategoryPage.tsx` | Add `<SEOHead>` with category SEO fields. |
| `Index` (home) | `src/pages/Index.tsx` | Add `<SEOHead>` with site-level title/description and `schema.org/Organization` data. |
| `App` | `src/App.tsx` | Wrap router in `<HelmetProvider>`. |
| Admin product form | `src/components/admin/ProductForm.tsx` | Add `<SeoFieldsEditor>` section to product edit form. |

## 7. Dependencies

| Dependency | Purpose | Notes |
|------------|---------|-------|
| `react-helmet-async` | Dynamic `<head>` tag management | Lightweight, works with React 18 and concurrent mode. |
| `schema-dts` (optional) | TypeScript types for schema.org | Provides type safety for JSON-LD structured data objects. |

### No external services required

All SEO functionality is self-contained. Sitemap generation and meta tag rendering happen within the existing Express backend and React frontend.

## 8. Priority

**Tier 2 — High Impact Enhancement**

SEO is critical for organic customer acquisition. Without dynamic meta tags and structured data, the storefront is invisible to search engines beyond basic indexing. This module has no external service dependencies and can be implemented incrementally — start with `<SEOHead>` on product pages, then expand to sitemap and admin tooling.
