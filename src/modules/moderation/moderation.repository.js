const prisma = require('../../config/database');

const transaction = (fn) => prisma.$transaction(fn, { maxWait: 5000, timeout: 15000 });

const personSelect = { id: true, full_name: true, email: true, avatar_path: true };

// "model" always comes from the fixed target map in the service, never from request data.
const findTarget = (model, select, id, db = prisma) => db[model].findUnique({ where: { id }, select });
const setStatus = (model, id, status, db = prisma) => db[model].update({ where: { id }, data: { status } });
const deleteRow = (model, id, db = prisma) => db[model].delete({ where: { id } });

const findConversationMembership = (conversationId, userId) =>
  prisma.conversation_members.findUnique({
    where: { conversation_id_user_id: { conversation_id: conversationId, user_id: userId } },
  });

const findOpenReport = (where) =>
  prisma.reports.findFirst({ where: { ...where, status: { in: ['open', 'reviewing'] } }, select: { id: true } });

const createReport = (data) =>
  prisma.reports.create({
    data,
    select: { id: true, content_type: true, content_id: true, reason: true, status: true, created_at: true },
  });

const findReports = async ({ where, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.reports.findMany({
      where,
      skip,
      take,
      orderBy: [{ created_at: 'desc' }],
      include: {
        reporter: { select: personSelect },
        reported_user: { select: personSelect },
        _count: { select: { actions: true } },
      },
    }),
    prisma.reports.count({ where }),
  ]);
  return { items, total };
};

const findReportById = (id, db = prisma) =>
  db.reports.findUnique({
    where: { id },
    include: {
      reporter: { select: personSelect },
      reported_user: { select: personSelect },
      actions: {
        orderBy: [{ created_at: 'desc' }],
        include: { admin: { select: { id: true, full_name: true } } },
      },
    },
  });

const updateReportStatus = (id, status, db = prisma) => db.reports.update({ where: { id }, data: { status } });

const findActions = async ({ where, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.moderation_actions.findMany({
      where,
      skip,
      take,
      orderBy: [{ created_at: 'desc' }],
      include: {
        admin: { select: { id: true, full_name: true } },
        report: { select: { id: true, content_type: true, content_id: true, status: true } },
      },
    }),
    prisma.moderation_actions.count({ where }),
  ]);
  return { items, total };
};

const createAction = (data, db = prisma) =>
  db.moderation_actions.create({
    data,
    include: {
      admin: { select: { id: true, full_name: true } },
      report: { select: { id: true, content_type: true, content_id: true, status: true } },
    },
  });

const findProfile = (id, db = prisma) =>
  db.profiles.findUnique({ where: { id }, select: { id: true, account_status: true } });

const hasAdminRole = async (userId, db = prisma) =>
  Boolean(await db.user_roles.findFirst({ where: { user_id: userId, role: 'admin' }, select: { id: true } }));

const suspendProfile = (id, db = prisma) =>
  db.profiles.update({ where: { id }, data: { account_status: 'suspended' } });

const createNotification = (data, db = prisma) => db.notifications.create({ data });

module.exports = {
  transaction,
  findTarget,
  setStatus,
  deleteRow,
  findConversationMembership,
  findOpenReport,
  createReport,
  findReports,
  findReportById,
  updateReportStatus,
  findActions,
  createAction,
  findProfile,
  hasAdminRole,
  suspendProfile,
  createNotification,
};
