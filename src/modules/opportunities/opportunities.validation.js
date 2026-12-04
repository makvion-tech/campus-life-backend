const { z } = require('zod');

const TYPES = ['scholarship', 'internship', 'job', 'other'];
const STATUSES = ['draft', 'published', 'closed', 'archived'];
const SORTS = ['newest', 'deadline'];

const applicationUrl = z
  .string()
  .trim()
  .max(500, 'Application URL is too long')
  .url('Application URL must be a valid URL')
  .refine((u) => /^https?:\/\//i.test(u), { message: 'Application URL must start with http:// or https://' })
  .nullable()
  .optional();

const opportunityFields = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(150, 'Title must be at most 150 characters'),
  description: z.string().trim().max(5000, 'Description must be at most 5000 characters').optional(),
  opportunity_type: z.enum(TYPES, {
    errorMap: () => ({ message: 'Opportunity type must be one of: ' + TYPES.join(', ') }),
  }),
  deadline: z.coerce
    .date({ errorMap: () => ({ message: 'Deadline must be a valid date and time' }) })
    .nullable()
    .optional(),
  application_url: applicationUrl,
});

const createOpportunitySchema = opportunityFields
  .extend({
    status: z
      .enum(['draft', 'published'], { errorMap: () => ({ message: 'Status must be draft or published' }) })
      .optional(),
  })
  .refine((d) => !d.deadline || d.deadline.getTime() > Date.now(), {
    message: 'Deadline must be in the future',
    path: ['deadline'],
  });

const updateOpportunitySchema = opportunityFields
  .partial()
  .extend({
    status: z
      .enum(STATUSES, { errorMap: () => ({ message: 'Status must be one of: ' + STATUSES.join(', ') }) })
      .optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update' });

const idParamSchema = z.object({ id: z.string().uuid('Invalid opportunity id') });

const wholeNumber = z.string().regex(/^\d+$/, 'Must be a whole number').optional();

const listQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  type: z.enum(TYPES).optional(),
  search: z.string().trim().max(100).optional(),
  include_expired: z.enum(['true', 'false']).optional(),
  sort: z.enum(SORTS).optional(),
});

const mineQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  status: z.enum(STATUSES).optional(),
});

module.exports = {
  createOpportunitySchema,
  updateOpportunitySchema,
  idParamSchema,
  listQuerySchema,
  mineQuerySchema,
};