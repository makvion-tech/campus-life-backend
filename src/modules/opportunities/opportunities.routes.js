const router = require('express').Router();
const controller = require('./opportunities.controller');
const validate = require('../../middleware/validate');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const {
  createOpportunitySchema,
  updateOpportunitySchema,
  idParamSchema,
  listQuerySchema,
  mineQuerySchema,
} = require('./opportunities.validation');

router.use(authenticate, requireProfile);

router.get('/', validate({ query: listQuerySchema }), controller.list);
// "/mine" must stay ABOVE "/:id", otherwise "mine" is treated as an id.
router.get('/mine', validate({ query: mineQuerySchema }), controller.listMine);
router.get('/:id', validate({ params: idParamSchema }), controller.getById);
router.post('/', validate({ body: createOpportunitySchema }), controller.create);
router.patch('/:id', validate({ params: idParamSchema, body: updateOpportunitySchema }), controller.update);
router.delete('/:id', validate({ params: idParamSchema }), controller.remove);

module.exports = router;