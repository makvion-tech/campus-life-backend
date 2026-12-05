const express = require('express');
const controller = require('./messaging.controller');
const validate = require('../../middleware/validate');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const { strictLimiter } = require('../../middleware/rateLimiter');
const {
  startConversationSchema,
  messageSchema,
  conversationIdParamSchema,
  messageIdParamSchema,
  pagingQuerySchema,
} = require('./messaging.validation');

// Mounted at /conversations
const conversationsRoutes = express.Router();
conversationsRoutes.use(authenticate, requireProfile);

conversationsRoutes.get('/', validate({ query: pagingQuerySchema }), controller.listConversations);
conversationsRoutes.post('/', strictLimiter, validate({ body: startConversationSchema }), controller.startConversation);
conversationsRoutes.get('/:id', validate({ params: conversationIdParamSchema }), controller.getConversation);
conversationsRoutes.get(
  '/:id/messages',
  validate({ params: conversationIdParamSchema, query: pagingQuerySchema }),
  controller.listMessages
);
conversationsRoutes.post(
  '/:id/messages',
  strictLimiter,
  validate({ params: conversationIdParamSchema, body: messageSchema }),
  controller.sendMessage
);

// Mounted at /messages
const messagesRoutes = express.Router();
messagesRoutes.use(authenticate, requireProfile);

messagesRoutes.patch('/:id', validate({ params: messageIdParamSchema, body: messageSchema }), controller.editMessage);
messagesRoutes.delete('/:id', validate({ params: messageIdParamSchema }), controller.deleteMessage);

module.exports = { conversationsRoutes, messagesRoutes };
