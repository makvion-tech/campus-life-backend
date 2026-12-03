const service = require('./students.service');
const { sendSuccess } = require('../../utils/ApiResponse');

const createProfile = async (req, res) => {
  const profile = await service.createProfile(req.auth, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Profile created successfully', data: profile });
};

const getMe = async (req, res) => {
  const profile = await service.getMyProfile(req.user);
  sendSuccess(res, { message: 'Profile retrieved successfully', data: profile });
};

const updateMe = async (req, res) => {
  const profile = await service.updateMyProfile(req.user, req.body);
  sendSuccess(res, { message: 'Profile updated successfully', data: profile });
};

module.exports = { createProfile, getMe, updateMe };