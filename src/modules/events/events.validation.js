const { z } = require('zod');

const EVENT_STATUSES = ['draft', 'published', 'cancelled', 'archived'];
const SORTS = ['soonest', 'latest'];
const WHEN = ['upcoming', 'past', 'all'];
const REGISTRATION_STATUSES = ['registered', 'cancelled'];
const IMAGE_PREFIX = 'event-images/';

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

const dateField = (label) =>
  z.coerce.date({ errorMap: () => ({ message: label + ' must be a valid date and time' }) });

const eventObject = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(150, 'Title must be at most 150 characters'),
  description: z.string().trim().max(3000, 'Description must be at most 3000 characters').optional(),
  venue: z.string().trim().max(200, 'Venue must be at most 200 characters').optional(),
  start_date: dateField('Start date'),
  end_date: dateField('End date').nullable().optional(),
  capacity: z
    .number({ invalid_type_error: 'Capacity must be a number' })
    .int('Capacity must be a whole number')
    .min(1, 'Capacity must be at least 1')
    .max(100000)
    .nullable()
    .optional(),
  image_path: imagePath,
  status: z
    .enum(EVENT_STATUSES, { errorMap: () => ({ message: 'Status must be one of: ' + EVENT_STATUSES.join(', ') }) })
    .optional(),
});

const createEventSchema = eventObject
  .extend({
    status: z
      .enum(['draft', 'published'], { errorMap: () => ({ message: 'Status must be draft or published' }) })
      .optional(),
  })
  .refine((d) => !d.end_date || d.end_date >= d.start_date, {
    message: 'End date cannot be before the start date',
    path: ['end_date'],
  })
  .refine((d) => d.start_date.getTime() > Date.now(), {
    message: 'Start date must be in the future',
    path: ['start_date'],
  });

const updateEventSchema = eventObject
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update' })
  .refine((d) => !d.end_date || !d.start_date || d.end_date >= d.start_date, {
    message: 'End date cannot be before the start date',
    path: ['end_date'],
  });

const idParamSchema = z.object({ id: z.string().uuid('Invalid event id') });

const wholeNumber = z.string().regex(/^\d+$/, 'Must be a whole number').optional();
const dateString = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Must be a valid date' })
  .optional();

const listQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  search: z.string().trim().max(100).optional(),
  when: z.enum(WHEN).optional(),
  from: dateString,
  to: dateString,
  sort: z.enum(SORTS).optional(),
});

const registrationsQuerySchema = z.object({
  page: wholeNumber,
  limit: wholeNumber,
  status: z.enum(REGISTRATION_STATUSES).optional(),
});

module.exports = {
  createEventSchema,
  updateEventSchema,
  idParamSchema,
  listQuerySchema,
  registrationsQuerySchema,
};