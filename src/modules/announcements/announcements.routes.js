const express = require('express');
const controller = require('./announcements.controller');
const validate = require('../../middleware/validate');
const authorize = require('../../middleware/authorize');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const { idParamSchema } = require('../../utils/commonSchemas');
const ROLES = require('../../utils/roles');
const {
  createAnnouncementSchema,
  updateAnnouncementSchema,
  listQuerySchema,
} = require('./announcements.validation');

// Student routes, mounted at /api/v1/announcements
const publicRoutes = express.Router();

publicRoutes.get('/', authenticate, requireProfile, validate({ query: listQuerySchema }), controller.list);
publicRoutes.get('/:id', authenticate, requireProfile, validate({ params: idParamSchema }), controller.getOne);

// Admin routes, mounted at /api/v1/admin/announcements
const adminRoutes = express.Router();

adminRoutes.use(authenticate, requireProfile, authorize(ROLES.ADMIN));

adminRoutes.post('/', validate({ body: createAnnouncementSchema }), controller.create);
adminRoutes.patch('/:id', validate({ params: idParamSchema, body: updateAnnouncementSchema }), controller.update);
adminRoutes.delete('/:id', validate({ params: idParamSchema }), controller.remove);

module.exports = { publicRoutes, adminRoutes };