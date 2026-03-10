# Conventional Commits Guide

A quick-start guide for writing consistent, meaningful commit messages in the Linea Jewelry project.

## What are conventional commits?

Conventional Commits is a specification for writing standardized commit messages. Each message follows a structured format that makes it easy to:

- Understand what changed at a glance
- Generate changelogs automatically
- Trigger CI/CD pipelines based on commit type
- Navigate project history efficiently

## Format

```
<type>(<scope>): <description>

[optional body]

[optional footer(s)]
```

### Rules

| Part          | Required? | Rules                                                    |
|---------------|-----------|----------------------------------------------------------|
| `type`        | Yes       | Lowercase. One of the standard types below.              |
| `scope`       | No        | Lowercase, in parentheses. Describes the area affected.  |
| `description` | Yes       | Lowercase start, imperative mood, no period at the end.  |
| body          | No        | Separated from description by a blank line. Wrap at 72 characters. |
| footer        | No        | Separated from body by a blank line. Used for breaking changes or issue references. |

## Standard types

| Type       | When to use                                              |
|------------|----------------------------------------------------------|
| `feat`     | A new feature or capability                              |
| `fix`      | A bug fix                                                |
| `docs`     | Documentation only (README, guides, comments)            |
| `style`    | Formatting, whitespace, semicolons (no logic change)     |
| `refactor` | Code restructuring that doesn't add features or fix bugs |
| `perf`     | Performance improvement                                  |
| `test`     | Adding or updating tests                                 |
| `build`    | Build system or dependencies (npm, Vite, Prisma)         |
| `ci`       | CI/CD configuration (GitHub Actions, deployment)         |
| `chore`    | Maintenance tasks (tooling, config, cleanup)             |
| `revert`   | Reverting a previous commit                              |

### Choosing between types

- Changed behavior for the user? `feat` or `fix`.
- Changed code structure but not behavior? `refactor`.
- Only touched `.md` files or inline comments? `docs`.
- Updated `package.json` deps without code changes? `build`.

## Scopes for this project

Use these scopes to indicate which part of the codebase is affected:

| Scope      | Covers                                                   |
|------------|----------------------------------------------------------|
| `frontend` | React pages, components, services, stores                |
| `backend`  | Express controllers, routes, middlewares, services       |
| `prisma`   | Schema changes, migrations                               |
| `auth`     | Authentication/authorization (spans frontend + backend)  |
| `ui`       | shadcn/ui components, layout, styling                    |
| `cart`     | Cart and checkout functionality                          |
| `docs`     | Documentation (can also omit scope for `docs:` type)     |

You can omit the scope when the change is broad or the type already implies it (e.g., `docs: add contributing guide`).

## Examples from this project

### Simple feature
```
feat(backend): add SMTP email verification and password reset
```

### Feature with body
```
feat(frontend): add email verification and password reset flow

- Add VerifyEmail page and register /verify-email route
- Update reset password form with two-phase token-based flow
- Add verifyEmail and resetPassword API calls to authService
```

### Refactor
```
refactor(ui): replace confirm timer with AlertDialog for address delete
```

### Bug fix
```
fix(cart): prevent duplicate items when adding same product twice
```

### Documentation
```
docs: add project documentation

- SMTP email implementation guide
- Database design reference
- Account API integration docs
```

### Build / dependencies
```
build(backend): add nodemailer and rate-limiter-flexible packages
```

### Breaking change (footer)
```
feat(backend): change auth token format to JWT v2

BREAKING CHANGE: existing session tokens are invalidated; users must
log in again after deployment.
```

## Issue & PR references with `#`

### What `#` means

When you write `#123` in a commit message, GitHub automatically links it to **issue or pull request number 123** in the same repository. This creates a bidirectional connection — the issue/PR timeline shows a backlink to your commit, making it easy to trace why a change was made.

### Keywords that auto-close issues

Certain keywords placed before a `#` reference will **automatically close the issue** when the commit is merged into the default branch:

| Keyword        | Effect                                              |
|----------------|-----------------------------------------------------|
| `Closes #123`  | Closes issue #123 when commit merges to default branch |
| `Fixes #123`   | Same as Closes                                      |
| `Resolves #123`| Same as Closes                                      |

- Place these in the **footer** (after a blank line) or in the **body/description**
- Multiple references: `Closes #12, #15, #20`
- Cross-repo references: `Fixes org/repo#45`

### Best practices

- Use the **footer** for formal closes: `Closes #42`
- Use inline `#42` in the body for "related to" without auto-closing
- **Always reference the issue when one exists** — it ties code changes to the decisions and discussions that motivated them
- If there's no issue, you don't need to create one just for the reference

### Examples with `#` references

```
feat(backend): add supplier CRUD endpoints

- Create supplier controller, service, route, validation
- Add supplier management to admin panel

Closes #34
```

```
fix(cart): prevent duplicate items on re-add

Fixes #18
```

```
refactor(frontend): replace toast system with sonner

Migrate all toast calls from custom hook to sonner API.
Related to #27 (UI consistency improvements).

Closes #31
```

## Common mistakes

| Mistake                                  | Fix                                            |
|------------------------------------------|-------------------------------------------------|
| `feat: Updated the login page`           | Use imperative mood: `feat: update login page`  |
| `Fix bug.`                               | Include type and scope: `fix(auth): resolve token expiry check` |
| `feat(backend): Add email service, also fix rate limiter and update docs` | Split into separate commits, one concern each |
| `FEAT(Backend): Add email service`       | Use lowercase: `feat(backend): add email service` |
| `feat(backend): add email service.`      | No period at the end of the description        |
| Committing everything in one giant commit | Group by feature/concern into focused commits  |

## Quick-reference cheat sheet

```bash
# New feature
git commit -m "feat(frontend): add product search with filters"

# Bug fix
git commit -m "fix(cart): correct quantity calculation on item update"

# Refactor
git commit -m "refactor(backend): extract token validation into middleware"

# Documentation
git commit -m "docs: add API endpoint reference for orders"

# Style (no logic change)
git commit -m "style(frontend): fix indentation in checkout components"

# Performance
git commit -m "perf(frontend): lazy-load product images below the fold"

# Tests
git commit -m "test(backend): add unit tests for email service"

# Build / deps
git commit -m "build(backend): upgrade prisma to v6.5"

# Multi-line commit (use heredoc in terminal)
git commit -m "$(cat <<'EOF'
feat(backend): add order status webhook handler

- Listen for payment provider webhooks
- Update order status in database
- Send confirmation email to customer

Closes #42
EOF
)"
```

## Suggested commits for current changes

A real-world exercise: the current `git status` has a large batch of uncommitted changes. Here's how to group them into focused, well-structured conventional commits instead of one giant commit.

### 1. `feat(backend): add supplier management module`
```
backend/src/controllers/supplierController.ts
backend/src/services/supplierService.ts
backend/src/routes/supplierRoute.ts
backend/src/validations/supplierValidation.ts
```

### 2. `feat(backend): add audit log tracking system`
```
backend/src/controllers/auditLogController.ts
backend/src/services/auditLogService.ts
backend/src/routes/auditLogRoute.ts
```

### 3. `feat(backend): add file upload middleware with Cloudinary`
```
backend/src/middlewares/upload.ts
backend/.env.example              # new Cloudinary env vars
```

### 4. `feat(backend): add avatar support to user profile`
```
backend/src/controllers/userController.ts
backend/src/services/userService.ts
backend/src/routes/userRoute.ts
backend/prisma/schema.prisma
backend/prisma/migrations/20260310131324_add_avatar_id/
```

### 5. `build(backend): add prisma seed config and cloudinary dependencies`
```
backend/package.json
backend/package-lock.json
```

### 6. `refactor(frontend): replace toast system with sonner`
```
# Deleted (old toast system)
src/components/ui/toast.tsx
src/components/ui/toaster.tsx
src/components/ui/use-toast.ts
src/hooks/use-toast.ts

# Modified (updated imports to use sonner)
src/pages/Checkout.tsx
src/pages/Wishlist.tsx
src/pages/ProductDetail.tsx
src/components/product/ReportReviewDialog.tsx
... (all files that previously imported the old toast hook)
```

### 7. `feat(frontend): add service layer and React Query hooks`
```
# New services
src/services/adminService.ts
src/services/cartService.ts
src/services/notificationService.ts
src/services/reviewService.ts
src/services/wishlistService.ts

# New hooks
src/hooks/useAdminQueries.ts
src/hooks/useCartSync.ts
src/hooks/useNotificationQueries.ts
src/hooks/useProductQueries.ts
src/hooks/useReviewQueries.ts
src/hooks/useWishlistQueries.ts

# New store
src/stores/userStore.ts
```

### 8. `feat(frontend): connect admin pages to real API`
```
src/pages/admin/AdminAuditLogs.tsx
src/pages/admin/AdminBrands.tsx
src/pages/admin/AdminCategories.tsx
src/pages/admin/AdminContent.tsx
src/pages/admin/AdminCustomers.tsx
src/pages/admin/AdminDashboard.tsx
src/pages/admin/AdminInventory.tsx
src/pages/admin/AdminMarketing.tsx
src/pages/admin/AdminOrders.tsx
src/pages/admin/AdminProducts.tsx
src/pages/admin/AdminReports.tsx
src/pages/admin/AdminStaff.tsx
src/pages/admin/AdminSuppliers.tsx
src/pages/admin/AdminSystemSettings.tsx
src/pages/admin/AdminVouchers.tsx
```

### 9. `feat(frontend): connect storefront pages to real API`
```
# Pages
src/App.tsx
src/pages/Index.tsx
src/pages/Category.tsx
src/pages/ProductDetail.tsx
src/pages/Checkout.tsx
src/pages/BlogDetail.tsx
src/pages/SearchResults.tsx
src/pages/Wishlist.tsx
src/pages/Notifications.tsx
src/pages/account/EditProfile.tsx

# Components
src/components/category/FilterSortBar.tsx
src/components/category/Pagination.tsx
src/components/category/ProductGrid.tsx
src/components/content/ProductCarousel.tsx
src/components/product/ProductDescription.tsx
src/components/product/ProductImageGallery.tsx
src/components/product/ProductInfo.tsx

# Services, stores, types
src/services/productService.ts
src/services/userService.ts
src/stores/authStore.ts
src/stores/cartStore.ts
src/hooks/useAccountQueries.ts
src/types/api.types.ts
```

### 10. `docs: add demo guide and remaining UI module notes`
```
docs/DEMO_GUIDE.md
docs/remaining-missing-ui-modules.md
docs/remaining-missing-ui-prompts.md
```

### Why this grouping?

- **One concern per commit** — each commit is a self-contained logical unit
- **Reviewable** — a reviewer can understand each commit without context from others
- **Revertable** — if the supplier module has a problem, revert commit 1 without touching audit logs
- **Tells a story** — reading the log top-to-bottom shows the progression: backend features → frontend infrastructure → frontend integration → docs

## Further reading

- [Conventional Commits spec](https://www.conventionalcommits.org/)
- [Angular commit message guidelines](https://github.com/angular/angular/blob/main/CONTRIBUTING.md#commit) (the original inspiration)
