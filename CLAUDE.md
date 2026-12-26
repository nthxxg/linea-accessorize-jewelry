# CLAUDE.md

Instructions for Claude Code in this repository.

## Project

Linea Jewelry is an online jewelry shop with an admin site. It runs on a local machine as a portfolio demo.

- `frontend/`: React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router v6
- `backend/`: Express, TypeScript, Prisma, PostgreSQL
- `docs/`: start with `docs/README.md`. Requirements are in `docs/requirements/`, the structure is in `docs/architecture/`

## Commands

In `frontend/`:

```bash
npm run dev      # port 8080
npm run build
npm run lint
npm test
```

In `backend/`:

```bash
npm run dev         # port 3001
npm run build
npm test
npm run docs:check  # compare the routes with Swagger
npm run docs:index  # write ENDPOINT-INDEX.md again
```

## Code conventions

- Routes are in `frontend/src/App.tsx` and use Vietnamese paths, for example `/san-pham/:productId`. Pages are in `frontend/src/pages/`.
- `@/` means `frontend/src/`.
- Do not edit `frontend/src/components/ui/` by hand. Use the shadcn CLI.
- Theme colours are CSS variables in `frontend/src/index.css`. The app uses the light theme only.
- Use Zustand for the session and the cart, React Query for server data, and React Hook Form with Zod for forms.
- API calls go through `frontend/src/services/apiClient.ts`.
- After changing a route, update Swagger in `backend/src/docs/modules/`, then run `docs:check` and `docs:index`.

## Documentation

- Write every `.md` file and all Swagger text in English only. Use short, plain sentences.
- No emoji, no decorative symbols and no filler text.
- One page covers one topic. Link to other pages instead of repeating them.
- Update an existing page before creating a new one.

## New modules

This applies to work that adds business logic, a database model or an API endpoint. Small changes, such as styling, labels, a route name or a bug fix with a clear scope, can be done directly.

1. Read the related code in the frontend, the backend and the database schema.
2. Write a plan as a `.md` file in `docs/`. It covers:
   - the flow step by step: what the user does, which API is called, what the backend checks and what is saved
   - why this design was chosen, with its pros and cons, compared with how other online shops do it
   - which existing modules are affected, what must change in them and what can go wrong, for example two orders for the last item
3. Wait for the user to approve the plan before writing code.

## Bugs in backend logic or the database

Do not guess the cause.

1. Ask the user what should happen, unless `docs/requirements/` already says it.
2. Follow the flow from the frontend to the database. Write down in a `.md` file in `docs/` what happens now, with file paths and line numbers, and where it differs from what is expected.
3. Say so if the requested behaviour would cause a problem in another module.
4. Agree on the cause and the fix with the user before changing code. Fix the cause, not only the symptom.

Visual bugs, such as layout, spacing or animation, can be fixed directly.

## Product queries

Reports and pages must count the same products, so use the same status filter everywhere.

| Where | Product status filter | `category.isActive` filter |
|---|---|---|
| Public list, search, featured, related | `status: 'ACTIVE'` | `true` |
| Public product page, by slug | `status: 'ACTIVE'` | `true`, otherwise 404 |
| `getActiveProductById` (cart, reorder, wishlist) | `status: 'ACTIVE'` | None, so a cart keeps its items when an admin hides a category |
| Admin product and category lists | `status: { not: 'DELETED' }` | None, admins manage hidden categories too |
| Admin reports, stock export and import | `status: { not: 'DELETED' }` | None |
| Products by status report | None, `DELETED` is part of the report | None |

The category page of the shop shows 404 for the slug of a hidden category. The special slugs `cua-hang` and `hang-moi-trong-tuan` show all products.

A public query needs both filters:

```typescript
where: {
  status: 'ACTIVE',
  category: { isActive: true },
}
```

A Prisma relation count needs its own filter:

```typescript
_count: {
  select: {
    products: { where: { status: { not: 'DELETED' } } },
  },
}
```

## React performance

Based on the Vercel React best practices, without the Next.js parts.

- Import icons one by one, for example `lucide-react/dist/esm/icons/check`, not from the package root. The same applies to `@radix-ui/react-*`.
- Load heavy components with `React.lazy` and `Suspense` when the first screen does not need them.
- Run independent requests together with `Promise.all`.
- Calculate derived values during render, not in `useEffect`.
- Use `setItems(current => [...current, item])` when the new state depends on the old one.
- Pass a function to `useState` when the first value is expensive to calculate.
- Use simple values such as `user.id` in dependency arrays, not whole objects.
- Define default functions and objects, and static JSX, outside the component.
- Move expensive work into a `memo` child, so that the parent can return early while loading.
- Use `count > 0 ? <Badge /> : null`, because `count && <Badge />` shows "0".
- Use `content-visibility: auto` for long lists.

## Testing

Never run automation, performance or security tests against the production database. Use a local test database.
