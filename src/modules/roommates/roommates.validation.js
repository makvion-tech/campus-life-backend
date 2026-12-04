const { z } = require('zod');

const SORTS = ['newest', 'budget_asc', 'budget_desc', 'move_in'];
// "hidden" is reserved for moderators, so owners cannot set it (or undo it).
const OWNER_STATUSES = ['active', 'matched', 'archived'];

const roommateFields = z.object({
  preferred_location: z.string().trim().max(150, 'Preferred location must be at most 150 characters').optional(),
  budget: z
    .number({ invalid_type_error: 'Budget must be a number' })
    .int('Budget must be a whole number')
    .min(0)
    .max(1000000000)
    .nullable()
    .optional(),
  move_in_date: z.coerce
    .date({ errorMap: () => ({ message: 'Move-in date must be a valid date' }) })
    .nullable()
    .optional(),
  preferences: z.string().trim().max(1000, 'Preferences must be at most 1000 characters').optional(),
});

const createRoommateSchema = roommateFields.refine(
  (d) => d.preferred_location || d.budget != null || d.move_in_date || d.preferences,
  { message: 'Provide at least one detail about what you are looking for' }
);

const updateRoommateSchema = roommateFields
  .partial()
  .extend({
    status: z
      .enum(OWNER_STATUSES, { errorMap: () => ({ message: 'Status must be one of: ' + OWNER_STATUSES.join(', ') }) })
      .optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update' });

const idParamSchema = z.object({ id: z.string().uuid('Invalid roommate listing id') });

const wholeNumber = z.string().regex(/^\d+$/, 'Must be a whole number').optional();

const listQuerySchema = z
  .object({
    page: wholeNumber,
    limit: wholeNumber,
    location: z.string().trim().max(100).optional(),
    search: z.string().trim().max(100).optional(),
    min_budget: wholeNumber,
    max_budget: wholeNumber,
    sort: z.enum(SORTS).optional(),
  })
  .refine(
    (q) => q.min_budget === undefined || q.max_budget === undefined || Number(q.min_budget) <= Number(q.max_budget),
    { message: 'min_budget cannot be greater than max_budget', path: ['min_budget'] }
  );

const mineQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  status: z.enum(['active', 'matched', 'hidden', 'archived']).optional(),
});

module.exports = {
  createRoommateSchema,
  updateRoommateSchema,
  idParamSchema,
  listQuerySchema,
  mineQuerySchema,
};