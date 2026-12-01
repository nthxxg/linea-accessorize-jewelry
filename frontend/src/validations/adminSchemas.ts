import { z } from "zod";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, "Tên danh mục là bắt buộc").max(100, "Tên tối đa 100 ký tự"),
  slug: z.string().trim().max(120).regex(slugRegex, "Slug chỉ gồm chữ thường, số và dấu gạch ngang").optional().or(z.literal("")),
  description: z.string().max(500, "Mô tả tối đa 500 ký tự").optional().or(z.literal("")),
  parentId: z.string().optional(),
  imageUrl: z.string().url().optional().or(z.literal("")),
  displayOrder: z.coerce.number().int().min(0).default(1),
  isActive: z.boolean().default(true),
});

export type CategoryFormData = z.infer<typeof categoryFormSchema>;

export const supplierFormSchema = z.object({
  name: z.string().trim().min(1, "Tên công ty là bắt buộc").max(150, "Tên tối đa 150 ký tự"),
  contactPerson: z.string().trim().min(1, "Người liên hệ là bắt buộc").max(100, "Tối đa 100 ký tự"),
  phone: z.string().trim().min(1, "Số điện thoại là bắt buộc").max(20, "Tối đa 20 ký tự"),
  email: z.string().trim().min(1, "Email là bắt buộc").email("Email không hợp lệ").max(100),
  address: z.string().trim().min(1, "Địa chỉ là bắt buộc").max(300, "Địa chỉ tối đa 300 ký tự"),
  taxCode: z.string().trim().max(30, "Mã số thuế tối đa 30 ký tự").optional().or(z.literal("")),
  paymentTerms: z.string().trim().max(100, "Điều khoản thanh toán tối đa 100 ký tự").optional().or(z.literal("")),
  isActive: z.boolean().default(true),
});

export type SupplierFormData = z.infer<typeof supplierFormSchema>;

const productSlugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const productFormSchema = z.object({
  name: z.string().trim().min(1, "Tên sản phẩm là bắt buộc").max(200, "Tên tối đa 200 ký tự"),
  description: z.string().max(1000, "Mô tả tối đa 1000 ký tự").optional().or(z.literal("")),
  shortDescription: z.string().max(300, "Mô tả ngắn tối đa 300 ký tự").optional().or(z.literal("")),
  categoryId: z.string().min(1, "Danh mục là bắt buộc"),
  price: z.number().positive("Giá phải lớn hơn 0"),
  slug: z.string().trim().min(1, "Slug là bắt buộc").max(200, "Slug tối đa 200 ký tự").regex(productSlugRegex, "Slug chỉ gồm chữ thường, số và dấu gạch ngang"),
  sku: z.string().max(50, "SKU tối đa 50 ký tự").optional().or(z.literal("")),
  barcode: z.string().max(50, "Mã vạch tối đa 50 ký tự").optional().or(z.literal("")),
  discountPrice: z.number().positive("Giá khuyến mãi phải lớn hơn 0").optional(),
  costPrice: z.number().positive("Giá vốn phải lớn hơn 0").optional(),
  stockQuantity: z.number().int("Số lượng phải là số nguyên").min(0, "Số lượng không được âm").optional(),
  minStockLevel: z.number().int("Tồn kho tối thiểu phải là số nguyên").min(0, "Tồn kho tối thiểu không được âm").default(0),
  metaTitle: z.string().max(70, "Meta title tối đa 70 ký tự").optional().or(z.literal("")),
  metaDescription: z.string().max(160, "Meta description tối đa 160 ký tự").optional().or(z.literal("")),
}).refine(
  (data) => !data.discountPrice || data.discountPrice < data.price,
  { message: "Giá khuyến mãi phải nhỏ hơn giá gốc", path: ["discountPrice"] },
);

export type ProductFormData = z.infer<typeof productFormSchema>;
