const service = require('./directory.service');
const { sendSuccess } = require('../../utils/ApiResponse');

const list = async (req, res) => {
  const { items, meta } = await service.list(req.user, req.query);
  sendSuccess(res, { message: 'Locations retrieved successfully', data: items, meta });
};

const search = async (req, res) => {
  const { items, meta } = await service.search(req.user, req.query);
  sendSuccess(res, { message: 'Search completed successfully', data: items, meta });
};

const getOne = async (req, res) => {
  const data = await service.getOne(req.user, req.params.id);
  sendSuccess(res, { message: 'Location retrieved successfully', data });
};

const create = async (req, res) => {
  const data = await service.create(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Location created successfully', data });
};

const update = async (req, res) => {
  const data = await service.update(req.user, req.params.id, req.body);
  sendSuccess(res, { message: 'Location updated successfully', data });
};

const remove = async (req, res) => {
  await service.remove(req.user, req.params.id);
  sendSuccess(res, { message: 'Location deleted successfully' });
};

module.exports = { list, search, getOne, create, update, remove };