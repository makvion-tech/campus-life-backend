const router = require('express').Router();
const controller = require('./students.controller');
const validate = require('../../middleware/validate');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const { createProfileSchema, updateProfileSchema } = require('./students.validation');

router.post('/profile', authenticate, validate({ body: createProfileSchema }), controller.createProfile);
router.get('/me', authenticate, requireProfile, controller.getMe);
router.patch('/me', authenticate, requireProfile, validate({ body: updateProfileSchema }), controller.updateMe);

module.exports = router;