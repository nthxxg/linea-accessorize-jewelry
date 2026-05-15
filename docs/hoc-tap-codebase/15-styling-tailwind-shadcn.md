# 15 — Styling: Tailwind CSS + shadcn/ui

> 🎯 **Mục tiêu:** Hiểu cách styling đồng nhất qua Tailwind + design system CSS variables.

---

## ⏱️ 5 phút hiểu nhanh

```
┌────────────────────────────────────────────────────────┐
│  Tailwind CSS — Utility classes                        │
│    .flex, .gap-4, .p-6, .text-lg, ...                  │
│                       │                                │
│  shadcn/ui — Component library                         │
│    <Button />, <Dialog />, <Input />                   │
│    Source code copy vào src/components/ui/             │
│                       │                                │
│  CSS Variables — Design tokens                         │
│    --primary, --background, --foreground               │
│    Theme dark/light qua var override                   │
└────────────────────────────────────────────────────────┘
```

🔑 **Triết lý:**
- **Tailwind** — không tự đặt tên class.
- **shadcn/ui** — component source code mình owns.
- **CSS vars** — design system + theme.

---

## 🎨 Phần 1 — Tailwind cơ bản

### Utility-first

```tsx
{/* Cách cũ: CSS classes */}
<div className="product-card-header">...</div>
{/* + product-card-header { display: flex; gap: 16px; padding: 24px; } */}

{/* Cách Tailwind */}
<div className="flex gap-4 p-6">...</div>
{/* Inline, không cần file .css riêng */}
```

### Cheat sheet utility class

| Category | Examples |
|----------|----------|
| Layout | `flex`, `grid`, `inline-block`, `hidden` |
| Spacing | `p-4` (padding 16px), `m-2`, `gap-6`, `space-y-4` |
| Sizing | `w-full`, `h-screen`, `max-w-md` |
| Typography | `text-lg`, `font-bold`, `text-center`, `tracking-wide` |
| Color | `bg-primary`, `text-foreground`, `border-border` |
| Border | `border`, `border-2`, `rounded-lg` |
| Effects | `shadow-md`, `opacity-50`, `blur-sm` |
| Responsive | `md:grid-cols-2`, `lg:flex` |
| State | `hover:bg-primary`, `focus:ring-2`, `disabled:opacity-50` |
| Animation | `animate-spin`, `transition-all` |

### Responsive breakpoints

```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
  {/* 1 col mobile, 2 col tablet, 4 col desktop */}
</div>
```

| Prefix | Min width |
|--------|-----------|
| `sm:` | 640px |
| `md:` | 768px |
| `lg:` | 1024px |
| `xl:` | 1280px |
| `2xl:` | 1400px (custom) |

### Conditional className với `cn()`

**📁 `src/lib/utils.ts`**

```typescript
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

Dùng:
```tsx
<Button className={cn(
  "px-4 py-2",
  isActive && "bg-primary text-white",
  disabled && "opacity-50",
  className  // 👉 Override prop
)}>
```

🔑 **`twMerge`** = magic — gộp class Tailwind không conflict:
- `cn("p-4", "p-6")` → `"p-6"` (later wins).

---

## 🎨 Phần 2 — CSS Variables Design System

**📁 `src/index.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;            /* white */
    --foreground: 0 0% 9%;              /* near-black */
    
    --primary: 0 0% 9%;
    --primary-foreground: 0 0% 98%;
    
    --secondary: 0 0% 96%;
    --secondary-foreground: 0 0% 9%;
    
    --muted: 0 0% 96%;
    --muted-foreground: 0 0% 45%;
    
    --accent: 0 0% 96%;
    --destructive: 0 84.2% 60.2%;
    --border: 0 0% 90%;
    --input: 0 0% 90%;
    --ring: 0 0% 9%;
    
    --radius: 0.375rem;
    
    /* Brand */
    --brand: 0 0% 15%;
    --brand-foreground: 0 0% 100%;
    
    /* Status bar (top) */
    --status-bar: 0 0% 0%;
    --status-bar-foreground: 0 0% 100%;
  }
  
  .dark {
    --background: 0 0% 9%;
    --foreground: 0 0% 98%;
    /* ... đảo ngược */
  }
}
```

🔑 **Format `H S% L%`** (HSL không có `hsl()`) — Tailwind tự wrap qua function trong config.

---

## ⚙️ Phần 3 — `tailwind.config.ts`

```typescript
import type { Config } from 'tailwindcss';

export default {
  darkMode: ['class'],                       // 🔑 Toggle .dark class trên <html>
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Be Vietnam Pro', 'sans-serif'],
        serif: ['Playfair Display', 'serif'],
      },
      colors: {
        // 🔑 Map CSS vars → Tailwind colors
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        // ...
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
} satisfies Config;
```

🔑 **Pattern then chốt:**
- `--primary` định nghĩa trong `index.css`.
- `tailwind.config.ts` map qua `hsl(var(--primary))`.
- Component dùng `bg-primary` → tự lấy CSS var.
- Đổi theme → đổi var → toàn app reload colors.

---

## 🧱 Phần 4 — shadcn/ui

### shadcn KHÔNG phải npm library

```bash
# KHÔNG: npm install shadcn-ui  ❌

# Đúng: chạy CLI để COPY source vào project
npx shadcn-ui@latest add button
# → Tạo file src/components/ui/button.tsx
```

🔑 **Hậu quả:**
- Em **own** source code.
- Sửa được tuỳ ý.
- Update tự pull về (không break).

### Cấu trúc Button component

**📁 `src/components/ui/button.tsx` (excerpt)**

```tsx
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ...',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        outline: 'border border-input bg-background hover:bg-accent',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 rounded-md px-3',
        lg: 'h-11 rounded-md px-8',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
```

🔑 **Pattern `cva` (class-variance-authority):**
- Define variants in object.
- TypeScript type tự sinh.
- Type-safe + IntelliSense cho variant.

### Sử dụng

```tsx
<Button>Mặc định</Button>
<Button variant="destructive">Xoá</Button>
<Button variant="outline" size="sm">Huỷ</Button>
<Button size="icon"><Trash /></Button>
```

---

## 🎭 Phần 5 — Theme dark/light

Em **forcedTheme="light"** trong App.tsx vì project jewelry hợp với light theme. Nhưng infrastructure đã sẵn:

```tsx
<ThemeProvider attribute="class" defaultTheme="light" forcedTheme="light">
  <App />
</ThemeProvider>
```

`next-themes` quản:
- Lưu preference vào localStorage.
- Toggle class `.dark` trên `<html>`.
- CSS vars `.dark` override → cả app đổi color.

Bỏ `forcedTheme` → user toggle qua `<ThemeToggle />` button.

---

## 📌 Tóm tắt 4 ý chính

1. **Tailwind utility-first** — không tự đặt tên class, viết style inline.
2. **shadcn/ui = source code COPY** vào `src/components/ui/`, không phải library.
3. **CSS variables** (`--primary`, ...) + `tailwind.config.ts` map → consistent design system.
4. **`cn()` helper** merge classnames không conflict (twMerge magic).

---

## ❓ Q&A cố vấn (5 câu)

### 1. "Sao em không dùng Material UI / Ant Design?"

> 3 lý do chọn Tailwind + shadcn:
> - **Bundle size nhỏ** — MUI ~300KB gzipped, Tailwind purge unused = nhỏ hơn.
> - **Customization** — MUI khó override deep, shadcn em sở hữu source code.
> - **Trending 2024+** — Vercel, Linear, Notion dùng Tailwind.

### 2. "Utility-first không messy code à?"

> Nhìn ban đầu thấy verbose:
> ```tsx
> <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-6 shadow-sm hover:shadow-md transition-shadow">
> ```
>
> Lợi ích:
> - **Không cần đặt tên class** (cardHeader? card-header? .product-card-header?).
> - **Không có CSS bị orphan**.
> - **Refactor an toàn** — đổi class không sợ ảnh hưởng nơi khác.

### 3. "Em update shadcn component thế nào?"

> ```bash
> npx shadcn-ui@latest add button --overwrite
> ```
>
> Hoặc copy diff từ shadcn repo manual. Em đã sửa, có thể cần merge.

### 4. "Dark mode em làm thế nào?"

> Infrastructure ready:
> - CSS vars `.dark` override.
> - `next-themes` toggle class.
> - `<ThemeToggle />` UI button.
>
> Nhưng `forcedTheme="light"` ở App.tsx — force light cho UX jewelry. Bỏ flag là có dark.

### 5. "Em có animation gì không?"

> Có:
> - `tailwindcss-animate` plugin → keyframes cho accordion, dialog.
> - Custom animations trong `tailwind.config.ts`: `fade-in`, `slide-in`.
> - `transition-all duration-200` cho hover state.
>
> Không có Framer Motion (heavy lib, em không cần).

---

> **Tiếp theo:** [`23-validation-errors.md`](./23-validation-errors.md)
