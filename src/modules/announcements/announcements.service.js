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
  const announcement = await repository.findOne({ id, OR: [visibleTo(user), { author_id: user.id }] });
  if (!announcement) throw new ApiError(404, 'Announcement not found');
  return announcement;
};

const canManage = (admin, a) =>
  a.university_id === admin.university_id ||
  (a.university_id === null && a.author_id === admin.id);

const getManageable = async (admin, id) => {
  const existing = await repository.findOne({ id });
  // 404, not 403, so admins can't probe other universities' announcements
  if (!existing || !canManage(admin, existing)) {
    throw new ApiError(404, 'Announcement not found');
  }
  return existing;
};

// Students post news in their own right, but an admin approves it before anyone else sees it.
const createNews = (user, input) =>
  repository.create({
    author_id: user.id,
    university_id: user.university_id || null,
    title: input.title,
    content: input.content,
    image_path: input.image_path ?? null,
    priority: 'normal',
    status: 'pending',
    published_at: null,
  });

// A student's own posts in every state, so they can see what is waiting or was turned down.
const listMine = async (user, query) => {
  const { page, limit, skip } = getPagination(query);
  const { items, total } = await repository.listByCreated({ author_id: user.id }, skip, limit);
  return { items, meta: buildMeta(page, limit, total) };
};

// Everything an admin can moderate for their university, with an optional status filter.
const listForAdmin = async (admin, query) => {
  const { page, limit, skip } = getPagination(query);
  const where = { OR: [{ university_id: admin.university_id }, { university_id: null, author_id: admin.id }] };
  if (query.status) where.status = query.status;
  const { items, total } = await repository.listByCreated(where, skip, limit);
  return { items, meta: buildMeta(page, limit, total) };
};

const getOwned = async (user, id) => {
  const existing = await repository.findOne({ id });
  if (!existing || existing.author_id !== user.id) throw new ApiError(404, 'News post not found');
  return existing;
};

// Any edit sends the story back for approval, so approved text cannot be swapped afterwards.
const updateOwn = async (user, id, input) => {
  await getOwned(user, id);
  return repository.update(id, { ...input, status: 'pending' });
};

const removeOwn = async (user, id) => {
  await getOwned(user, id);
  await repository.remove(id);
};

const create = async (admin, input) => {
  const university_id =
    input.university_id === undefined ? admin.university_id : input.university_id;

  if (university_id && university_id !== admin.university_id) {
    throw new ApiError(403, 'You can only post to your own university');
  }

  const unpublished = input.status === 'draft' || input.status === 'archived';
  const published_at = unpublished
    ? input.published_at ?? null
    : input.published_at ?? new Date();

  return repository.create({
    author_id: admin.id,
    title: input.title,
    content: input.content,
    image_path: input.image_path ?? null,
    priority: input.priority,
    status: input.status,
    published_at,
    university_id,
  });
};

const update = async (admin, id, input) => {
  const existing = await getManageable(admin, id);
  const data = { ...input };

  if (input.university_id && input.university_id !== admin.university_id) {
    throw new ApiError(403, 'You can only post to your own university');
  }

  if (input.published_at === undefined) {
    if (input.status === 'published' && existing.status !== 'published') {
      data.published_at = new Date(); // stamp when it actually goes live
    } else if (input.status === 'draft') {
      data.published_at = null;
    }
  }

  return repository.update(id, data);
};

const remove = async (admin, id) => {
  await getManageable(admin, id);
  return repository.remove(id);
};

module.exports = { listVisible, getVisible, create, update, remove, createNews, updateOwn, removeOwn, listMine, listForAdmin };