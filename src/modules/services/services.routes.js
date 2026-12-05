const router = require('express').Router();
const controller = require('./services.controller');
const validate = require('../../middleware/validate');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const {
  createServiceSchema,
  updateServiceSchema,
  idParamSchema,
  listQuerySchema,
  mineQuerySchema,
} = require('./services.validation');

router.use(authenticate, requireProfile);

router.get('/', validate({ query: listQuerySchema }), controller.list);
// "/mine" must stay ABOVE "/:id", otherwise "mine" is treated as an id.
router.get('/mine', validate({ query: mineQuerySchema }), controller.listMine);
router.get('/:id', validate({ params: idParamSchema }), controller.getById);
router.post('/', validate({ body: createServiceSchema }), controller.create);
router.patch('/:id', validate({ params: idParamSchema, body: updateServiceSchema }), controller.update);
router.delete('/:id', validate({ params: idParamSchema }), controller.remove);

module.exports = router;