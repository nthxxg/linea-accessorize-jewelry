import { z } from "zod";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(100, "Name must be 100 characters or less"),
  slug: z.string().trim().max(120).regex(slugRegex, "Slug must be lowercase alphanumeric with hyphens").optional().or(z.literal("")),
  description: z.string().max(500, "Description must be 500 characters or less").optional().or(z.literal("")),
  parentId: z.string().optional(),
  imageUrl: z.string().url().optional().or(z.literal("")),
  displayOrder: z.coerce.number().int().min(0).default(1),
  isActive: z.boolean().default(true),
});

export type CategoryFormData = z.infer<typeof categoryFormSchema>;

export const supplierFormSchema = z.object({
  name: z.string().trim().min(1, "Company name is required").max(150, "Name must be 150 characters or less"),
  contactPerson: z.string().trim().min(1, "Contact person is required").max(100, "Contact person must be 100 characters or less"),
  phone: z.string().trim().min(1, "Phone number is required").max(20, "Phone must be 20 characters or less"),
  email: z.string().trim().min(1, "Email is required").email("Invalid email format").max(100),
  address: z.string().trim().min(1, "Address is required").max(300, "Address must be 300 characters or less"),
  taxCode: z.string().trim().max(30, "Tax code must be 30 characters or less").optional().or(z.literal("")),
  paymentTerms: z.string().trim().max(100, "Payment terms must be 100 characters or less").optional().or(z.literal("")),
  isActive: z.boolean().default(true),
});

export type SupplierFormData = z.infer<typeof supplierFormSchema>;

const productSlugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const productFormSchema = z.object({
  name: z.string().trim().min(1, "Tên sản phẩm là bắt buộc").max(200, "Tên tối đa 200 ký tự"),
  categoryId: z.string().min(1, "Danh mục là bắt buộc"),
  price: z.number().positive("Giá phải lớn hơn 0"),
  slug: z.string().trim().min(1, "Slug là bắt buộc").regex(productSlugRegex, "Slug chỉ gồm chữ thường, số và dấu gạch ngang"),
  discountPrice: z.number().positive("Giá khuyến mãi phải lớn hơn 0").optional(),
  costPrice: z.number().positive("Giá vốn phải lớn hơn 0").optional(),
  stockQuantity: z.number().int("Số lượng phải là số nguyên").min(0, "Số lượng không được âm").default(0),
  minStockLevel: z.number().int("Tồn kho tối thiểu phải là số nguyên").min(0, "Tồn kho tối thiểu không được âm").default(0),
  metaTitle: z.string().max(70, "Meta title tối đa 70 ký tự").optional().or(z.literal("")),
  metaDescription: z.string().max(160, "Meta description tối đa 160 ký tự").optional().or(z.literal("")),
}).refine(
  (data) => !data.discountPrice || data.discountPrice < data.price,
  { message: "Giá khuyến mãi phải nhỏ hơn giá gốc", path: ["discountPrice"] },
);

export type ProductFormData = z.infer<typeof productFormSchema>;
