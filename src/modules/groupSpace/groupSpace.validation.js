const { z } = require('zod');

const wholeNumber = z.string().regex(/^\d+$/, 'Must be a whole number').optional();
const pagingQuerySchema = z.object({ page: wholeNumber, limit: wholeNumber });

const groupParamSchema = z.object({ groupId: z.string().uuid('Invalid group id') });
const messageParamSchema = groupParamSchema.extend({ messageId: z.string().uuid('Invalid message id') });
const resourceParamSchema = groupParamSchema.extend({ resourceId: z.string().uuid('Invalid resource id') });

const messageSchema = z.object({
  content: z
    .string({ required_error: 'Message is required' })
    .trim()
    .min(1, 'Message is required')
    .max(2000, 'Message must be at most 2000 characters'),
});

const resourceSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(2, 'Title must be at least 2 characters')
    .max(120, 'Title must be at most 120 characters'),
  url: z
    .string({ required_error: 'Link is required' })
    .trim()
    .max(500, 'Link is too long')
    .url('Link must be a valid web address')
    .refine((u) => /^https?:\/\//i.test(u), { message: 'Link must start with http:// or https://' })
    .refine((u) => { const parsed = new URL(u); return !parsed.username && !parsed.password; }, { message: 'Link must not contain a username or password' }),
  description: z.string().trim().max(500, 'Note must be at most 500 characters').optional(),
});

module.exports = { pagingQuerySchema, groupParamSchema, messageParamSchema, resourceParamSchema, messageSchema, resourceSchema };
