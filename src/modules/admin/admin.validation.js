const { z } = require('zod');

const STATUSES = ['active', 'suspended', 'deleted'];
const status = z.enum(STATUSES, {
  errorMap: () => ({ message: `Status must be one of: ${STATUSES.join(', ')}` }),
});

const listUsersQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: status.optional(),
});

const updateStatusSchema = z.object({ status });

module.exports = { STATUSES, listUsersQuerySchema, updateStatusSchema };
