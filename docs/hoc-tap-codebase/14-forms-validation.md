# 14 — Forms + Validation (React Hook Form + Zod)

> 🎯 **Mục tiêu:** Hiểu cách form auth/checkout validate input ở client.

---

## ⏱️ 5 phút hiểu nhanh

```
┌────────────────────────────────────────────────────────┐
│  React Hook Form (form state)                         │
│       │                                                │
│       ▼ zodResolver                                    │
│  Zod Schema (validation rules)                        │
│       │                                                │
│       ▼ on submit                                      │
│  Validated data → API call                            │
└────────────────────────────────────────────────────────┘
```

🔑 **2 libraries kết hợp:**
- **React Hook Form** — quản lý state form, không re-render khi gõ.
- **Zod** — schema validation, TypeScript-first.

---

## 📁 Phần 1 — Zod schema

### Cấu trúc cơ bản

```typescript
import { z } from 'zod';

export const signupSchema = z.object({
  email: z.string().email('Email không hợp lệ'),
  username: z.string().min(3, 'Username tối thiểu 3 ký tự'),
  password: z.string().min(8, 'Password tối thiểu 8 ký tự'),
  firstName: z.string().min(1, 'Bắt buộc'),
  lastName: z.string().min(1, 'Bắt buộc'),
  phone: z.string().optional(),  // 👉 Optional
});

// Tự động sinh type
export type SignupFormValues = z.infer<typeof signupSchema>;
// = { email: string; username: string; password: string; ... }
```

🔑 **`z.infer`** = magic — TypeScript type sinh từ schema, không phải khai báo 2 lần.

### Các validator hay dùng

```typescript
z.string()                                       // string
  .min(1, 'Required')
  .max(50, 'Tối đa 50 ký tự')
  .email('Email không hợp lệ')
  .url('URL không hợp lệ')
  .regex(/^\d+$/, 'Chỉ số')

z.number()
  .int()
  .positive()
  .min(0)
  .max(100)

z.boolean()
z.date()
z.array(z.string())                              // array of string

z.object({ a: z.string() })

z.enum(['CUSTOMER', 'STAFF', 'ADMIN'])           // union

z.string().optional()                            // optional
z.string().nullable()                            // có thể null
z.string().nullish()                             // null | undefined

z.string().refine(
  (val) => val !== 'admin',
  'Username không được là "admin"'
)                                                // custom validate
```

### Conditional validation

```typescript
const passwordResetSchema = z.object({
  password: z.string().min(8),
  confirmPassword: z.string(),
}).refine(
  (data) => data.password === data.confirmPassword,
  {
    message: 'Mật khẩu không khớp',
    path: ['confirmPassword'],  // 🔑 Error gắn vào field nào
  }
);
```

---

## 📋 Phần 2 — React Hook Form

### Setup cơ bản

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

const SignupForm = () => {
  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: '',
      username: '',
      password: '',
      firstName: '',
      lastName: '',
    },
  });
  
  const onSubmit = async (values: SignupFormValues) => {
    // values đã validated, TypeScript-safe
    await authService.register(values);
  };
  
  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <Input {...form.register('email')} />
      {form.formState.errors.email && (
        <p>{form.formState.errors.email.message}</p>
      )}
      
      <Input {...form.register('password')} type="password" />
      {form.formState.errors.password && (
        <p>{form.formState.errors.password.message}</p>
      )}
      
      <Button type="submit" disabled={form.formState.isSubmitting}>
        Đăng ký
      </Button>
    </form>
  );
};
```

🔑 **`{...form.register('email')}`** — spread giải nén `onChange`, `onBlur`, `name`, `ref` vào input.

### Với shadcn/ui `<Form>` component

```tsx
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';

<Form {...form}>
  <form onSubmit={form.handleSubmit(onSubmit)}>
    <FormField
      control={form.control}
      name="email"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Email</FormLabel>
          <FormControl>
            <Input {...field} type="email" />
          </FormControl>
          <FormMessage />  {/* 🔑 Tự hiện error từ formState */}
        </FormItem>
      )}
    />
  </form>
</Form>
```

🔑 **`FormMessage`** tự đọc error từ form context, không cần manual `errors.email`.

---

## 📁 Phần 3 — Đọc `signup-form.tsx` (excerpt)

**📁 `src/components/auth/signup-form.tsx`**

```tsx
const signupSchema = z.object({
  email: z.string().email('Email không hợp lệ'),
  username: z.string().min(3, 'Username tối thiểu 3 ký tự'),
  password: z.string().min(8, 'Password tối thiểu 8 ký tự'),
  firstName: z.string().min(1, 'Bắt buộc'),
  lastName: z.string().min(1, 'Bắt buộc'),
  phone: z.string().optional(),
});

const SignupForm = () => {
  const navigate = useNavigate();
  const register = useAuthStore((s) => s.register);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const form = useForm<z.infer<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    defaultValues: { email: '', username: '', password: '', firstName: '', lastName: '' },
  });
  
  const onSubmit = async (values: z.infer<typeof signupSchema>) => {
    setIsSubmitting(true);
    try {
      await register(values);
      toast.success('Đăng ký thành công! Vui lòng kiểm tra email.');
      navigate('/xac-thuc-email');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <FormField name="email" control={form.control} render={...} />
        <FormField name="username" control={form.control} render={...} />
        <FormField name="password" control={form.control} render={...} />
        {/* ... */}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Đang xử lý...' : 'Đăng ký'}
        </Button>
      </form>
    </Form>
  );
};
```

---

## 🔄 Phần 4 — Validate 2 chỗ (FE + BE)

### Frontend (UX)

```typescript
// signupSchema ở frontend
z.string().email('Email không hợp lệ')
```

### Backend (Security)

**📁 `backend/src/validations/authValidation.ts`**

```typescript
export const signupSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3),
  password: z.string().min(8),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
});
```

🔑 **Sao validate 2 chỗ?**

| | Frontend | Backend |
|--|----------|---------|
| **Mục đích** | UX | Security |
| **Có thể bypass?** | Có (dev tool) | KHÔNG |
| **Khi nào fail?** | Hiển thị error inline | Trả 400 |

Backend ALWAYS source of truth. Frontend chỉ là filter sớm cho UX tốt.

---

## 📌 Tóm tắt 3 ý chính

1. **Zod schema** = TypeScript-first validation, `z.infer` auto sinh type.
2. **React Hook Form** + `zodResolver` = form state + validation tích hợp.
3. **Validate 2 chỗ (FE UX + BE Security)** — backend ALWAYS source of truth.

---

## ❓ Q&A cố vấn (5 câu)

### 1. "Validation client-side đủ chưa? Sao backend phải validate lại?"

> KHÔNG đủ. Client validation chỉ là UX:
> - Attacker dùng curl/Postman bypass hoàn toàn frontend.
> - Browser dev tool có thể disable validation.
>
> Backend ALWAYS validate. Frontend là filter sớm để user thấy error ngay.

### 2. "Tại sao em chọn Zod thay Yup?"

> - **TypeScript-first** — `z.infer` sinh type tự động.
> - **Better DX** — error type-safe, autocomplete.
> - **Trending** — Vercel, tRPC, shadcn dùng.
>
> Yup ra đời sớm hơn nhưng không type-safe bằng.

### 3. "React Hook Form khác Formik thế nào?"

> - **React Hook Form**: dùng `register` + uncontrolled inputs → ít re-render, fast.
> - **Formik**: controlled inputs → re-render mỗi keystroke, slower với form lớn.
>
> RHF + Zod là combo mới (2022+), Formik legacy.

### 4. "Em có Yup/Joi không?"

> KHÔNG. Em chỉ dùng Zod cho cả frontend và backend — share schema được (chưa làm).

### 5. "Schema chia sẻ FE-BE thế nào?"

> Hiện tại KHÔNG share — em viết schema 2 lần.
>
> Improve:
> - Monorepo workspace với package `shared/schemas.ts`.
> - Export `signupSchema` từ shared → import cả FE và BE.
> - Single source of truth.
>
> Capstone không cần.

---

> **Tiếp theo:** [`15-styling-tailwind-shadcn.md`](./15-styling-tailwind-shadcn.md)
