const prisma = require('../../config/database');

const userSelect = {
  id: true,
  full_name: true,
  email: true,
  department: true,
  level: true,
  university_id: true,
  account_status: true,
  created_at: true,
  roles: { select: { role: true } },
};

const detailSelect = {
  ...userSelect,
  phone: true,
  avatar_path: true,
  faculty: true,
  bio: true,
  updated_at: true,
};

const countUsers = (where) => prisma.profiles.count({ where });
const countPendingVerifications = (university_id) =>
  prisma.verification_requests.count({
    where: { status: 'pending', student: { university_id } },
  });
const countOpenReports = () => prisma.reports.count({ where: { status: 'open' } });

const listUsers = async (where, skip, take) => {
  const [items, total] = await Promise.all([
    prisma.profiles.findMany({ where, select: userSelect, orderBy: { created_at: 'desc' }, skip, take }),
    countUsers(where),
  ]);
  return { items, total };
};

const findUser = (id) => prisma.profiles.findUnique({ where: { id }, select: detailSelect });

const updateStatus = (id, status) =>
  prisma.profiles.update({ where: { id }, data: { account_status: status }, select: detailSelect });

module.exports = {
  countUsers,
  countPendingVerifications,
  countOpenReports,
  listUsers,
  findUser,
  updateStatus,
};
