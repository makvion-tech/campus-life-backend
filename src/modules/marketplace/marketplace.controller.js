const service = require('./marketplace.service');
const { sendSuccess } = require('../../utils/ApiResponse');
const { getPagination, buildMeta } = require('../../utils/pagination');

const list = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.list(req.query, { skip, limit });
  sendSuccess(res, {
    message: 'Listings retrieved successfully',
    data: items,
    meta: buildMeta(page, limit, total),
  });
};

const listMine = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.listMine(req.user, req.query, { skip, limit });
  sendSuccess(res, {
    message: 'Your listings retrieved successfully',
    data: items,
    meta: buildMeta(page, limit, total),
  });
};

const getById = async (req, res) => {
  const listing = await service.getById(req.user, req.params.id);
  sendSuccess(res, { message: 'Listing retrieved successfully', data: listing });
};

const create = async (req, res) => {
  const listing = await service.createListing(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Listing created successfully', data: listing });
};

const update = async (req, res) => {
  const listing = await service.updateListing(req.user, req.params.id, req.body);
  sendSuccess(res, { message: 'Listing updated successfully', data: listing });
};

const updateStatus = async (req, res) => {
  const listing = await service.updateListingStatus(req.user, req.params.id, req.body.status);
  sendSuccess(res, { message: 'Listing status updated successfully', data: listing });
};

const remove = async (req, res) => {
  await service.deleteListing(req.user, req.params.id);
  sendSuccess(res, { message: 'Listing deleted successfully' });
};

module.exports = { list, listMine, getById, create, update, updateStatus, remove };