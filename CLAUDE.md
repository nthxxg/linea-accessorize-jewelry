# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Linea Jewelry — an e-commerce storefront built with React 18, TypeScript, and Vite. Uses shadcn/ui components, Tailwind CSS, and React Router v6. Originally scaffolded via [Lovable](https://lovable.dev/projects/a8e59680-e4fc-4735-a797-36af2f7e2875).

## Commands

```bash
npm run dev        # Dev server on port 8080
npm run build      # Production build
npm run build:dev  # Development mode build
npm run lint       # ESLint
npm run preview    # Preview production build
```

## Architecture

**Routing:** React Router v6 defined in `src/App.tsx`. Pages live in `src/pages/`. About section pages use a shared sidebar layout.

**Key routes:** `/` (home), `/category/:category`, `/product/:productId`, `/checkout`, `/about/*` (our-story, sustainability, size-guide, customer-care, store-locator).

**Page composition pattern:** Each page renders `<Header />`, main content sections, and `<Footer />`. Content sections are composable blocks (e.g., `LargeHero`, `FiftyFiftySection`, `ProductCarousel`).

**Component organization:**
- `src/components/ui/` — shadcn/ui primitives (do not edit directly; regenerate via shadcn CLI)
- `src/components/header/`, `footer/`, `content/`, `category/`, `product/`, `about/` — feature-grouped components

**Import alias:** `@/` resolves to `src/` (configured in vite.config.ts and tsconfig).

**Styling:** Tailwind CSS with CSS custom properties (HSL) for theming. Light/dark mode via `next-themes` with a pill-shaped toggle. Theme variables defined in `src/index.css`.

**State:** Local React state for UI. React Query available for server state. React Hook Form + Zod for form validation (checkout). No global store.

**Data:** Currently uses mock/inline product data within components. No external API integration yet.
