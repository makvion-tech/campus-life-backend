const { z } = require('zod');

const PRIORITIES = ['low', 'normal', 'high', 'urgent'];
const STATUSES = ['draft', 'published', 'archived'];

const oneOf = (label, list) => ({
  errorMap: () => ({ message: `${label} must be one of: ${list.join(', ')}` }),
});

const createAnnouncementSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(200, 'Title is too long'),
  content: z
    .string({ required_error: 'Content is required' })
    .trim()
    .min(1, 'Content is required')
    .max(10000, 'Content is too long'),
  priority: z.enum(PRIORITIES, oneOf('Priority', PRIORITIES)).optional(),
  status: z.enum(STATUSES, oneOf('Status', STATUSES)).optional(),
  // null = visible to every university; leave it out to use the admin's own university
  university_id: z.string().uuid('Invalid university id').nullable().optional(),
  // a future date schedules the announcement
  published_at: z.coerce
    .date({ errorMap: () => ({ message: 'published_at must be a valid date' }) })
    .optional(),
});

const updateAnnouncementSchema = createAnnouncementSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

const listQuerySchema = z.object({
  priority: z.enum(PRIORITIES, oneOf('Priority', PRIORITIES)).optional(),
});

module.exports = { createAnnouncementSchema, updateAnnouncementSchema, listQuerySchema };