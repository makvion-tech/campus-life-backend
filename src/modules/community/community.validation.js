const { z } = require('zod');

const MEDIA_PREFIX = 'post-media/';

const mediaPath = z
  .string()
  .trim()
  .min(1, 'Media path is required')
  .max(300, 'Media path is too long')
  .refine((p) => p.startsWith(MEDIA_PREFIX), { message: 'Media path must start with ' + MEDIA_PREFIX })
  .refine((p) => !p.includes('..') && !p.includes('\\') && !p.includes('//'), {
    message: 'Media path contains invalid characters',
  });

const postFields = z.object({
  content: z
    .string({ required_error: 'Post content is required' })
    .trim()
    .min(1, 'Post content is required')
    .max(5000, 'Post content must be at most 5000 characters'),
  media: z.array(mediaPath).max(10, 'You can add at most 10 media files').optional(),
});

const createPostSchema = postFields;

const updatePostSchema = postFields
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update' });

const commentSchema = z.object({
  content: z
    .string({ required_error: 'Comment content is required' })
    .trim()
    .min(1, 'Comment content is required')
    .max(1000, 'Comment must be at most 1000 characters'),
});

const postIdParamSchema = z.object({ id: z.string().uuid('Invalid post id') });
const commentIdParamSchema = z.object({ id: z.string().uuid('Invalid comment id') });

const wholeNumber = z.string().regex(/^\d+$/, 'Must be a whole number').optional();

const feedQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  author_id: z.string().uuid('Invalid author id').optional(),
});

const commentsQuerySchema = z.object({ page: wholeNumber, limit: wholeNumber });

module.exports = {
  createPostSchema,
  updatePostSchema,
  commentSchema,
  postIdParamSchema,
  commentIdParamSchema,
  feedQuerySchema,
  commentsQuerySchema,
};
