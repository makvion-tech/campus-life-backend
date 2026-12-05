const service = require('./foodVendors.service');
const { sendSuccess } = require('../../utils/ApiResponse');
const { getPagination, buildMeta } = require('../../utils/pagination');

const list = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.list(req.user, req.query, { skip, limit });
  sendSuccess(res, { message: 'Food vendors retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

const search = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.search(req.user, req.query, { skip, limit });
  sendSuccess(res, { message: 'Search results retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

const getById = async (req, res) => {
  const vendor = await service.getById(req.user, req.params.id);
  sendSuccess(res, { message: 'Food vendor retrieved successfully', data: vendor });
};

const create = async (req, res) => {
  const vendor = await service.createVendor(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Food vendor created successfully', data: vendor });
};

const update = async (req, res) => {
  const vendor = await service.updateVendor(req.user, req.params.id, req.body);
  sendSuccess(res, { message: 'Food vendor updated successfully', data: vendor });
};

const remove = async (req, res) => {
  await service.deleteVendor(req.user, req.params.id);
  sendSuccess(res, { message: 'Food vendor removed successfully' });
};

module.exports = { list, search, getById, create, update, remove };