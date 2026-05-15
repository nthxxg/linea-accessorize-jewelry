# 41 — Product Listing + URL Filter

> 🎯 **Mục tiêu:** Hiểu cách Category page filter, sort, pagination — và **URL-driven filtering** (back button hoạt động).

---

## ⏱️ 5 phút hiểu nhanh

```
URL: /danh-muc/nhan?page=2&minPrice=500000&material=rose-gold&sort=price-asc
                            │
                            ▼ useSearchParams()
[Frontend: Category.tsx]
                            │
                            ▼ useProducts(params)
[React Query hook]
                            │
                            ▼ Axios GET /api/products?categoryId=...
[Backend: listProducts service]
                            │
                            ▼ Build Prisma where + orderBy
[PostgreSQL]
                            │
                            ▼ { data, total, page, totalPages }
[Frontend render ProductGrid + Pagination]
```

🔑 **Filter state nằm trong URL**, không phải Zustand/useState — back button hoạt động tự nhiên.

---

## 📁 Phần 1 — Frontend: `Category.tsx`

### Đọc URL params

```typescript
import { useSearchParams } from 'react-router-dom';

const Category = () => {
  const { category } = useParams();         // /danh-muc/:category
  const [searchParams, setSearchParams] = useSearchParams();
  
  // 👉 Đọc filter từ URL
  const page = Number(searchParams.get('page') ?? '1');
  const sort = searchParams.get('sort') ?? 'newest';
  const minPrice = searchParams.get('minPrice');
  const maxPrice = searchParams.get('maxPrice');
  const material = searchParams.get('material');
  
  // 👉 Lookup categoryId từ slug
  const { data: categoryTree } = useCategoryTree();
  const categoryId = categoryTree?.find(c => c.slug === category)?.id;
  
  // 👉 Fetch products
  const { data, isLoading } = useProducts({
    categoryId,
    page,
    limit: 12,
    sort,
    minPrice: minPrice ? Number(minPrice) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
    material: material ?? undefined,
  });
  
  // ...
};
```

### Update filter → update URL

```typescript
const handleSortChange = (newSort: string) => {
  setSearchParams((prev) => {
    const next = new URLSearchParams(prev);
    next.set('sort', newSort);
    next.set('page', '1');  // 🔑 Reset page khi đổi filter
    return next;
  });
};
```

🔑 **Lợi ích URL-driven:**
- User F5 → filter giữ nguyên.
- Browser back/forward đi qua các filter combo.
- Share URL → bạn bè thấy cùng filter.
- SEO friendly.

---

## 🌐 Phần 2 — `useProducts` hook

**📁 `src/hooks/useProductQueries.ts:5-11`**

```typescript
export function useProducts(params?: ProductQueryParams) {
  return useQuery({
    queryKey: ['products', params],          // 🔑 Cache key theo params
    queryFn: () => productService.getProducts(params),
    enabled: !!params,                        // 🔑 Chỉ fetch khi có params
  });
}
```

**Service:** `productService.getProducts(params)` → `GET /api/products?...`

---

## 🔧 Phần 3 — Backend: `listProducts` service

**📁 `backend/src/services/productService.ts` (line ~448-557)**

```typescript
export const listProducts = async (query: ProductListQuery) => {
  const { page, limit, skip, take } = parsePagination(query);
  
  // 🔑 1. Build where clause động
  const where: Prisma.ProductWhereInput = {};
  
  // 🔑 PUBLIC vs ADMIN
  if (!query.status) {
    // Public — filter ACTIVE + isActive
    where.status = 'ACTIVE';
    where.category = { isActive: true };
  } else {
    // Admin — filter theo status param
    where.status = query.status === 'all' ? undefined : query.status;
  }
  
  // 🔑 2. Filter category
  if (query.categoryId) {
    const ids = query.categoryId.split('|');
    where.categoryId = ids.length === 1 ? ids[0] : { in: ids };
  }
  
  // 🔑 3. Filter price range
  if (query.minPrice) where.price = { gte: Number(query.minPrice) };
  if (query.maxPrice) {
    where.price = { ...(where.price as object), lte: Number(query.maxPrice) };
  }
  
  // 🔑 4. Filter search
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } },
    ];
  }
  
  // 🔑 5. Filter material
  if (query.material) {
    where.materials = {
      some: { value: query.material, isActive: true },
    };
  }
  
  // 🔑 6. Filter featured
  if (query.isFeatured === 'true') where.isFeatured = true;
  
  // 🔑 7. Filter on sale
  if (query.onSale === 'true') where.discountPrice = { not: null };
  
  // 🔑 8. Filter exclude
  if (query.excludeId) where.id = { not: query.excludeId };
  
  // 🔑 9. Build orderBy
  const orderByMap: Record<string, Prisma.ProductOrderByWithRelationInput> = {
    'newest': { createdAt: 'desc' },
    'oldest': { createdAt: 'asc' },
    'price-asc': { price: 'asc' },
    'price-desc': { price: 'desc' },
    'name-asc': { name: 'asc' },
    'best-selling': { orderItems: { _count: 'desc' } },  // 🔑 Count relation
  };
  const orderBy = orderByMap[query.sort ?? 'newest'] ?? { createdAt: 'desc' };
  
  // 🔑 10. Execute query
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take,
      include: {
        category: true,
        images: { orderBy: { displayOrder: 'asc' }, take: 5 },
        materials: { where: { isActive: true } },
        reviews: { select: { rating: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);
  
  // 🔑 11. Compute averageRating + transform
  const transformed = products.map(p => ({
    ...p,
    price: Number(p.price),
    discountPrice: p.discountPrice ? Number(p.discountPrice) : null,
    averageRating: p.reviews.length
      ? p.reviews.reduce((sum, r) => sum + r.rating, 0) / p.reviews.length
      : 0,
    reviewCount: p.reviews.length,
  }));
  
  return {
    data: transformed,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};
```

🔑 **Pattern then chốt:**
1. **Public vs Admin** filter khác nhau.
2. **Build `where` động** — chỉ add field nếu param tồn tại.
3. **`Promise.all`** cho `findMany` + `count` — parallel.
4. **Convert Decimal → Number** trước khi trả JSON.

---

## 📄 Phần 4 — Product Detail

### Backend: `getBySlug`

```typescript
export const getProductBySlug = async (slug: string) => {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: true,
      images: { orderBy: { displayOrder: 'asc' } },
      materials: {
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
      },
      sizes: { orderBy: { displayOrder: 'asc' } },
      variants: {
        where: { isActive: true },
        include: { attributes: true },
      },
    },
  });
  
  // 🔑 404 nếu product không tồn tại HOẶC inactive
  if (!product ||
      product.status !== 'ACTIVE' ||
      !product.category.isActive) {
    throw ApiError.notFound('Sản phẩm không tồn tại');
  }
  
  return transformProduct(product);
};
```

### Frontend `useProduct(slug)`

```typescript
export function useProduct(slug: string | undefined) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: () => productService.getProduct(slug!),
    enabled: !!slug,
  });
}
```

---

## 🔗 Phần 5 — Related Products

```typescript
export const getRelatedProducts = async (slug: string) => {
  const current = await prisma.product.findUnique({
    where: { slug },
    select: { id: true, categoryId: true },
  });
  if (!current) throw ApiError.notFound();
  
  return prisma.product.findMany({
    where: {
      categoryId: current.categoryId,
      id: { not: current.id },              // 🔑 Exclude product hiện tại
      status: 'ACTIVE',
      category: { isActive: true },
    },
    take: 8,
    orderBy: { createdAt: 'desc' },
    include: { images: true, category: true },
  });
};
```

🔑 Logic đơn giản: lấy 8 product cùng category, exclude product hiện tại.

---

## 📌 Tóm tắt 3 ý chính

1. **Filter qua URL search params** — back button + share link + F5 preserve.
2. **Backend build `where` động** + Promise.all(findMany, count) cho pagination.
3. **Rule ACTIVE + category.isActive** áp dụng MỌI public query.

---

## ❓ Q&A cố vấn (10 câu)

### 1. "Sort 'best-selling' tính thế nào?"

> Prisma `orderBy: { orderItems: { _count: 'desc' } }` — sort theo số lần product xuất hiện trong OrderItem.
>
> Đếm relation count.

### 2. "User chọn filter, có gọi lại API hay filter ở frontend?"

> Gọi lại API. Vì:
> - Data có thể nhiều (100k products) — không thể tải hết về client.
> - Sort/filter ở backend qua index DB → nhanh.
>
> Frontend chỉ render result + pagination.

### 3. "Filter cộng dồn hay riêng?"

> Cộng dồn. URL có thể có:
> `?categoryId=nhan|vong&minPrice=500000&material=gold&sort=price-asc&page=2`
>
> Backend AND tất cả conditions trong `where` clause.

### 4. "Nếu category bị tắt, URL `/danh-muc/cu` trả gì?"

> Frontend lookup `categoryTree` (chỉ có category active). Slug không match → fall-through "show all" hoặc 404.
>
> Backend `/api/products?categoryId=xxx` (xxx của category inactive) → trả `[]` (filter `category.isActive: true`).

### 5. "Pagination dùng offset hay cursor?"

> Offset (`skip`/`take`). Đơn giản cho admin và storefront thông thường.
>
> Nếu cần infinite scroll → migrate sang cursor pagination để fast với deep page.

### 6. "Count query có chậm không?"

> Mỗi list query phải count tổng → 2 queries. Postgres count với index tốt rất nhanh (~ms).
>
> Improve: cache count nếu data ít thay đổi (Redis).

### 7. "Search em dùng full-text không?"

> KHÔNG. Em dùng `contains` (LIKE %word%). Đơn giản nhưng:
> - Không relevance ranking.
> - Slow với large data (no index trên `contains`).
>
> Improve: PostgreSQL full-text search hoặc Algolia/Meilisearch.

### 8. "Filter material — search ở Material array?"

> Có. Dùng Prisma `some`:
> ```typescript
> where: {
>   materials: { some: { value: 'rose-gold', isActive: true } }
> }
> ```
>
> = "Có ít nhất 1 material với value=rose-gold".

### 9. "Sao em include `reviews` trong listProducts?"

> Để compute `averageRating` cho UI card.
>
> Trade-off: load thêm data. Nếu reviews nhiều có thể slow. Improve: pre-compute averageRating thành field `Product.rating` cached.

### 10. "URL filter có vấn đề gì không?"

> Có:
> - URL dài (10+ params).
> - User dán share link → bạn bè thấy filter.
>
> Mitigation: encode 1 số filter (vd: material list = comma-separated). Hoặc dùng short URL service.

---

> **Tiếp theo:** [`50-cart-checkout.md`](./50-cart-checkout.md)
