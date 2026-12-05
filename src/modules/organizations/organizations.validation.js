const { z } = require('zod');

const OWNER_STATUSES = ['active', 'archived'];
const LOGO_PREFIX = 'organization-logos/';

const logoPath = z
  .string()
  .trim()
  .min(1)
  .max(300, 'Logo path is too long')
  .refine((p) => p.startsWith(LOGO_PREFIX), { message: 'Logo path must start with ' + LOGO_PREFIX })
  .refine((p) => !p.includes('..') && !p.includes('\\') && !p.includes('//'), {
    message: 'Logo path contains invalid characters',
  })
  .nullable()
  .optional();

const organizationFields = z.object({
  name: z
    .string({ required_error: 'Organization name is required' })
    .trim()
    .min(2, 'Organization name must be at least 2 characters')
    .max(120, 'Organization name must be at most 120 characters'),
  description: z.string().trim().max(2000, 'Description must be at most 2000 characters').optional(),
  logo_path: logoPath,
});

const createOrganizationSchema = organizationFields;

const updateOrganizationSchema = organizationFields
  .partial()
  .extend({
    status: z
      .enum(OWNER_STATUSES, { errorMap: () => ({ message: 'Status must be active or archived' }) })
      .optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update' });

const idParamSchema = z.object({ id: z.string().uuid('Invalid organization id') });

const wholeNumber = z.string().regex(/^\d+$/, 'Must be a whole number').optional();

const listQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  search: z.string().trim().max(100).optional(),
  sort: z.enum(['newest', 'name']).optional(),
});

const mineQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  role: z.enum(['admin', 'member']).optional(),
});

const membersQuerySchema = z.object({ page: wholeNumber, limit: wholeNumber });

module.exports = {
  createOrganizationSchema,
  updateOrganizationSchema,
  idParamSchema,
  listQuerySchema,
  mineQuerySchema,
  membersQuerySchema,
};
