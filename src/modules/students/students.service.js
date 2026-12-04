const repository = require('./students.repository');
const ApiError = require('../../utils/ApiError');

const createProfile = async (auth, input) => {
  const existing = await repository.findByAuthUserId(auth.authUserId);
  if (existing) {
    throw new ApiError(409, 'Profile already exists');
  }

  // ID and email come from the verified token, never from the request body.
  return repository.create({
    ...input,
    auth_user_id: auth.authUserId,
    email: auth.email,
  });
};

const getMyProfile = async (user) => repository.findByAuthUserId(user.auth_user_id);

const updateMyProfile = async (user, input) => repository.update(user.id, input);

module.exports = { createProfile, getMyProfile, updateMyProfile };