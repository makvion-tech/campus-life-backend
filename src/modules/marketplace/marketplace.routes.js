const router = require('express').Router();
const controller = require('./marketplace.controller');
const validate = require('../../middleware/validate');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const {
  createListingSchema,
  updateListingSchema,
  updateStatusSchema,
  idParamSchema,
  listQuerySchema,
  mineQuerySchema,
} = require('./marketplace.validation');

router.use(authenticate, requireProfile);

router.get('/', validate({ query: listQuerySchema }), controller.list);
// "/mine" must stay ABOVE "/:id", otherwise "mine" is treated as an id.
router.get('/mine', validate({ query: mineQuerySchema }), controller.listMine);
router.get('/:id', validate({ params: idParamSchema }), controller.getById);
router.post('/', validate({ body: createListingSchema }), controller.create);
router.patch('/:id/status', validate({ params: idParamSchema, body: updateStatusSchema }), controller.updateStatus);
router.patch('/:id', validate({ params: idParamSchema, body: updateListingSchema }), controller.update);
router.delete('/:id', validate({ params: idParamSchema }), controller.remove);

module.exports = router;