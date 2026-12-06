const { z } = require('zod');

const PRIORITIES = ['low', 'normal', 'high', 'urgent'];
const STATUSES = ['draft', 'published', 'archived']; // plus 'pending', which only the server sets for student news
const IMAGE_PREFIX = 'news-images/';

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
  image_path: imagePath,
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

// A student posts news with a title, a body and an optional picture; the rest is set by the server.
const createNewsSchema = createAnnouncementSchema.pick({ title: true, content: true, image_path: true });

const updateNewsSchema = createNewsSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

const listQuerySchema = z.object({
  priority: z.enum(PRIORITIES, oneOf('Priority', PRIORITIES)).optional(),
});

const ADMIN_STATUSES = ['pending', ...STATUSES, 'hidden'];
const adminListQuerySchema = z.object({
  status: z.enum(ADMIN_STATUSES, oneOf('Status', ADMIN_STATUSES)).optional(),
});

module.exports = {
  createAnnouncementSchema,
  updateAnnouncementSchema,
  createNewsSchema,
  updateNewsSchema,
  listQuerySchema,
  adminListQuerySchema,
};