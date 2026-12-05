const { z } = require('zod');

const LISTING_TYPES = ['sale', 'rent', 'exchange'];
const CONDITIONS = ['new', 'used'];
// "hidden" is reserved for moderators, so owners cannot set it (or undo it).
const OWNER_STATUSES = ['active', 'sold', 'archived'];
const SORTS = ['newest', 'oldest', 'price_asc', 'price_desc'];
const IMAGE_BUCKET_PREFIX = 'marketplace-images/';

const imagePath = z
  .string()
  .trim()
  .min(1, 'Image path is required')
  .max(300, 'Image path is too long')
  .refine((p) => p.startsWith(IMAGE_BUCKET_PREFIX), {
    message: 'Image path must start with ' + IMAGE_BUCKET_PREFIX,
  })
  .refine((p) => !p.includes('..') && !p.includes('\\') && !p.includes('//'), {
    message: 'Image path contains invalid characters',
  });

const listingFields = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(150, 'Title must be at most 150 characters'),
  description: z.string().trim().max(2000, 'Description must be at most 2000 characters').optional(),
  category: z
    .string({ required_error: 'Category is required' })
    .trim()
    .min(2, 'Category is required')
    .max(50),
  listing_type: z.enum(LISTING_TYPES, {
    errorMap: () => ({ message: 'Listing type must be sale, rent or exchange' }),
  }),
  price: z.number({ invalid_type_error: 'Price must be a number' }).int('Price must be a whole number').min(0).max(1000000000).optional(),
  condition: z.enum(CONDITIONS, { errorMap: () => ({ message: 'Condition must be new or used' }) }).optional(),
  images: z.array(imagePath).max(10, 'You can add at most 10 images').optional(),
});

const createListingSchema = listingFields.refine(
  (d) => d.listing_type === 'exchange' || d.price !== undefined,
  { message: 'Price is required for sale and rent listings', path: ['price'] }
);

const updateListingSchema = listingFields.partial().refine((d) => Object.keys(d).length > 0, {
  message: 'Provide at least one field to update',
});

const updateStatusSchema = z.object({
  status: z.enum(OWNER_STATUSES, {
    errorMap: () => ({ message: 'Status must be one of: ' + OWNER_STATUSES.join(', ') }),
  }),
});

const idParamSchema = z.object({
  id: z.string().uuid('Invalid listing id'),
});

const wholeNumber = z.string().regex(/^\d+$/, 'Must be a whole number').optional();

const listQuerySchema = z
  .object({
    page: wholeNumber,
    limit: wholeNumber,
    category: z.string().trim().max(50).optional(),
    listing_type: z.enum(LISTING_TYPES).optional(),
    condition: z.enum(CONDITIONS).optional(),
    min_price: wholeNumber,
    max_price: wholeNumber,
    search: z.string().trim().max(100).optional(),
    sort: z.enum(SORTS).optional(),
  })
  .refine(
    (q) => q.min_price === undefined || q.max_price === undefined || Number(q.min_price) <= Number(q.max_price),
    { message: 'min_price cannot be greater than max_price', path: ['min_price'] }
  );

const mineQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  status: z.enum(['active', 'sold', 'hidden', 'archived']).optional(),
});

module.exports = {
  createListingSchema,
  updateListingSchema,
  updateStatusSchema,
  idParamSchema,
  listQuerySchema,
  mineQuerySchema,
};