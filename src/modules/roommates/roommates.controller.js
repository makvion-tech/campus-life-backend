const service = require('./roommates.service');
const { sendSuccess } = require('../../utils/ApiResponse');
const { getPagination, buildMeta } = require('../../utils/pagination');

const list = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.list(req.user, req.query, { skip, limit });
  sendSuccess(res, { message: 'Roommate listings retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

const listMine = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.listMine(req.user, req.query, { skip, limit });
  sendSuccess(res, { message: 'Your roommate listings retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

const getById = async (req, res) => {
  const item = await service.getById(req.user, req.params.id);
  sendSuccess(res, { message: 'Roommate listing retrieved successfully', data: item });
};

const create = async (req, res) => {
  const item = await service.create(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Roommate listing created successfully', data: item });
};

const update = async (req, res) => {
  const item = await service.update(req.user, req.params.id, req.body);
  sendSuccess(res, { message: 'Roommate listing updated successfully', data: item });
};

const remove = async (req, res) => {
  await service.remove(req.user, req.params.id);
  sendSuccess(res, { message: 'Roommate listing deleted successfully' });
};

module.exports = { list, listMine, getById, create, update, remove };