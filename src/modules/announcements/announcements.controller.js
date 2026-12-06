const service = require('./announcements.service');
const { sendSuccess } = require('../../utils/ApiResponse');

const createdMessage = (a) => {
  if (a.status === 'draft') return 'Announcement saved as draft';
  if (a.status === 'archived') return 'Announcement archived';
  if (a.published_at && new Date(a.published_at) > new Date()) {
    return 'Announcement scheduled successfully';
  }
  return 'Announcement published successfully';
};

const list = async (req, res) => {
  const { items, meta } = await service.listVisible(req.user, req.query);
  sendSuccess(res, { message: 'Announcements retrieved successfully', data: items, meta });
};

const getOne = async (req, res) => {
  const data = await service.getVisible(req.user, req.params.id);
  sendSuccess(res, { message: 'Announcement retrieved successfully', data });
};

const create = async (req, res) => {
  const data = await service.create(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: createdMessage(data), data });
};

const update = async (req, res) => {
  const data = await service.update(req.user, req.params.id, req.body);
  sendSuccess(res, { message: 'Announcement updated successfully', data });
};

const remove = async (req, res) => {
  await service.remove(req.user, req.params.id);
  sendSuccess(res, { message: 'Announcement deleted successfully' });
};

const createNews = async (req, res) => {
  const data = await service.createNews(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: 'News posted successfully', data });
};

const updateOwn = async (req, res) => {
  const data = await service.updateOwn(req.user, req.params.id, req.body);
  sendSuccess(res, { message: 'News updated successfully', data });
};

const removeOwn = async (req, res) => {
  await service.removeOwn(req.user, req.params.id);
  sendSuccess(res, { message: 'News deleted successfully' });
};

module.exports = { list, getOne, create, update, remove, createNews, updateOwn, removeOwn };