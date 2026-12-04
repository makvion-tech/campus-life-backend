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

// Creates a notification for a user. Skips it if the user turned that type off (verification is always sent).
// Pass `tx` to write inside the caller's transaction. Returns the row, or null if skipped.
const notify = async ({ userId, type, title, message, referenceId = null }, tx) => {
  if (!TYPES.includes(type)) throw new Error(`Invalid notification type: ${type}`);
  if (!userId || !title || !message) throw new Error('notify requires userId, title and message');

  const pref = await repository.findPreference(userId, type, tx);
  if (type !== 'verification' && pref && pref.enabled === false) return null;

  return repository.create(
    { user_id: userId, type, title, message, reference_id: referenceId },
    tx
  );
};

module.exports = { list, unreadCount, markRead, markAllRead, getPreferences, updatePreferences, notify };
