const repository = require('./announcements.repository');
const ApiError = require('../../utils/ApiError');
const { getPagination, buildMeta } = require('../../utils/pagination');

// What a student is allowed to see: published, already live, and either for
// every university (university_id is null) or for the student's own university.
const visibleTo = (user) => ({
  status: 'published',
  published_at: { lte: new Date() },
  OR: [{ university_id: null }, { university_id: user.university_id }],
});

const listVisible = async (user, query) => {
  const { page, limit, skip } = getPagination(query);
  const where = visibleTo(user);
  if (query.priority) where.priority = query.priority;

  const { items, total } = await repository.list(where, skip, limit);
  return { items, meta: buildMeta(page, limit, total) };
};

const getVisible = async (user, id) => {
  const announcement = await repository.findOne({ id, ...visibleTo(user) });
  if (!announcement) throw new ApiError(404, 'Announcement not found');
  return announcement;
};

const create = async (admin, input) => {
  return repository.create({
    author_id: admin.id,
    title: input.title,
    content: input.content,
    priority: input.priority,
    status: input.status,
    published_at: input.published_at,
    // not provided -> the admin's own university; null -> all universities
    university_id: input.university_id === undefined ? admin.university_id : input.university_id,
  });
};

const update = async (id, input) => repository.update(id, input);

const remove = async (id) => repository.remove(id);

module.exports = { listVisible, getVisible, create, update, remove };