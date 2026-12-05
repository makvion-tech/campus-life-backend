const { z } = require('zod');

const SORTS = ['newest', 'rent_asc', 'rent_desc'];
// "hidden" is reserved for moderators, so owners cannot set it (or undo it).
const OWNER_STATUSES = ['active', 'full', 'archived'];
const IMAGE_BUCKET_PREFIX = 'accommodation-images/';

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

const latitude = z
  .number({ invalid_type_error: 'Latitude must be a number' })
  .min(-90, 'Latitude must be between -90 and 90')
  .max(90, 'Latitude must be between -90 and 90')
  .nullable()
  .optional();

const longitude = z
  .number({ invalid_type_error: 'Longitude must be a number' })
  .min(-180, 'Longitude must be between -180 and 180')
  .max(180, 'Longitude must be between -180 and 180')
  .nullable()
  .optional();

const accommodationFields = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(150, 'Title must be at most 150 characters'),
  address: z.string().trim().max(250, 'Address must be at most 250 characters').optional(),
  description: z.string().trim().max(3000, 'Description must be at most 3000 characters').optional(),
  rent: z
    .number({ required_error: 'Rent is required', invalid_type_error: 'Rent must be a number' })
    .int('Rent must be a whole number')
    .min(0)
    .max(1000000000),
  room_type: z.string().trim().max(50, 'Room type must be at most 50 characters').optional(),
  available_rooms: z
    .number({ invalid_type_error: 'Available rooms must be a number' })
    .int('Available rooms must be a whole number')
    .min(0)
    .max(1000)
    .optional(),
  latitude,
  longitude,
  images: z.array(imagePath).max(10, 'You can add at most 10 images').optional(),
});

const createAccommodationSchema = accommodationFields.refine((d) => (d.latitude == null) === (d.longitude == null), {
  message: 'Latitude and longitude must be provided together',
  path: ['latitude'],
});

const updateAccommodationSchema = accommodationFields
  .partial()
  .extend({
    status: z
      .enum(OWNER_STATUSES, { errorMap: () => ({ message: 'Status must be one of: ' + OWNER_STATUSES.join(', ') }) })
      .optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update' });

const idParamSchema = z.object({ id: z.string().uuid('Invalid accommodation id') });

const wholeNumber = z.string().regex(/^\d+$/, 'Must be a whole number').optional();

const listQuerySchema = z
  .object({
    page: wholeNumber,
    limit: wholeNumber,
    search: z.string().trim().max(100).optional(),
    room_type: z.string().trim().max(50).optional(),
    min_rent: wholeNumber,
    max_rent: wholeNumber,
    status: z.enum(['active', 'full']).optional(),
    sort: z.enum(SORTS).optional(),
  })
  .refine((q) => q.min_rent === undefined || q.max_rent === undefined || Number(q.min_rent) <= Number(q.max_rent), {
    message: 'min_rent cannot be greater than max_rent',
    path: ['min_rent'],
  });

const mineQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  status: z.enum(['active', 'full', 'hidden', 'archived']).optional(),
});

module.exports = {
  createAccommodationSchema,
  updateAccommodationSchema,
  idParamSchema,
  listQuerySchema,
  mineQuerySchema,
};