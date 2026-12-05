const service = require('./services.service');
const { sendSuccess } = require('../../utils/ApiResponse');
const { getPagination, buildMeta } = require('../../utils/pagination');

const list = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.list(req.query, { skip, limit });
  sendSuccess(res, { message: 'Services retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

const listMine = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.listMine(req.user, req.query, { skip, limit });
  sendSuccess(res, { message: 'Your services retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

const getById = async (req, res) => {
  const item = await service.getById(req.user, req.params.id);
  sendSuccess(res, { message: 'Service retrieved successfully', data: item });
};

const create = async (req, res) => {
  const item = await service.createService(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Service created successfully', data: item });
};

const update = async (req, res) => {
  const item = await service.updateService(req.user, req.params.id, req.body);
  sendSuccess(res, { message: 'Service updated successfully', data: item });
};

const remove = async (req, res) => {
  await service.deleteService(req.user, req.params.id);
  sendSuccess(res, { message: 'Service deleted successfully' });
};

module.exports = { list, listMine, getById, create, update, remove };