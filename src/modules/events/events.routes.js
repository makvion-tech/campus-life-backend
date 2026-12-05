const router = require('express').Router();
const controller = require('./events.controller');
const validate = require('../../middleware/validate');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const {
  createEventSchema,
  updateEventSchema,
  idParamSchema,
  listQuerySchema,
  registrationsQuerySchema,
} = require('./events.validation');

router.use(authenticate, requireProfile);

router.get('/', validate({ query: listQuerySchema }), controller.list);
// "/my-registrations" must stay ABOVE "/:id", otherwise it is treated as an id.
router.get('/my-registrations', validate({ query: registrationsQuerySchema }), controller.myRegistrations);
router.get('/:id', validate({ params: idParamSchema }), controller.getById);
router.post('/', validate({ body: createEventSchema }), controller.create);
router.patch('/:id', validate({ params: idParamSchema, body: updateEventSchema }), controller.update);
router.delete('/:id', validate({ params: idParamSchema }), controller.remove);

router.post('/:id/register', validate({ params: idParamSchema }), controller.register);
router.delete('/:id/register', validate({ params: idParamSchema }), controller.cancelRegistration);
router.get(
  '/:id/registrations',
  validate({ params: idParamSchema, query: registrationsQuerySchema }),
  controller.listRegistrations
);

module.exports = router;