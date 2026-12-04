const repository = require('./admin.repository');
const ApiError = require('../../utils/ApiError');
const { getPagination, buildMeta } = require('../../utils/pagination');
const { STATUSES } = require('./admin.validation');

const format = (user) => ({ ...user, roles: user.roles.map((r) => r.role) });

const getDashboard = async () => {
  const [counts, pendingVerifications, openReports] = await Promise.all([
    Promise.all(STATUSES.map((status) => repository.countUsers({ account_status: status }))),
    repository.countPendingVerifications(),
    repository.countOpenReports(),
  ]);
  const users = Object.fromEntries(STATUSES.map((status, i) => [status, counts[i]]));
  users.total = counts.reduce((sum, n) => sum + n, 0);
  return { users, pending_verifications: pendingVerifications, open_reports: openReports };
};

const listUsers = async (query) => {
  const { page, limit, skip } = getPagination(query);
  const where = {};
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

const getUser = async (id) => {
  const user = await repository.findUser(id);
  if (!user) throw new ApiError(404, 'User not found');
  return format(user);
};

const changeStatus = async (admin, id, status) => {
  if (id === admin.id) {
    throw new ApiError(403, 'You cannot change your own account status');
  }
  await getUser(id);
  return format(await repository.updateStatus(id, status));
};

module.exports = { getDashboard, listUsers, getUser, changeStatus };
