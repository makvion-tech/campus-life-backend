const repository = require('./roommates.repository');
const ApiError = require('../../utils/ApiError');

const PUBLIC_STATUSES = ['active', 'matched'];

// Students see listings from their own university (through the student's profile),
// plus students with no university set.
const universityScope = (user) =>
  user.university_id
    ? { student: { OR: [{ university_id: user.university_id }, { university_id: null }] } }
    : {};

const contains = (field, value) => ({ [field]: { contains: value, mode: 'insensitive' } });

const buildOrderBy = (sort) => {
  switch (sort) {
    case 'budget_asc':
      return [{ budget: { sort: 'asc', nulls: 'last' } }, { created_at: 'desc' }];
    case 'budget_desc':
      return [{ budget: { sort: 'desc', nulls: 'last' } }, { created_at: 'desc' }];
    case 'move_in':
      return [{ move_in_date: { sort: 'asc', nulls: 'last' } }, { created_at: 'desc' }];
    default:
      return [{ created_at: 'desc' }];
  }
};

const buildBrowseWhere = (user, q) => {
  const and = [universityScope(user)];
  if (q.location) and.push(contains('preferred_location', q.location));
  if (q.min_budget !== undefined || q.max_budget !== undefined) {
    const budget = {};
    if (q.min_budget !== undefined) budget.gte = Number(q.min_budget);
    if (q.max_budget !== undefined) budget.lte = Number(q.max_budget);
    and.push({ budget });
  }
  if (q.search) and.push({ OR: [contains('preferences', q.search), contains('preferred_location', q.search)] });
  return { status: 'active', AND: and };
};

const list = (user, query, { skip, limit }) =>
  repository.findMany({
    where: buildBrowseWhere(user, query),
    orderBy: buildOrderBy(query.sort),
    skip,
    take: limit,
  });

const listMine = (user, query, { skip, limit }) => {
  const where = { student_id: user.id };
  if (query.status) where.status = query.status;
  return repository.findMany({ where, orderBy: [{ created_at: 'desc' }], skip, take: limit });
};

const getById = async (user, id) => {
  const item = await repository.findById(id);
  if (!item) throw new ApiError(404, 'Roommate listing not found');
  const isOwner = item.student_id === user.id;
  const isAdmin = user.roles.includes('admin');
  if (!PUBLIC_STATUSES.includes(item.status) && !isOwner && !isAdmin) {
    throw new ApiError(404, 'Roommate listing not found');
  }
  return item;
};

const getOwned = async (user, id) => {
  const item = await repository.findById(id);
  if (!item) throw new ApiError(404, 'Roommate listing not found');
  if (item.student_id !== user.id) throw new ApiError(403, 'You can only modify your own listing');
  if (item.status === 'hidden') throw new ApiError(403, 'This listing has been hidden by moderators');
  return item;
};

const ONE_ACTIVE_MESSAGE = 'You already have an active roommate listing. Archive it before creating a new one';

const create = async (user, input) => {
  // A student can only have one active roommate listing at a time.
  if (await repository.findActiveByStudent(user.id)) throw new ApiError(409, ONE_ACTIVE_MESSAGE);
  // student_id always comes from the verified user, never the request body.
  return repository.create({ ...input, student_id: user.id, status: 'active' });
};

const update = async (user, id, input) => {
  const item = await getOwned(user, id);
  if (input.status === 'active' && item.status !== 'active') {
    if (await repository.findActiveByStudent(user.id)) throw new ApiError(409, ONE_ACTIVE_MESSAGE);
  }
  return repository.update(id, input);
};

const remove = async (user, id) => {
  await getOwned(user, id);
  await repository.remove(id);
};

module.exports = { list, listMine, getById, create, update, remove };