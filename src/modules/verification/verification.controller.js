const service = require('./verification.service');
const { sendSuccess } = require('../../utils/ApiResponse');

const submit = async (req, res) => {
  const request = await service.submit(req.auth, req.user, req.body);
  sendSuccess(res, {
    statusCode: 201,
    message: 'Verification request submitted successfully',
    data: request,
  });
};

const getMine = async (req, res) => {
  const data = await service.getMine(req.user);
  sendSuccess(res, { message: 'Verification status retrieved successfully', data });
};

const listForAdmin = async (req, res) => {
  const { items, meta } = await service.listForAdmin(req.user, req.query);
  sendSuccess(res, { message: 'Verification requests retrieved successfully', data: items, meta });
};

const getForAdmin = async (req, res) => {
  const data = await service.getForAdmin(req.user, req.params.id);
  sendSuccess(res, { message: 'Verification request retrieved successfully', data });
};

const review = async (req, res) => {
  const data = await service.review(req.user, req.params.id, req.body);
  sendSuccess(res, { message: `Verification request ${data.status}`, data });
};

module.exports = { submit, getMine, listForAdmin, getForAdmin, review };