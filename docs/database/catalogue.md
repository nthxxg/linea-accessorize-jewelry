# Catalogue

A product has its own materials and sizes. A variant is one combination of them, with its own SKU, price and stock.

| Model | Table | Purpose |
|---|---|---|
| `Category` | `categories` | Product category. Can have a parent. An inactive category hides its products |
| `Product` | `products` | Product with price, sale price, cost price, stock and status |
| `ProductImage` | `product_images` | Image of a product, and optionally of one variant or one material |
| `ProductVariant` | `product_variants` | Combination of material and size that can be sold |
| `ProductVariantAttribute` | `product_variant_attributes` | Name and value pairs that describe a variant |
| `Material` | `materials` | Materials offered for one product, with a colour for the swatch |
| `Size` | `sizes` | Sizes offered for one product |
| `Review` | `reviews` | Rating from 1 to 5 with a comment, once for each user and product |
| `WishlistItem` | `wishlist_items` | Product saved by a customer |

```mermaid
erDiagram
    Category |o--o{ Category : "parentId"
    Category ||--o{ Product : "categoryId"
    Product ||--o{ ProductImage : "productId"
    ProductVariant |o--o{ ProductImage : "variantId"
    Material |o--o{ ProductImage : "materialId"
    Product ||--o{ ProductVariant : "productId"
    ProductVariant ||--o{ ProductVariantAttribute : "variantId"
    Product ||--o{ Material : "productId"
    Product ||--o{ Size : "productId"
    Product ||--o{ Review : "productId"
    User ||--o{ Review : "userId"
    User ||--o{ WishlistItem : "userId"
    Product ||--o{ WishlistItem : "productId"
    Category {
        String id PK
        String name
        String slug UK
        String description
        String imageUrl
        String parentId FK
        Int displayOrder
        Boolean isActive
    }
    Product {
        String id PK
        String name
        String slug UK
        String description
        String shortDescription
        String categoryId FK
        Decimal price
        Decimal discountPrice
        Decimal costPrice
        String sku UK
        String barcode
        Int stockQuantity
        Int minStockLevel
        Decimal weight
        ProductStatus status
        Boolean isFeatured
        Boolean hasVariants
        String metaTitle
        String metaDescription
    }
    ProductImage {
        String id PK
        String productId FK
        String variantId FK
        String materialId FK
        String url
        String publicId
        String altText
        Boolean isPrimary
        Int displayOrder
    }
    ProductVariant {
        String id PK
        String productId FK
        String sku UK
        String barcode
        Decimal price
        Decimal discountPrice
        Decimal costPrice
        Int stockQuantity
        Decimal weight
        Boolean isActive
    }
    ProductVariantAttribute {
        String id PK
        String variantId FK
        String name
        String value
    }
    Material {
        String id PK
        String productId FK
        String value
        String label
        String colorHex
        Int displayOrder
        Boolean isActive
    }
    Size {
        String id PK
        String productId FK
        String value
        String unit
        Int displayOrder
        Boolean isActive
    }
    Review {
        String id PK
        String productId FK
        String userId FK
        Int rating
        String comment
        String_list images
        Boolean isVerifiedPurchase
        Boolean isReported
        String reportReason
        String reportDetails
        DateTime reportedAt
        Boolean reportDismissed
    }
    WishlistItem {
        String id PK
        String userId FK
        String productId FK
    }
```
