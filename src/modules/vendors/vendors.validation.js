const { z } = require('zod');

const SORTS = ['newest', 'name'];

const vendorFields = z.object({
  business_name: z
    .string({ required_error: 'Business name is required' })
    .trim()
    .min(2, 'Business name must be at least 2 characters')
    .max(120, 'Business name must be at most 120 characters'),
  description: z.string().trim().max(2000, 'Description must be at most 2000 characters').optional(),
  category: z.string().trim().max(50, 'Category must be at most 50 characters').optional(),
  location: z.string().trim().max(200, 'Location must be at most 200 characters').optional(),
});

const createVendorSchema = vendorFields;

const updateVendorSchema = vendorFields
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update' });

// The document itself is uploaded by the frontend straight to private Supabase Storage.
// Only its path is sent here, and the service checks that it sits in the caller's own folder.
const verificationSchema = z.object({
  document_path: z
    .string({ required_error: 'Document path is required' })
    .trim()
    .min(1, 'Document path is required')
    .max(300, 'Document path is too long')
    .refine((p) => p.startsWith('vendor-documents/'), { message: 'Document path must start with vendor-documents/' })
    .refine((p) => !p.includes('..') && !p.includes('\\') && !p.includes('//'), {
      message: 'Document path contains invalid characters',
    }),
});

const idParamSchema = z.object({ id: z.string().uuid('Invalid vendor id') });

const wholeNumber = z.string().regex(/^\d+$/, 'Must be a whole number').optional();

const listQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(50).optional(),
  verification_status: z.enum(['approved', 'pending']).optional(),
  sort: z.enum(SORTS).optional(),
});

module.exports = { createVendorSchema, updateVendorSchema, verificationSchema, idParamSchema, listQuerySchema };
