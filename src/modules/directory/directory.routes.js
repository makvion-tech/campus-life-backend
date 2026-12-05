const express = require('express');
const controller = require('./directory.controller');
const validate = require('../../middleware/validate');
const authorize = require('../../middleware/authorize');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const { idParamSchema } = require('../../utils/commonSchemas');
const ROLES = require('../../utils/roles');
const {
  createLocationSchema,
  updateLocationSchema,
  listQuerySchema,
  searchQuerySchema,
} = require('./directory.validation');

// Student routes, mounted at /api/v1/directory
const publicRoutes = express.Router();

publicRoutes.use(authenticate, requireProfile);

publicRoutes.get('/', validate({ query: listQuerySchema }), controller.list);
// /search comes before /:id
publicRoutes.get('/search', validate({ query: searchQuerySchema }), controller.search);
publicRoutes.get('/:id', validate({ params: idParamSchema }), controller.getOne);

// Admin routes, mounted at /api/v1/admin/directory
const adminRoutes = express.Router();

adminRoutes.use(authenticate, requireProfile, authorize(ROLES.ADMIN));

adminRoutes.post('/', validate({ body: createLocationSchema }), controller.create);
adminRoutes.patch('/:id', validate({ params: idParamSchema, body: updateLocationSchema }), controller.update);
adminRoutes.delete('/:id', validate({ params: idParamSchema }), controller.remove);

module.exports = { publicRoutes, adminRoutes };
