# Module 09 — Advanced Search

## 1. Overview & Business Purpose

Enhance the storefront search experience with full-text search, faceted filtering, autocomplete suggestions, and search analytics. The current implementation performs basic API queries with client-side filter UI; this module upgrades to a dedicated search engine for faster, more relevant results and provides business insights into what customers are searching for.

## 2. Current State

### Existing code

| Asset | Path | Notes |
|-------|------|-------|
| Search results page | `src/pages/SearchResults.tsx` | Uses `useSearchParams` for query `?q=`, renders `FilterPanel` with category/brand/material/price filters, paginated product grid (12 per page). |
| Filter panel component | Inline in `SearchResults.tsx` (`FilterPanel`) | Accordion-based sidebar with checkboxes for category, brand, material and a price range slider (0–5,000,000 VND). |
| Product query hook | `src/hooks/useProductQueries.ts` | `useProducts()` accepts `search`, `categoryId`, `brandId`, `minPrice`, `maxPrice`, `material`, `sort`, `page`, `limit`. |
| Product API service | `src/services/productService.ts` | Calls `GET /api/products` with query params. |
| Backend products route | `backend/src/routes/products.ts` | Prisma `findMany` with basic `contains` filtering on `name`/`description`. |
| Search route in App | `src/App.tsx` | Route `/search` renders `SearchResults`. |

### Limitations

- Search uses Prisma `contains` (SQL `LIKE`), no relevance ranking.
- Filters resolve only the **first** matching category/brand ID — multi-select sends a single ID.
- Material filter is hardcoded to 5 values (`Gold`, `Silver`, `Rose Gold`, `Stainless Steel`, `Pearl`).
- No autocomplete, search suggestions, or recent search history.
- No search analytics (popular queries, zero-result queries).
- Keyword highlighting (`highlightKeyword`) is a simple `indexOf` match, not token-aware.

## 3. Workflow

### Search flow (target state)

1. **User types in search bar** → debounced autocomplete request to search engine → show suggestion dropdown (products, categories, recent searches).
2. **User submits search** → query sent to search engine (Meilisearch or Algolia) with filters, facets, and pagination.
3. **Search engine returns** results with relevance scores, facet counts, and highlighted snippets.
4. **Frontend renders** results with facet counts next to each filter option, highlighted matching text, and sorting options.
5. **Search analytics recorded** → query, result count, click-through product ID, timestamp stored for reporting.
6. **Admin dashboard** → view popular searches, zero-result queries, search conversion rate.

### Indexing flow

1. Product created/updated/deleted in Prisma → webhook or event triggers index sync.
2. Sync service pushes document (id, name, slug, description, shortDescription, price, discountPrice, category name, brand name, material, color, image URL) to search engine.
3. Full re-index available via admin action or scheduled job.

## 4. Data Model

### New Prisma models

```prisma
model SearchQuery {
  id          String   @id @default(cuid())
  query       String
  resultCount Int
  userId      String?
  sessionId   String?
  clickedProductId String?
  createdAt   DateTime @default(now())

  user    User?    @relation(fields: [userId], references: [id])
  product Product? @relation(fields: [clickedProductId], references: [id])

  @@index([query])
  @@index([createdAt])
}

model SearchSynonym {
  id        String   @id @default(cuid())
  words     String[] // e.g. ["necklace", "day chuyen", "pendant"]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

### No changes to Product model

Product fields are indexed as-is into the search engine. No new columns needed.

## 5. API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/search` | Public | Full-text search with filters. Query params: `q`, `categories[]`, `brands[]`, `materials[]`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`. Returns results with facet counts and highlights. |
| `GET` | `/api/search/suggest` | Public | Autocomplete suggestions. Query param: `q` (min 2 chars). Returns top 5 product suggestions + top 3 category suggestions. |
| `POST` | `/api/search/analytics` | Public | Record search event (query, resultCount, clickedProductId, sessionId). |
| `GET` | `/api/admin/search/analytics` | Admin | Aggregated search analytics: popular queries, zero-result queries, search-to-click rate. Query params: `period` (7d, 30d, 90d). |
| `POST` | `/api/admin/search/reindex` | Admin | Trigger full re-index of all products into search engine. |
| `GET` | `/api/admin/search/synonyms` | Admin | List synonym groups. |
| `POST` | `/api/admin/search/synonyms` | Admin | Create/update synonym group. |
| `DELETE` | `/api/admin/search/synonyms/:id` | Admin | Delete synonym group. |

## 6. Frontend Components

### New components

| Component | Path | Purpose |
|-----------|------|---------|
| `SearchAutocomplete` | `src/components/search/SearchAutocomplete.tsx` | Dropdown with debounced suggestions, recent searches, and category matches. Renders below the header search input. |
| `FacetedFilterPanel` | `src/components/search/FacetedFilterPanel.tsx` | Replaces current `FilterPanel`. Shows result counts per filter value (e.g., "Rings (24)"). Dynamically populated from search engine facets. |
| `SearchHighlight` | `src/components/search/SearchHighlight.tsx` | Token-aware highlight component using search engine highlight data instead of simple `indexOf`. |
| `SearchAnalyticsDashboard` | `src/components/admin/SearchAnalyticsDashboard.tsx` | Admin panel showing popular queries, zero-result queries, search trends chart. |
| `SynonymManager` | `src/components/admin/SynonymManager.tsx` | Admin CRUD for synonym groups. |

### Modified components

| Component | Path | Changes |
|-----------|------|---------|
| `SearchResults` | `src/pages/SearchResults.tsx` | Replace `useProducts` with `useSearch` hook. Use `FacetedFilterPanel`. Support multi-select category/brand IDs. Send analytics events on search and product click. |
| `Header` | `src/components/header/Header.tsx` | Integrate `SearchAutocomplete` dropdown into the search input. |

### New hooks

| Hook | Path | Purpose |
|------|------|---------|
| `useSearch` | `src/hooks/useSearch.ts` | React Query wrapper for `/api/search` with facets. |
| `useSearchSuggestions` | `src/hooks/useSearchSuggestions.ts` | Debounced autocomplete query to `/api/search/suggest`. |

## 7. Dependencies

| Dependency | Purpose | Notes |
|------------|---------|-------|
| **Meilisearch** (recommended) | Full-text search engine | Self-hosted, open-source, fast. Vietnamese language support. Alternative: Algolia (hosted, paid). |
| `meilisearch` npm package | Node.js SDK for Meilisearch | Used in backend sync service and search route. |
| Vietnamese tokenizer config | Meilisearch setting | Configure `searchableAttributes`, `filterableAttributes`, `sortableAttributes` on the products index. |

### Infrastructure

- Meilisearch instance (Docker or cloud): `MEILISEARCH_HOST`, `MEILISEARCH_API_KEY` env vars.
- Sync worker: can run as part of the Express backend (event-driven) or as a separate process for full re-index.

## 8. Priority

**Tier 2 — High Impact Enhancement**

Search is a primary product discovery path. Full-text search with facets directly improves conversion by helping customers find products faster. Search analytics provides valuable business intelligence for merchandising decisions. Depends on having a sufficient product catalog to justify the infrastructure.
