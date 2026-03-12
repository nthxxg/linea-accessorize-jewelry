# Module 13: Internationalization (i18n) & Multi-Language

## 1. Overview & Business Purpose

Adds Vietnamese + English language support to the storefront and admin dashboard. Enables language switching without code changes and supports future locale additions.

## 2. Current State

**Existing code:**
- All UI strings are hardcoded English across all components
- `src/pages/admin/AdminSuppliers.tsx` — Some Vietnamese strings ("Xóa", "Chỉnh sửa") mixed in
- No i18n library installed
- No translation files or language context

**What's missing:**
- i18n framework integration
- Translation files (en, vi)
- Language switcher UI
- RTL support (not needed for vi/en, but good architecture)
- Translated product content (names, descriptions)

## 3. Workflow

```
Setup i18n library (react-i18next)
  └─> Extract all hardcoded strings to translation keys
      └─> Create en.json and vi.json translation files
          └─> Add language switcher to header
              └─> Persist language preference (localStorage)
                  └─> Optional: translated product content via CMS fields
```

## 4. Data Model

No new Prisma models needed for UI translations (file-based).

For product content translation (optional future enhancement):
```prisma
model ProductTranslation {
  id               String  @id @default(cuid())
  productId        String
  product          Product @relation(fields: [productId], references: [id], onDelete: Cascade)
  locale           String  // "en", "vi"
  name             String
  description      String?
  shortDescription String?

  @@unique([productId, locale])
  @@map("product_translations")
}
```

## 5. API Endpoints

No new API endpoints needed for UI translations.

For content translations:
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/products/:id/translations` | Public | Get translations |
| PUT | `/products/:id/translations/:locale` | STAFF / ADMIN | Update translation |

## 6. Frontend Components

- Install `react-i18next` + `i18next`
- `src/i18n/` — Configuration and translation JSON files
- `src/components/LanguageSwitcher.tsx` — Language toggle (header)
- Update all components to use `useTranslation()` hook

## 7. Dependencies

- `react-i18next` — React bindings for i18next
- `i18next` — Core i18n framework
- `i18next-browser-languagedetector` — Auto-detect browser language

## 8. Priority

**Tier 4 — Nice-to-Have.** The primary market is Vietnam; most users are comfortable with English UI for a luxury brand. Becomes important if targeting international customers.
