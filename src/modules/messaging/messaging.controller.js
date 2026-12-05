const service = require('./messaging.service');
const { sendSuccess } = require('../../utils/ApiResponse');
const { getPagination, buildMeta } = require('../../utils/pagination');

const startConversation = async (req, res) => {
  const { conversation, created } = await service.startConversation(req.user, req.body.user_id);
  sendSuccess(res, {
    statusCode: created ? 201 : 200,
    message: created ? 'Conversation created successfully' : 'Existing conversation found',
    data: conversation,
  });
};

const listConversations = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.listConversations(req.user, { skip, limit });
  sendSuccess(res, { message: 'Conversations retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

const getConversation = async (req, res) => {
  const conversation = await service.getConversation(req.user, req.params.id);
  sendSuccess(res, { message: 'Conversation retrieved successfully', data: conversation });
};

const listMessages = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.listMessages(req.user, req.params.id, { skip, limit });
  sendSuccess(res, { message: 'Messages retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

const sendMessage = async (req, res) => {
  const message = await service.sendMessage(req.user, req.params.id, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Message sent successfully', data: message });
};

const editMessage = async (req, res) => {
  const message = await service.editMessage(req.user, req.params.id, req.body);
  sendSuccess(res, { message: 'Message updated successfully', data: message });
};

const deleteMessage = async (req, res) => {
  await service.deleteMessage(req.user, req.params.id);
  sendSuccess(res, { message: 'Message deleted successfully' });
};

module.exports = {
  startConversation,
  listConversations,
  getConversation,
  listMessages,
  sendMessage,
  editMessage,
  deleteMessage,
};
