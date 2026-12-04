const router = require('express').Router();
const controller = require('./foodVendors.controller');
const validate = require('../../middleware/validate');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const {
  createVendorSchema,
  updateVendorSchema,
  idParamSchema,
  listQuerySchema,
  searchQuerySchema,
} = require('./foodVendors.validation');

router.use(authenticate, requireProfile);

router.get('/', validate({ query: listQuerySchema }), controller.list);
// "/search" must stay ABOVE "/:id", otherwise "search" is treated as an id.
router.get('/search', validate({ query: searchQuerySchema }), controller.search);
router.get('/:id', validate({ params: idParamSchema }), controller.getById);
router.post('/', validate({ body: createVendorSchema }), controller.create);
router.patch('/:id', validate({ params: idParamSchema, body: updateVendorSchema }), controller.update);
router.delete('/:id', validate({ params: idParamSchema }), controller.remove);

module.exports = router;