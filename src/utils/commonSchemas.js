const { z } = require('zod');

// Reusable check for routes like /something/:id
const idParamSchema = z.object({
  id: z.string().uuid('Invalid id'),
});

module.exports = { idParamSchema };