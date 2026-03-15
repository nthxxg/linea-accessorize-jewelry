import { z } from 'zod';

export const createSupplierSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Supplier name is required').max(150, 'Name must be 150 characters or less'),
    contactPerson: z.string().trim().min(1, 'Contact person is required').max(100),
    phone: z.string().trim().min(1, 'Phone number is required').max(20),
    email: z.string().trim().min(1, 'Email is required').email('Invalid email').max(100),
    address: z.string().trim().min(1, 'Address is required').max(300),
    taxCode: z.string().trim().max(30).optional(),
    paymentTerms: z.string().trim().max(100).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const updateSupplierSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    name: z.string().trim().min(1).max(150, 'Name must be 150 characters or less').optional(),
    contactPerson: z.string().trim().min(1, 'Contact person cannot be empty').max(100).optional(),
    phone: z.string().trim().min(1, 'Phone cannot be empty').max(20).optional(),
    email: z.string().trim().min(1, 'Email cannot be empty').email('Invalid email').max(100).optional(),
    address: z.string().trim().min(1, 'Address cannot be empty').max(300).optional(),
    taxCode: z.string().trim().max(30).optional().nullable(),
    paymentTerms: z.string().trim().max(100).optional().nullable(),
    isActive: z.boolean().optional(),
  }),
});

export const listSuppliersSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    search: z.string().optional(),
    sort: z.string().optional(),
  }),
});
