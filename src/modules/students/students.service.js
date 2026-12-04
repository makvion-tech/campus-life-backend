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

// Active students at the same university, or with no university set.
const getPublicProfile = async (user, id) => {
  const profile = await repository.findPublic({
    id,
    account_status: 'active',
    OR: [{ university_id: null }, { university_id: user.university_id }],
  });
  if (!profile) throw new ApiError(404, 'Student not found');
  return profile;
};

// Soft delete: the row stays, and requireProfile blocks the account from now on.
const deleteMyAccount = async (user) => {
  await repository.update(user.id, { account_status: 'deleted' });
};

module.exports = {
  createProfile,
  getMyProfile,
  updateMyProfile,
  getPublicProfile,
  deleteMyAccount,
};
