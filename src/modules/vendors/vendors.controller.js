const service = require('./vendors.service');
const { sendSuccess } = require('../../utils/ApiResponse');
const { getPagination, buildMeta } = require('../../utils/pagination');

const list = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.list(req.user, req.query, { skip, limit });
  sendSuccess(res, { message: 'Businesses retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

const getMine = async (req, res) => {
  const vendor = await service.getMine(req.user);
  sendSuccess(res, { message: 'Business profile retrieved successfully', data: vendor });
};

const getById = async (req, res) => {
  const vendor = await service.getById(req.user, req.params.id);
  sendSuccess(res, { message: 'Business retrieved successfully', data: vendor });
};

const create = async (req, res) => {
  const vendor = await service.createVendor(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Business profile created successfully', data: vendor });
};

const updateMine = async (req, res) => {
  const vendor = await service.updateMine(req.user, req.body);
  sendSuccess(res, { message: 'Business profile updated successfully', data: vendor });
};

const submitVerification = async (req, res) => {
  const vendor = await service.submitVerification(req.user, req.params.id, req.body);
  sendSuccess(res, { message: 'Verification submitted successfully', data: vendor });
};

module.exports = { list, getMine, getById, create, updateMine, submitVerification };
