const service = require('./admin.service');
const { sendSuccess } = require('../../utils/ApiResponse');

const getDashboard = async (req, res) => {
  const data = await service.getDashboard(req.user);
  sendSuccess(res, { message: 'Dashboard retrieved successfully', data });
};

const listUsers = async (req, res) => {
  const { items, meta } = await service.listUsers(req.user, req.query);
  sendSuccess(res, { message: 'Users retrieved successfully', data: items, meta });
};

const getUser = async (req, res) => {
  const data = await service.getUser(req.user, req.params.id);
  sendSuccess(res, { message: 'User retrieved successfully', data });
};

const changeStatus = async (req, res) => {
  const data = await service.changeStatus(req.user, req.params.id, req.body.status);
  sendSuccess(res, { message: 'Account status updated successfully', data });
};

const getContentCounts = async (req, res) => {
  const data = await service.getContentCounts(req.user);
  sendSuccess(res, { message: 'Content counts retrieved successfully', data });
};

module.exports = { getDashboard, getContentCounts, listUsers, getUser, changeStatus };