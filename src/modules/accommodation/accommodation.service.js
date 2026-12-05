const repository = require('./accommodation.repository');
const ApiError = require('../../utils/ApiError');

const PUBLIC_STATUSES = ['active', 'full'];

// Students see listings from their own university, plus listings with no university set.
const universityScope = (user) =>
  user.university_id ? { OR: [{ university_id: user.university_id }, { university_id: null }] } : {};

const contains = (field, value) => ({ [field]: { contains: value, mode: 'insensitive' } });

const buildOrderBy = (sort) => {
  switch (sort) {
    case 'rent_asc':
      return [{ rent: 'asc' }, { created_at: 'desc' }];
    case 'rent_desc':
      return [{ rent: 'desc' }, { created_at: 'desc' }];
    default:
      return [{ created_at: 'desc' }];
  }
};

const buildBrowseWhere = (user, q) => {
  const and = [universityScope(user)];
  if (q.room_type) and.push({ room_type: { equals: q.room_type, mode: 'insensitive' } });
  if (q.min_rent !== undefined || q.max_rent !== undefined) {
    const rent = {};
    if (q.min_rent !== undefined) rent.gte = Number(q.min_rent);
    if (q.max_rent !== undefined) rent.lte = Number(q.max_rent);
    and.push({ rent });
  }
  if (q.search) {
    and.push({ OR: [contains('title', q.search), contains('address', q.search), contains('description', q.search)] });
  }
  return { status: q.status || 'active', AND: and };
};

const list = (user, query, { skip, limit }) =>
  repository.findMany({
    where: buildBrowseWhere(user, query),
    orderBy: buildOrderBy(query.sort),
    skip,
    take: limit,
  });

const listMine = (user, query, { skip, limit }) => {
  const where = { owner_id: user.id };
  if (query.status) where.status = query.status;
  return repository.findMany({ where, orderBy: [{ created_at: 'desc' }], skip, take: limit });
};

const getById = async (user, id) => {
  const item = await repository.findById(id);
  if (!item) throw new ApiError(404, 'Accommodation not found');
  const isOwner = item.owner_id === user.id;
  const isAdmin = user.roles.includes('admin');
  if (!PUBLIC_STATUSES.includes(item.status) && !isOwner && !isAdmin) {
    throw new ApiError(404, 'Accommodation not found');
  }
  return item;
};

const getOwned = async (user, id) => {
  const item = await repository.findById(id);
  if (!item) throw new ApiError(404, 'Accommodation not found');
  if (item.owner_id !== user.id) throw new ApiError(403, 'You can only modify your own listings');
  if (item.status === 'hidden') throw new ApiError(403, 'This listing has been hidden by moderators');
  return item;
};

const validationError = (field, message) => new ApiError(422, 'Validation failed', [{ field, message }]);

const create = (user, input) =>
  // owner_id and university_id come from the verified user, never the request body.
  repository.create({
    ...input,
    owner_id: user.id,
    university_id: user.university_id || null,
    status: input.available_rooms === 0 ? 'full' : 'active',
  });

const update = async (user, id, input) => {
  const item = await getOwned(user, id);

  const lat = input.latitude !== undefined ? input.latitude : item.latitude;
  const lng = input.longitude !== undefined ? input.longitude : item.longitude;
  if ((lat == null) !== (lng == null)) {
    throw validationError('latitude', 'Latitude and longitude must be provided together');
  }

  const nextRooms = input.available_rooms !== undefined ? input.available_rooms : item.available_rooms;
  if (input.status === 'active' && nextRooms === 0) {
    throw validationError('status', 'A listing with 0 available rooms cannot be marked active');
  }

  const data = { ...input };
  // Keep status in step with the room count unless the owner set a status explicitly.
  if (input.available_rooms !== undefined && input.status === undefined) {
    if (input.available_rooms === 0 && item.status === 'active') data.status = 'full';
    if (input.available_rooms > 0 && item.status === 'full') data.status = 'active';
  }

  return repository.update(id, data);
};

const remove = async (user, id) => {
  await getOwned(user, id);
  await repository.remove(id);
};

module.exports = { list, listMine, getById, create, update, remove };