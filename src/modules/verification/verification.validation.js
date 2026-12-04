const { z } = require('zod');

const submitVerificationSchema = z.object({
  document_path: z
    .string({ required_error: 'Document path is required' })
    .trim()
    .min(3, 'Document path is required')
    .max(300, 'Document path is too long'),
});

const listQuerySchema = z.object({
  status: z
    .enum(['pending', 'approved', 'rejected'], {
      errorMap: () => ({ message: 'Status must be pending, approved or rejected' }),
    })
    .optional(),
});

const reviewVerificationSchema = z
  .object({
    status: z.enum(['approved', 'rejected'], {
      errorMap: () => ({ message: 'Status must be approved or rejected' }),
    }),
    review_note: z.string().trim().max(500, 'Review note is too long').optional(),
  })
  .refine((data) => data.status !== 'rejected' || (data.review_note && data.review_note.length > 0), {
    message: 'A review note is required when rejecting a request',
    path: ['review_note'],
  });

module.exports = { submitVerificationSchema, listQuerySchema, reviewVerificationSchema };