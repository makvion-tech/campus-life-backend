const repository = require('./vendors.repository');
const ApiError = require('../../utils/ApiError');

// Rejected businesses are hidden from browsing. Pending ones stay visible with a
// verification_status field so the frontend can show a "verified" badge only when approved.
const PUBLIC_STATUSES = ['approved', 'pending'];

const isAdmin = (user) => user.roles.includes('admin');
const isUniqueViolation = (err) => err && err.code === 'P2002';

const universityScope = (user) =>
  user.university_id ? { OR: [{ university_id: user.university_id }, { university_id: null }] } : {};

const contains = (field, value) => ({ [field]: { contains: value, mode: 'insensitive' } });

const list = (user, query, { skip, limit }) => {
  const and = [universityScope(user)];
  if (query.category) and.push({ category: { equals: query.category, mode: 'insensitive' } });
  if (query.search) {
    and.push({
      OR: [contains('business_name', query.search), contains('description', query.search), contains('location', query.search)],
    });
  }
  return repository.findMany({
    where: { verification_status: query.verification_status || { in: PUBLIC_STATUSES }, AND: and },
    orderBy: query.sort === 'name' ? [{ business_name: 'asc' }] : [{ created_at: 'desc' }],
    skip,
    take: limit,
  });
};

const getMine = async (user) => {
  const vendor = await repository.findByOwner(user.id);
  if (!vendor) throw new ApiError(404, 'You do not have a business profile yet');
  return vendor;
};

const getById = async (user, id) => {
  const vendor = await repository.findById(id);
  if (!vendor) throw new ApiError(404, 'Business not found');
  if (!PUBLIC_STATUSES.includes(vendor.verification_status) && vendor.owner_id !== user.id && !isAdmin(user)) {
    throw new ApiError(404, 'Business not found');
  }
  return vendor;
};

const createVendor = async (user, input) => {
  // One business profile per account.
  if (await repository.findByOwner(user.id)) throw new ApiError(409, 'You already have a business profile');
  try {
    // owner_id and university_id come from the verified user, never the request body.
    return await repository.create({
      ...input,
      owner_id: user.id,
      university_id: user.university_id || null,
      verification_status: 'pending',
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw new ApiError(409, 'You already have a business profile');
    throw err;
  }
};

const updateMine = async (user, input) => {
  const vendor = await getMine(user);
  return repository.update(vendor.id, input);
};

// Records a verification submission and puts the business back in the review queue.
// The document stays in private Storage under the owner's own folder, where reviewers can find it.
const submitVerification = async (user, id, input) => {
  const vendor = await repository.findById(id);
  if (!vendor) throw new ApiError(404, 'Business not found');
  if (vendor.owner_id !== user.id) throw new ApiError(403, 'You can only submit verification for your own business');

  const requiredFolder = 'vendor-documents/' + user.id + '/';
  if (!input.document_path.startsWith(requiredFolder)) {
    throw new ApiError(422, 'Validation failed', [
      { field: 'document_path', message: 'Document must be uploaded to your own folder: ' + requiredFolder },
    ]);
  }
  if (vendor.verification_status === 'approved') {
    throw new ApiError(409, 'This business is already verified');
  }

  return repository.update(id, { verification_status: 'pending' });
};

module.exports = { list, getMine, getById, createVendor, updateMine, submitVerification };
