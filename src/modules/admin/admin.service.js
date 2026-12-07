const repository = require('./admin.repository');
const ApiError = require('../../utils/ApiError');
const { getPagination, buildMeta } = require('../../utils/pagination');
const { STATUSES } = require('./admin.validation');

const format = (user) => ({ ...user, roles: user.roles.map((r) => r.role) });

// An admin only sees and manages users of their own university.
const scope = (admin) => ({ university_id: admin.university_id });

const CONTENT_KEYS = ['marketplace', 'services', 'accommodation', 'events', 'community', 'study-groups', 'organizations', 'food-vendors', 'opportunities', 'roommates', 'news_pending'];

const getContentCounts = async (admin) => {
  const counts = await repository.countContent(admin.university_id || null);
  return Object.fromEntries(CONTENT_KEYS.map((key, i) => [key, counts[i]]));
};

const getDashboard = async (admin) => {
  const [counts, pendingVerifications, openReports] = await Promise.all([
    Promise.all(
      STATUSES.map((status) =>
        repository.countUsers({ account_status: status, ...scope(admin) })
      )
    ),
    repository.countPendingVerifications(),
    repository.countOpenReports(),
  ]);
  const users = Object.fromEntries(STATUSES.map((status, i) => [status, counts[i]]));
  users.total = counts.reduce((sum, n) => sum + n, 0);
  return { users, pending_verifications: pendingVerifications, open_reports: openReports };
};

const listUsers = async (admin, query) => {
  const { page, limit, skip } = getPagination(query);
  const where = { ...scope(admin) };
  if (query.status) where.account_status = query.status;
  const search = query.search?.trim();
  if (search) {
    where.OR = ['full_name', 'email'].map((field) => ({
      [field]: { contains: search, mode: 'insensitive' },
    }));
  }
  const { items, total } = await repository.listUsers(where, skip, limit);
  return { items: items.map(format), meta: buildMeta(page, limit, total) };
};

const getUser = async (admin, id) => {
  const user = await repository.findUser(id);
  // 404, not 403, so admins can't probe other universities' users
  if (!user || user.university_id !== admin.university_id) {
    throw new ApiError(404, 'User not found');
  }
  return format(user);
};

const changeStatus = async (admin, id, status) => {
  if (id === admin.id) {
    throw new ApiError(403, 'You cannot change your own account status');
  }
  await getUser(admin, id);
  return format(await repository.updateStatus(id, status));
};

module.exports = { getDashboard, getContentCounts, listUsers, getUser, changeStatus };