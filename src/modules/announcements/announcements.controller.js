const service = require('./announcements.service');
const { sendSuccess } = require('../../utils/ApiResponse');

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
  sendSuccess(res, { statusCode: 201, message: 'Announcement published successfully', data });
};

const update = async (req, res) => {
  const data = await service.update(req.params.id, req.body);
  sendSuccess(res, { message: 'Announcement updated successfully', data });
};

const remove = async (req, res) => {
  await service.remove(req.params.id);
  sendSuccess(res, { message: 'Announcement deleted successfully' });
};

module.exports = { list, getOne, create, update, remove };