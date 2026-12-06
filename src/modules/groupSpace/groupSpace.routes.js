const express = require('express');
const service = require('./groupSpace.service');
const validate = require('../../middleware/validate');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const { strictLimiter } = require('../../middleware/rateLimiter');
const { sendSuccess } = require('../../utils/ApiResponse');
const { pagingQuerySchema, groupParamSchema, messageParamSchema, resourceParamSchema, messageSchema, resourceSchema } = require('./groupSpace.validation');

// Chat and shared links for one kind of group. Mounted at /study-groups/:groupId and /organizations/:groupId.
const groupSpaceRoutes = (groupType) => {
  const router = express.Router({ mergeParams: true });
  router.use(authenticate, requireProfile);

  router.get('/messages', validate({ params: groupParamSchema, query: pagingQuerySchema }), async (req, res) => {
    const { items, meta } = await service.listMessages(req.user, groupType, req.params.groupId, req.query);
    sendSuccess(res, { message: 'Messages retrieved successfully', data: items, meta });
  });
  router.post('/messages', strictLimiter, validate({ params: groupParamSchema, body: messageSchema }), async (req, res) => {
    const data = await service.sendMessage(req.user, groupType, req.params.groupId, req.body);
    sendSuccess(res, { statusCode: 201, message: 'Message sent', data });
  });
  router.delete('/messages/:messageId', validate({ params: messageParamSchema }), async (req, res) => {
    await service.deleteMessage(req.user, groupType, req.params.groupId, req.params.messageId);
    sendSuccess(res, { message: 'Message deleted' });
  });

  router.get('/resources', validate({ params: groupParamSchema, query: pagingQuerySchema }), async (req, res) => {
    const { items, meta } = await service.listResources(req.user, groupType, req.params.groupId, req.query);
    sendSuccess(res, { message: 'Resources retrieved successfully', data: items, meta });
  });
  router.post('/resources', strictLimiter, validate({ params: groupParamSchema, body: resourceSchema }), async (req, res) => {
    const data = await service.addResource(req.user, groupType, req.params.groupId, req.body);
    sendSuccess(res, { statusCode: 201, message: 'Resource added', data });
  });
  router.delete('/resources/:resourceId', validate({ params: resourceParamSchema }), async (req, res) => {
    await service.deleteResource(req.user, groupType, req.params.groupId, req.params.resourceId);
    sendSuccess(res, { message: 'Resource removed' });
  });

  return router;
};

module.exports = groupSpaceRoutes;
