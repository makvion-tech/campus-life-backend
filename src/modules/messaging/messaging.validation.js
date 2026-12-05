const { z } = require('zod');

const startConversationSchema = z.object({
  user_id: z
    .string({ required_error: 'user_id is required' })
    .uuid('user_id must be a valid user id'),
});

const messageSchema = z.object({
  content: z
    .string({ required_error: 'Message content is required' })
    .trim()
    .min(1, 'Message cannot be empty')
    .max(2000, 'Message must be at most 2000 characters'),
});

const conversationIdParamSchema = z.object({ id: z.string().uuid('Invalid conversation id') });
const messageIdParamSchema = z.object({ id: z.string().uuid('Invalid message id') });

const wholeNumber = z.string().regex(/^\d+$/, 'Must be a whole number').optional();
const pagingQuerySchema = z.object({ page: wholeNumber, limit: wholeNumber });

module.exports = {
  startConversationSchema,
  messageSchema,
  conversationIdParamSchema,
  messageIdParamSchema,
  pagingQuerySchema,
};
