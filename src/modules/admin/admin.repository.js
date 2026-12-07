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
const countPendingVerifications = () =>
  prisma.verification_requests.count({ where: { status: 'pending' } });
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

// How much live content each feature holds. Tables that carry a university are counted for the admin's university.
const countContent = (uni) => {
  const inUni = uni ? { university_id: uni } : {};
  return prisma.$transaction([
    prisma.marketplace_listings.count({ where: { status: 'active' } }),
    prisma.service_listings.count({ where: { status: 'active' } }),
    prisma.accommodations.count({ where: { status: { in: ['active', 'full'] }, ...inUni } }),
    prisma.events.count({ where: { status: 'published', ...inUni } }),
    prisma.posts.count({ where: { status: 'published', ...inUni } }),
    prisma.study_groups.count({ where: { status: 'active', ...inUni } }),
    prisma.organizations.count({ where: { status: 'active', ...inUni } }),
    prisma.food_vendors.count({ where: { status: 'active', ...inUni } }),
    prisma.opportunities.count({ where: { status: 'published', ...inUni } }),
    prisma.roommate_listings.count({ where: { status: 'active' } }),
    prisma.announcements.count({ where: { status: 'pending', ...inUni } }),
  ]);
};

module.exports = {
  countContent,
  countUsers,
  countPendingVerifications,
  countOpenReports,
  listUsers,
  findUser,
  updateStatus,
};
