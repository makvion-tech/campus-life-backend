const repository = require('./opportunities.repository');
const ApiError = require('../../utils/ApiError');

// Closed opportunities stay visible so people can see they are no longer open.
const PUBLIC_STATUSES = ['published', 'closed'];

// Students see opportunities from their own university, plus ones with no university set.
const universityScope = (user) =>
  user.university_id ? { OR: [{ university_id: user.university_id }, { university_id: null }] } : {};

const contains = (field, value) => ({ [field]: { contains: value, mode: 'insensitive' } });

const buildBrowseWhere = (user, q) => {
  const and = [universityScope(user)];
  if (q.include_expired !== 'true') {
    and.push({ OR: [{ deadline: null }, { deadline: { gte: new Date() } }] });
  }
  if (q.search) and.push({ OR: [contains('title', q.search), contains('description', q.search)] });
  const where = { status: 'published', AND: and };
  if (q.type) where.opportunity_type = q.type;
  return where;
};

const buildOrderBy = (sort) =>
  sort === 'deadline'
    ? [{ deadline: { sort: 'asc', nulls: 'last' } }, { created_at: 'desc' }]
    : [{ created_at: 'desc' }];

const list = (user, query, { skip, limit }) =>
  repository.findMany({
    where: buildBrowseWhere(user, query),
    orderBy: buildOrderBy(query.sort),
    skip,
    take: limit,
  });

const listMine = (user, query, { skip, limit }) => {
  const where = { publisher_id: user.id };
  if (query.status) where.status = query.status;
  return repository.findMany({ where, orderBy: [{ created_at: 'desc' }], skip, take: limit });
};

const getById = async (user, id) => {
  const item = await repository.findById(id);
  if (!item) throw new ApiError(404, 'Opportunity not found');
  const isOwner = item.publisher_id === user.id;
  const isAdmin = user.roles.includes('admin');
  if (!PUBLIC_STATUSES.includes(item.status) && !isOwner && !isAdmin) {
    throw new ApiError(404, 'Opportunity not found');
  }
  return item;
};

const getOwned = async (user, id) => {
  const item = await repository.findById(id);
  if (!item) throw new ApiError(404, 'Opportunity not found');
  if (item.publisher_id !== user.id) throw new ApiError(403, 'You can only modify your own opportunities');
  return item;
};

const create = (user, input) =>
  // publisher_id and university_id come from the verified user, never the request body.
  repository.create({
    ...input,
    publisher_id: user.id,
    university_id: user.university_id || null,
    status: input.status || 'published',
  });

const update = async (user, id, input) => {
  await getOwned(user, id);
  return repository.update(id, input);
};

const remove = async (user, id) => {
  await getOwned(user, id);
  await repository.remove(id);
};

module.exports = { list, listMine, getById, create, update, remove };