const router = require('express').Router();
const controller = require('./students.controller');
const validate = require('../../middleware/validate');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const { idParamSchema } = require('../../utils/commonSchemas');
const { createProfileSchema, updateProfileSchema } = require('./students.validation');

router.post('/profile', authenticate, validate({ body: createProfileSchema }), controller.createProfile);
router.get('/me', authenticate, requireProfile, controller.getMe);
router.patch('/me', authenticate, requireProfile, validate({ body: updateProfileSchema }), controller.updateMe);
router.delete('/me', authenticate, requireProfile, controller.removeMe);
// /:id stays after the /me routes
router.get('/:id', authenticate, requireProfile, validate({ params: idParamSchema }), controller.getOne);

module.exports = router;
