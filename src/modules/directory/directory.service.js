const repository = require('./directory.repository');
const ApiError = require('../../utils/ApiError');
const { getPagination, buildMeta } = require('../../utils/pagination');

// Students see locations shared by all universities and those of their own.
const visibleTo = (user) => ({
  OR: [{ university_id: null }, { university_id: user.university_id }],
});

const contains = (text) => ({ contains: text, mode: 'insensitive' });

const paginate = async (where, query) => {
  const { page, limit, skip } = getPagination(query);
  const { items, total } = await repository.list(where, skip, limit);
  return { items, meta: buildMeta(page, limit, total) };
};

const filters = (user, query) => {
  const where = visibleTo(user);
  if (query.category) {
    where.category = { equals: query.category.trim(), mode: 'insensitive' };
  }
  return where;
};

const list = (user, query) => paginate(filters(user, query), query);

const search = (user, query) => {
  const text = query.q.trim();
  const where = filters(user, query);
  where.AND = [
    {
      OR: ['name', 'category', 'description', 'address'].map((field) => ({
        [field]: contains(text),
      })),
    },
  ];
  return paginate(where, query);
};

const getOne = async (user, id) => {
  const location = await repository.findOne({ id, ...visibleTo(user) });
  if (!location) throw new ApiError(404, 'Location not found');
  return location;
};

// An admin can only manage locations of their own university.
const canManage = (admin, location) => location.university_id === admin.university_id;

const getManageable = async (admin, id) => {
  const location = await repository.findOne({ id });
  // 404, not 403, so admins can't probe other universities' locations
  if (!location || !canManage(admin, location)) {
    throw new ApiError(404, 'Location not found');
  }
  return location;
};

const create = (admin, input) => {
  const university_id =
    input.university_id === undefined ? admin.university_id : input.university_id;

  if (university_id && university_id !== admin.university_id) {
    throw new ApiError(403, 'You can only add locations to your own university');
  }

  return repository.create({ ...input, university_id });
};

const update = async (admin, id, input) => {
  await getManageable(admin, id);

  if (input.university_id && input.university_id !== admin.university_id) {
    throw new ApiError(403, 'You can only add locations to your own university');
  }

  return repository.update(id, input);
};

const remove = async (admin, id) => {
  await getManageable(admin, id);
  return repository.remove(id);
};

module.exports = { list, search, getOne, create, update, remove };