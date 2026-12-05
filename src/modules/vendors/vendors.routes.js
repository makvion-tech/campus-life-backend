const router = require('express').Router();
const controller = require('./vendors.controller');
const validate = require('../../middleware/validate');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const {
  createVendorSchema,
  updateVendorSchema,
  verificationSchema,
  idParamSchema,
  listQuerySchema,
} = require('./vendors.validation');

router.use(authenticate, requireProfile);

router.get('/', validate({ query: listQuerySchema }), controller.list);
// "/me" must stay ABOVE "/:id", otherwise "me" is treated as an id.
router.get('/me', controller.getMine);
router.patch('/me', validate({ body: updateVendorSchema }), controller.updateMine);
router.post('/', validate({ body: createVendorSchema }), controller.create);
router.get('/:id', validate({ params: idParamSchema }), controller.getById);
router.post('/:id/verification', validate({ params: idParamSchema, body: verificationSchema }), controller.submitVerification);

module.exports = router;
