const { z } = require('zod');

const optionalText = (max) => z.string().trim().max(max, 'Text is too long').nullable().optional();

const coordinate = (label, limit) =>
  z
    .number({ invalid_type_error: `${label} must be a number` })
    .min(-limit, `${label} must be between -${limit} and ${limit}`)
    .max(limit, `${label} must be between -${limit} and ${limit}`)
    .nullable()
    .optional();

const createLocationSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(200, 'Name is too long'),
  category: optionalText(100),
  description: optionalText(2000),
  address: optionalText(300),
  latitude: coordinate('Latitude', 90),
  longitude: coordinate('Longitude', 180),
  // null = visible to every university; leave it out to use the admin's own university
  university_id: z.string().uuid('Invalid university id').nullable().optional(),
});

const updateLocationSchema = createLocationSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

const listQuerySchema = z.object({
  category: z.string().trim().max(100).optional(),
});

const searchQuerySchema = listQuerySchema.extend({
  q: z
    .string({ required_error: 'Search text q is required' })
    .trim()
    .min(1, 'Search text q is required')
    .max(100, 'Search text is too long'),
});

module.exports = { createLocationSchema, updateLocationSchema, listQuerySchema, searchQuerySchema };
