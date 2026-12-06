const { z } = require('zod');

const CONTENT_TYPES = [
  'post',
  'comment',
  'marketplace_listing',
  'service_listing',
  'event',
  'accommodation',
  'roommate_listing',
  'study_group',
  'organization',
  'food_vendor',
  'opportunity',
  'message',
  'announcement',
  'group_message',
  'user',
];
const REPORT_STATUSES = ['open', 'reviewing', 'resolved', 'dismissed'];
const ACTIONS = ['hide_content', 'remove_content', 'warn_user', 'suspend_user', 'dismiss'];

const contentType = z.enum(CONTENT_TYPES, {
  errorMap: () => ({ message: 'Content type must be one of: ' + CONTENT_TYPES.join(', ') }),
});

const createReportSchema = z
  .object({
    content_type: contentType,
    content_id: z.string().uuid('Invalid content id').optional(),
    reported_user_id: z.string().uuid('Invalid user id').optional(),
    reason: z
      .string({ required_error: 'Reason is required' })
      .trim()
      .min(5, 'Please describe the problem in at least 5 characters')
      .max(1000, 'Reason must be at most 1000 characters'),
  })
  .refine((d) => (d.content_type === 'user' ? Boolean(d.reported_user_id) : Boolean(d.content_id)), {
    message: 'Provide reported_user_id when reporting a user, or content_id when reporting content',
    path: ['content_id'],
  });

const updateReportSchema = z.object({
  status: z.enum(REPORT_STATUSES, {
    errorMap: () => ({ message: 'Status must be one of: ' + REPORT_STATUSES.join(', ') }),
  }),
});

const actionSchema = z
  .object({
    report_id: z.string().uuid('Invalid report id').optional(),
    action: z.enum(ACTIONS, { errorMap: () => ({ message: 'Action must be one of: ' + ACTIONS.join(', ') }) }),
    reason: z.string().trim().max(1000, 'Reason must be at most 1000 characters').optional(),
    content_type: contentType.optional(),
    content_id: z.string().uuid('Invalid content id').optional(),
    user_id: z.string().uuid('Invalid user id').optional(),
  })
  .refine((d) => d.report_id || (d.content_type && d.content_id) || d.user_id, {
    message: 'Provide report_id, or a target (content_type with content_id, or user_id)',
    path: ['report_id'],
  });

const idParamSchema = z.object({ id: z.string().uuid('Invalid report id') });

const wholeNumber = z.string().regex(/^\d+$/, 'Must be a whole number').optional();

const reportsQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  status: z.enum(REPORT_STATUSES).optional(),
  content_type: contentType.optional(),
});

const moderationQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  action: z.enum(ACTIONS).optional(),
  report_id: z.string().uuid('Invalid report id').optional(),
});

module.exports = {
  CONTENT_TYPES,
  createReportSchema,
  updateReportSchema,
  actionSchema,
  idParamSchema,
  reportsQuerySchema,
  moderationQuerySchema,
};
