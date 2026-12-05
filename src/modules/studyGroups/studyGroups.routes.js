const router = require('express').Router();
const controller = require('./studyGroups.controller');
const validate = require('../../middleware/validate');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const {
  createGroupSchema,
  updateGroupSchema,
  idParamSchema,
  listQuerySchema,
  mineQuerySchema,
  membersQuerySchema,
} = require('./studyGroups.validation');

router.use(authenticate, requireProfile);

router.get('/', validate({ query: listQuerySchema }), controller.list);
// "/mine" must stay ABOVE "/:id", otherwise "mine" is treated as an id.
router.get('/mine', validate({ query: mineQuerySchema }), controller.listMine);
router.get('/:id', validate({ params: idParamSchema }), controller.getById);
router.post('/', validate({ body: createGroupSchema }), controller.create);
router.patch('/:id', validate({ params: idParamSchema, body: updateGroupSchema }), controller.update);
router.delete('/:id', validate({ params: idParamSchema }), controller.remove);

router.post('/:id/join', validate({ params: idParamSchema }), controller.join);
router.delete('/:id/leave', validate({ params: idParamSchema }), controller.leave);
router.get('/:id/members', validate({ params: idParamSchema, query: membersQuerySchema }), controller.listMembers);

module.exports = router;
