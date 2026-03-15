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

export const brandFormSchema = z.object({
  name: z.string().trim().min(1, "Brand name is required").max(100, "Name must be 100 characters or less"),
  slug: z.string().trim().max(120).regex(slugRegex, "Slug must be lowercase alphanumeric with hyphens").optional().or(z.literal("")),
  description: z.string().max(500, "Description must be 500 characters or less").optional().or(z.literal("")),
  logoUrl: z.string().optional().or(z.literal("")),
  isActive: z.boolean().default(true),
});

export type BrandFormData = z.infer<typeof brandFormSchema>;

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
