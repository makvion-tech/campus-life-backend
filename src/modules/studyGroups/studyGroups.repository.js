const prisma = require('../../config/database');

const publicProfile = { id: true, full_name: true, avatar_path: true, department: true, faculty: true, level: true };

const groupInclude = {
  creator: { select: { id: true, full_name: true, avatar_path: true } },
  _count: { select: { members: { where: { membership_status: 'active' } } } },
};

const findMany = async ({ where, orderBy, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.study_groups.findMany({ where, orderBy, skip, take, include: groupInclude }),
    prisma.study_groups.count({ where }),
  ]);
  return { items, total };
};

// Groups the student belongs to, with the student's own membership status attached.
const findMine = async ({ studentId, membershipStatus, skip, take }) => {
  const memberFilter = membershipStatus
    ? { student_id: studentId, membership_status: membershipStatus }
    : { student_id: studentId, membership_status: { in: ['active', 'pending'] } };
  const where = { members: { some: memberFilter } };
  const [items, total] = await prisma.$transaction([
    prisma.study_groups.findMany({
      where,
      skip,
      take,
      orderBy: [{ created_at: 'desc' }],
      include: {
        ...groupInclude,
        members: { where: { student_id: studentId }, select: { membership_status: true } },
      },
    }),
    prisma.study_groups.count({ where }),
  ]);
  return { items, total };
};

const findById = (id) => prisma.study_groups.findUnique({ where: { id }, include: groupInclude });

// The group and its creator's own membership are created in one atomic operation.
const create = (data) =>
  prisma.study_groups.create({
    data: { ...data, members: { create: { student_id: data.creator_id, membership_status: 'active' } } },
    include: groupInclude,
  });

const update = (id, data) => prisma.study_groups.update({ where: { id }, data, include: groupInclude });
const remove = (id) => prisma.study_groups.delete({ where: { id } });

const findMembership = (groupId, studentId) =>
  prisma.study_group_members.findUnique({
    where: { group_id_student_id: { group_id: groupId, student_id: studentId } },
  });

const createMembership = (data) => prisma.study_group_members.create({ data });
const setMembershipStatus = (id, membership_status) =>
  prisma.study_group_members.update({ where: { id }, data: { membership_status } });
const deleteMembership = (id) => prisma.study_group_members.delete({ where: { id } });

const findMembers = async ({ where, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.study_group_members.findMany({
      where,
      skip,
      take,
      orderBy: [{ created_at: 'asc' }],
      include: { student: { select: publicProfile } },
    }),
    prisma.study_group_members.count({ where }),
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
  findMembers,
};
