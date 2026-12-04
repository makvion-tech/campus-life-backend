const repository = require('./notifications.repository');
const ApiError = require('../../utils/ApiError');
const { getPagination, buildMeta } = require('../../utils/pagination');
const { TYPES } = require('./notifications.validation');

// Every query includes user_id, so users only ever reach their own records.
const list = async (user, query) => {
  const { page, limit, skip } = getPagination(query);
  const where = { user_id: user.id };
  if (query.type) where.type = query.type;
  if (query.is_read) where.is_read = query.is_read === 'true';

  const { items, total } = await repository.list(where, skip, limit);
  return { items, meta: buildMeta(page, limit, total) };
};

const unreadCount = async (user) => ({
  count: await repository.count({ user_id: user.id, is_read: false }),
});

const markRead = async (user, id) => {
  const where = { id, user_id: user.id };
  await repository.markRead(where);
  const notification = await repository.findOne(where);
  if (!notification) throw new ApiError(404, 'Notification not found');
  return notification;
};

const markAllRead = async (user) => {
  const { count } = await repository.markRead({ user_id: user.id, is_read: false });
  return { updated: count };
};

// A type with no saved row is enabled by default.
const getPreferences = async (user) => {
  const saved = await repository.findPreferences(user.id);
  return TYPES.map((notification_type) => {
    const row = saved.find((p) => p.notification_type === notification_type);
    return { notification_type, enabled: row ? row.enabled : true };
  });
};

const updatePreferences = async (user, preferences) => {
  await repository.savePreferences(user.id, preferences);
  return getPreferences(user);
};

module.exports = { list, unreadCount, markRead, markAllRead, getPreferences, updatePreferences };
