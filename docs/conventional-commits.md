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

## Further reading

- [Conventional Commits spec](https://www.conventionalcommits.org/)
- [Angular commit message guidelines](https://github.com/angular/angular/blob/main/CONTRIBUTING.md#commit) (the original inspiration)
