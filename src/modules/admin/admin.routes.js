const router = require('express').Router();
const controller = require('./admin.controller');
const validate = require('../../middleware/validate');
const authorize = require('../../middleware/authorize');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const { idParamSchema } = require('../../utils/commonSchemas');
const ROLES = require('../../utils/roles');
const { listUsersQuerySchema, updateStatusSchema } = require('./admin.validation');

// Mounted at /api/v1/admin. The guard is set per route, NOT with router.use,
// so it never blocks other /admin/... routes (e.g. students submitting reports).
const adminOnly = [authenticate, requireProfile, authorize(ROLES.ADMIN)];

router.get('/dashboard', adminOnly, controller.getDashboard);
router.get('/content-counts', adminOnly, controller.getContentCounts);
router.get('/users', adminOnly, validate({ query: listUsersQuerySchema }), controller.listUsers);
router.get('/users/:id', adminOnly, validate({ params: idParamSchema }), controller.getUser);
router.patch(
  '/users/:id/status',
  adminOnly,
  validate({ params: idParamSchema, body: updateStatusSchema }),
  controller.changeStatus
);

module.exports = router;
