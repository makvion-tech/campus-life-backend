const { z } = require('zod');

const OWNER_STATUSES = ['active', 'archived'];
const IMAGE_PREFIX = 'vendor-images/';

const imagePath = z
  .string()
  .trim()
  .min(1)
  .max(300, 'Image path is too long')
  .refine((p) => p.startsWith(IMAGE_PREFIX), { message: 'Image path must start with ' + IMAGE_PREFIX })
  .refine((p) => !p.includes('..') && !p.includes('\\') && !p.includes('//'), {
    message: 'Image path contains invalid characters',
  })
  .nullable()
  .optional();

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

const vendorFields = z.object({
  business_name: z
    .string({ required_error: 'Business name is required' })
    .trim()
    .min(2, 'Business name must be at least 2 characters')
    .max(120, 'Business name must be at most 120 characters'),
  description: z.string().trim().max(2000, 'Description must be at most 2000 characters').optional(),
  location: z.string().trim().max(200, 'Location must be at most 200 characters').optional(),
  latitude,
  longitude,
  opening_hours: z.string().trim().max(300, 'Opening hours must be at most 300 characters').optional(),
  image_path: imagePath,
});

const bothOrNeither = (d) => (d.latitude == null) === (d.longitude == null);
const coordinatesIssue = { message: 'Latitude and longitude must be provided together', path: ['latitude'] };

const createVendorSchema = vendorFields.refine(bothOrNeither, coordinatesIssue);

const updateVendorSchema = vendorFields
  .partial()
  .extend({
    status: z
      .enum(OWNER_STATUSES, { errorMap: () => ({ message: 'Status must be active or archived' }) })
      .optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update' });

const idParamSchema = z.object({ id: z.string().uuid('Invalid food vendor id') });

const wholeNumber = z.string().regex(/^\d+$/, 'Must be a whole number').optional();

const listQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  location: z.string().trim().max(100).optional(),
  sort: z.enum(['newest', 'name']).optional(),
});

const searchQuerySchema = z.object({
  q: z.string({ required_error: 'Search term is required' }).trim().min(1, 'Search term is required').max(100),
  page: wholeNumber,
  limit: wholeNumber,
});

module.exports = {
  createVendorSchema,
  updateVendorSchema,
  idParamSchema,
  listQuerySchema,
  searchQuerySchema,
};