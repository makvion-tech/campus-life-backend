const { z } = require('zod');

const optionalText = (max) => z.string().trim().max(max).optional();

const createProfileSchema = z.object({
  full_name: z
    .string({ required_error: 'Full name is required' })
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100),
  university_id: z.string().uuid('Invalid university id').optional(),
  phone: optionalText(20),
  department: optionalText(100),
  faculty: optionalText(100),
  level: optionalText(20),
  bio: optionalText(500),
});

// A student cannot change university after creating the profile.
const updateProfileSchema = createProfileSchema
  .omit({ university_id: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

module.exports = { createProfileSchema, updateProfileSchema };