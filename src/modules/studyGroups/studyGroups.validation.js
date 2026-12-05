const { z } = require('zod');

const OWNER_STATUSES = ['active', 'archived'];

const groupFields = z.object({
  name: z
    .string({ required_error: 'Group name is required' })
    .trim()
    .min(3, 'Group name must be at least 3 characters')
    .max(120, 'Group name must be at most 120 characters'),
  subject: z.string().trim().max(100, 'Subject must be at most 100 characters').optional(),
  description: z.string().trim().max(2000, 'Description must be at most 2000 characters').optional(),
});

const createGroupSchema = groupFields;

const updateGroupSchema = groupFields
  .partial()
  .extend({
    status: z
      .enum(OWNER_STATUSES, { errorMap: () => ({ message: 'Status must be active or archived' }) })
      .optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update' });

const idParamSchema = z.object({ id: z.string().uuid('Invalid study group id') });

const wholeNumber = z.string().regex(/^\d+$/, 'Must be a whole number').optional();

const listQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  search: z.string().trim().max(100).optional(),
  subject: z.string().trim().max(100).optional(),
  sort: z.enum(['newest', 'name']).optional(),
});

const mineQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  membership_status: z.enum(['active', 'pending']).optional(),
});

const membersQuerySchema = z.object({ page: wholeNumber, limit: wholeNumber });

module.exports = {
  createGroupSchema,
  updateGroupSchema,
  idParamSchema,
  listQuerySchema,
  mineQuerySchema,
  membersQuerySchema,
};
