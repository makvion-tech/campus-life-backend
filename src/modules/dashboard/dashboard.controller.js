const service = require('./dashboard.service');
const { sendSuccess } = require('../../utils/ApiResponse');

const get = async (req, res) => {
  const data = await service.getDashboard(req.user);
  sendSuccess(res, { message: 'Dashboard retrieved successfully', data });
};

module.exports = { get };
