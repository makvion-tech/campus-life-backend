const express = require('express');
const controller = require('./notifications.controller');
const validate = require('../../middleware/validate');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const { idParamSchema } = require('../../utils/commonSchemas');
const { listQuerySchema, updatePreferencesSchema } = require('./notifications.validation');

// Mounted at /api/v1/notifications
const router = express.Router();

router.use(authenticate, requireProfile);

// Fixed paths come before /:id
router.get('/', validate({ query: listQuerySchema }), controller.list);
router.get('/unread-count', controller.unreadCount);
router.patch('/read-all', controller.markAllRead);
router.get('/preferences', controller.getPreferences);
router.patch('/preferences', validate({ body: updatePreferencesSchema }), controller.updatePreferences);
router.patch('/:id/read', validate({ params: idParamSchema }), controller.markRead);

module.exports = router;
