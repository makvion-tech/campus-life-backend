const prisma = require('../../config/database');

const publicProfile = { id: true, full_name: true, avatar_path: true, department: true, faculty: true, level: true };

const orgInclude = {
  creator: { select: { id: true, full_name: true, avatar_path: true } },
  _count: { select: { members: { where: { membership_status: 'active' } } } },
};

const findMany = async ({ where, orderBy, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.organizations.findMany({ where, orderBy, skip, take, include: orgInclude }),
    prisma.organizations.count({ where }),
  ]);
  return { items, total };
};

// Organizations the student manages or has joined, with the student's own membership attached.
const findMine = async ({ studentId, role, skip, take }) => {
  const memberFilter = { student_id: studentId, membership_status: { in: ['active', 'pending'] } };
  if (role) memberFilter.role = role;
  const where = { members: { some: memberFilter } };
  const [items, total] = await prisma.$transaction([
    prisma.organizations.findMany({
      where,
      skip,
      take,
      orderBy: [{ created_at: 'desc' }],
      include: {
        ...orgInclude,
        members: { where: { student_id: studentId }, select: { role: true, membership_status: true } },
      },
    }),
    prisma.organizations.count({ where }),
  ]);
  return { items, total };
};

const findById = (id) => prisma.organizations.findUnique({ where: { id }, include: orgInclude });

// The organization and its creator's admin membership are created in one atomic operation.
const create = (data) =>
  prisma.organizations.create({
    data: {
      ...data,
      members: { create: { student_id: data.created_by, role: 'admin', membership_status: 'active' } },
    },
    include: orgInclude,
  });

const update = (id, data) => prisma.organizations.update({ where: { id }, data, include: orgInclude });
const remove = (id) => prisma.organizations.delete({ where: { id } });

const findMembership = (organizationId, studentId) =>
  prisma.organization_members.findUnique({
    where: { organization_id_student_id: { organization_id: organizationId, student_id: studentId } },
  });

const createMembership = (data) => prisma.organization_members.create({ data });
const setMembershipStatus = (id, membership_status) =>
  prisma.organization_members.update({ where: { id }, data: { membership_status } });
const deleteMembership = (id) => prisma.organization_members.delete({ where: { id } });

const countActiveAdmins = (organizationId) =>
  prisma.organization_members.count({
    where: { organization_id: organizationId, role: 'admin', membership_status: 'active' },
  });

const findMembers = async ({ where, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.organization_members.findMany({
      where,
      skip,
      take,
      orderBy: [{ role: 'asc' }, { created_at: 'asc' }],
      include: { student: { select: publicProfile } },
    }),
    prisma.organization_members.count({ where }),
  ]);
  return { items, total };
};

module.exports = {
  findMany,
  findMine,
  findById,
  create,
  update,
  remove,
  findMembership,
  createMembership,
  setMembershipStatus,
  deleteMembership,
  countActiveAdmins,
  findMembers,
};
