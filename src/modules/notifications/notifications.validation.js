const { z } = require('zod');

const TYPES = ['announcement', 'event', 'message', 'verification', 'system'];
const typeMessage = `Type must be one of: ${TYPES.join(', ')}`;
const type = z.enum(TYPES, { errorMap: () => ({ message: typeMessage }) });

const listQuerySchema = z.object({
  type: type.optional(),
  is_read: z
    .enum(['true', 'false'], { errorMap: () => ({ message: 'is_read must be true or false' }) })
    .optional(),
});

const updatePreferencesSchema = z.object({
  preferences: z
    .array(
      z.object({
        notification_type: type,
        enabled: z.boolean({
          required_error: 'enabled is required',
          invalid_type_error: 'enabled must be true or false',
        }),
      }),
      { required_error: 'preferences is required' }
    )
    .min(1, 'Provide at least one preference'),
});

module.exports = { TYPES, listQuerySchema, updatePreferencesSchema };
