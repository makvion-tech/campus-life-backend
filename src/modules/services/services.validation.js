const { z } = require('zod');

const SORTS = ['newest', 'oldest', 'price_asc', 'price_desc'];
// "hidden" is reserved for moderators, so providers cannot set it (or undo it).
const OWNER_STATUSES = ['active', 'archived'];

const serviceFields = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(150, 'Title must be at most 150 characters'),
  description: z.string().trim().max(2000, 'Description must be at most 2000 characters').optional(),
  category: z.string({ required_error: 'Category is required' }).trim().min(2, 'Category is required').max(50),
  price: z
    .number({ invalid_type_error: 'Price must be a number' })
    .int('Price must be a whole number')
    .min(0)
    .max(1000000000)
    .nullable()
    .optional(),
});

const createServiceSchema = serviceFields;

const updateServiceSchema = serviceFields
  .partial()
  .extend({
    status: z
      .enum(OWNER_STATUSES, { errorMap: () => ({ message: 'Status must be active or archived' }) })
      .optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update' });

const idParamSchema = z.object({ id: z.string().uuid('Invalid service id') });

const wholeNumber = z.string().regex(/^\d+$/, 'Must be a whole number').optional();

const listQuerySchema = z
  .object({
    page: wholeNumber,
    limit: wholeNumber,
    category: z.string().trim().max(50).optional(),
    search: z.string().trim().max(100).optional(),
    min_price: wholeNumber,
    max_price: wholeNumber,
    sort: z.enum(SORTS).optional(),
  })
  .refine(
    (q) => q.min_price === undefined || q.max_price === undefined || Number(q.min_price) <= Number(q.max_price),
    { message: 'min_price cannot be greater than max_price', path: ['min_price'] }
  );

const mineQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  status: z.enum(['active', 'hidden', 'archived']).optional(),
});

module.exports = {
  createServiceSchema,
  updateServiceSchema,
  idParamSchema,
  listQuerySchema,
  mineQuerySchema,
};