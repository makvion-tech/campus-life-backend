const router = require('express').Router();
const controller = require('./dashboard.controller');
const { authenticate, requireProfile } = require('../../middleware/authenticate');

// Mounted at /api/v1/dashboard
router.get('/', authenticate, requireProfile, controller.get);

module.exports = router;
