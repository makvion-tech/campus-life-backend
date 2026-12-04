const prisma = require('../../config/database');

const list = async (where, skip, take) => {
  const [items, total] = await Promise.all([
    prisma.notifications.findMany({ where, orderBy: { created_at: 'desc' }, skip, take }),
    prisma.notifications.count({ where }),
  ]);
  return { items, total };
};

const count = (where) => prisma.notifications.count({ where });

const findOne = (where) => prisma.notifications.findFirst({ where });

const markRead = (where) => prisma.notifications.updateMany({ where, data: { is_read: true } });

const findPreferences = (userId) =>
  prisma.notification_preferences.findMany({ where: { user_id: userId } });

const savePreferences = (userId, preferences) =>
  prisma.$transaction(
    preferences.map(({ notification_type, enabled }) =>
      prisma.notification_preferences.upsert({
        where: { user_id_notification_type: { user_id: userId, notification_type } },
        update: { enabled },
        create: { user_id: userId, notification_type, enabled },
      })
    )
  );

  // `client` is the prisma client by default, or a transaction client (tx).
const create = (data, client = prisma) => client.notifications.create({ data });

const findPreference = (userId, notification_type, client = prisma) =>
  client.notification_preferences.findUnique({
    where: { user_id_notification_type: { user_id: userId, notification_type } },
  });

module.exports = { list, count, findOne, markRead, findPreferences, savePreferences, findPreference, create };
