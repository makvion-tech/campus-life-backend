const express = require('express');
const controller = require('./moderation.controller');
const validate = require('../../middleware/validate');
const authorize = require('../../middleware/authorize');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const { strictLimiter } = require('../../middleware/rateLimiter');
const {
  createReportSchema,
  updateReportSchema,
  actionSchema,
  idParamSchema,
  reportsQuerySchema,
  moderationQuerySchema,
} = require('./moderation.validation');

// Mounted at /admin/reports
// Any signed-in student can submit a report. Everything else is for platform admins only.
const reportsRoutes = express.Router();
reportsRoutes.use(authenticate, requireProfile);

reportsRoutes.post('/', strictLimiter, validate({ body: createReportSchema }), controller.createReport);
reportsRoutes.get('/', authorize('admin'), validate({ query: reportsQuerySchema }), controller.listReports);
reportsRoutes.get('/:id', authorize('admin'), validate({ params: idParamSchema }), controller.getReport);
reportsRoutes.patch(
  '/:id',
  authorize('admin'),
  validate({ params: idParamSchema, body: updateReportSchema }),
  controller.updateReportStatus
);

// Mounted at /admin/moderation (platform admins only)
const moderationRoutes = express.Router();
moderationRoutes.use(authenticate, requireProfile, authorize('admin'));

moderationRoutes.get('/', validate({ query: moderationQuerySchema }), controller.listActions);
moderationRoutes.post('/actions', validate({ body: actionSchema }), controller.recordAction);

module.exports = { reportsRoutes, moderationRoutes };
