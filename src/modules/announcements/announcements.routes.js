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
  createNewsSchema,
  updateNewsSchema,
  listQuerySchema,
  adminListQuerySchema,
} = require('./announcements.validation');

// Student routes, mounted at /api/v1/announcements
const publicRoutes = express.Router();

publicRoutes.get('/', authenticate, requireProfile, validate({ query: listQuerySchema }), controller.list);
publicRoutes.get('/mine', authenticate, requireProfile, controller.listMine);
publicRoutes.get('/:id', authenticate, requireProfile, validate({ params: idParamSchema }), controller.getOne);
publicRoutes.post('/', authenticate, requireProfile, validate({ body: createNewsSchema }), controller.createNews);
publicRoutes.patch('/:id', authenticate, requireProfile, validate({ params: idParamSchema, body: updateNewsSchema }), controller.updateOwn);
publicRoutes.delete('/:id', authenticate, requireProfile, validate({ params: idParamSchema }), controller.removeOwn);

// Admin routes, mounted at /api/v1/admin/announcements
const adminRoutes = express.Router();

adminRoutes.use(authenticate, requireProfile, authorize(ROLES.ADMIN));

adminRoutes.get('/', validate({ query: adminListQuerySchema }), controller.adminList);
adminRoutes.post('/', validate({ body: createAnnouncementSchema }), controller.create);
adminRoutes.patch('/:id', validate({ params: idParamSchema, body: updateAnnouncementSchema }), controller.update);
adminRoutes.delete('/:id', validate({ params: idParamSchema }), controller.remove);

module.exports = { publicRoutes, adminRoutes };