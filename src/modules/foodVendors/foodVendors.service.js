const repository = require('./foodVendors.repository');
const ApiError = require('../../utils/ApiError');

// Students see vendors from their own university, plus vendors with no university set.
const universityScope = (user) =>
  user.university_id ? { OR: [{ university_id: user.university_id }, { university_id: null }] } : {};

const contains = (field, value) => ({ [field]: { contains: value, mode: 'insensitive' } });

const list = (user, query, { skip, limit }) => {
  const and = [universityScope(user)];
  if (query.location) and.push(contains('location', query.location));
  return repository.findMany({
    where: { status: 'active', AND: and },
    orderBy: query.sort === 'name' ? [{ business_name: 'asc' }] : [{ created_at: 'desc' }],
    skip,
    take: limit,
  });
};

const search = (user, query, { skip, limit }) =>
  repository.findMany({
    where: {
      status: 'active',
      AND: [
        universityScope(user),
        {
          OR: [
            contains('business_name', query.q),
            contains('description', query.q),
            contains('location', query.q),
          ],
        },
      ],
    },
    orderBy: [{ business_name: 'asc' }],
    skip,
    take: limit,
  });

const getById = async (user, id) => {
  const vendor = await repository.findById(id);
  if (!vendor) throw new ApiError(404, 'Food vendor not found');
  const isOwner = vendor.owner_id === user.id;
  const isAdmin = user.roles.includes('admin');
  if (vendor.status !== 'active' && !isOwner && !isAdmin) throw new ApiError(404, 'Food vendor not found');
  return vendor;
};

const getOwnedVendor = async (user, id) => {
  const vendor = await repository.findById(id);
  if (!vendor) throw new ApiError(404, 'Food vendor not found');
  if (vendor.owner_id !== user.id) throw new ApiError(403, 'You can only modify your own food vendor profile');
  if (vendor.status === 'hidden') throw new ApiError(403, 'This profile has been hidden by moderators');
  return vendor;
};

const coordinatesError = () =>
  new ApiError(422, 'Validation failed', [
    { field: 'latitude', message: 'Latitude and longitude must be provided together' },
  ]);

const createVendor = (user, input) =>
  // owner_id and university_id come from the verified user, never the request body.
  repository.create({
    ...input,
    owner_id: user.id,
    university_id: user.university_id || null,
    status: 'active',
  });

const updateVendor = async (user, id, input) => {
  const vendor = await getOwnedVendor(user, id);

  const lat = input.latitude !== undefined ? input.latitude : vendor.latitude;
  const lng = input.longitude !== undefined ? input.longitude : vendor.longitude;
  if ((lat == null) !== (lng == null)) throw coordinatesError();

  return repository.update(id, input);
};

const deleteVendor = async (user, id) => {
  await getOwnedVendor(user, id);
  await repository.remove(id);
};

module.exports = { list, search, getById, createVendor, updateVendor, deleteVendor };