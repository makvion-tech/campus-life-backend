const express = require('express');
const controller = require('./verification.controller');
const validate = require('../../middleware/validate');
const authorize = require('../../middleware/authorize');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const { idParamSchema } = require('../../utils/commonSchemas');
const ROLES = require('../../utils/roles');
const {
  submitVerificationSchema,
  listQuerySchema,
  reviewVerificationSchema,
} = require('./verification.validation');

// Student routes, mounted at /api/v1/verification
const studentRoutes = express.Router();

studentRoutes.post('/', authenticate, requireProfile, validate({ body: submitVerificationSchema }), controller.submit);
studentRoutes.get('/me', authenticate, requireProfile, controller.getMine);

// Admin routes, mounted at /api/v1/admin/verifications
const adminRoutes = express.Router();

adminRoutes.use(authenticate, requireProfile, authorize(ROLES.ADMIN));

adminRoutes.get('/', validate({ query: listQuerySchema }), controller.listForAdmin);
adminRoutes.get('/:id', validate({ params: idParamSchema }), controller.getForAdmin);
adminRoutes.patch('/:id', validate({ params: idParamSchema, body: reviewVerificationSchema }), controller.review);

module.exports = { studentRoutes, adminRoutes };