const prisma = require('../../config/database');

const personSelect = { id: true, full_name: true, avatar_path: true };

// The group and the membership table differ by type; everything else is shared.
const TYPES = {
  study_group: {
    findGroup: (id) => prisma.study_groups.findUnique({ where: { id }, select: { id: true, status: true, creator_id: true } }),
    findMembership: (id, userId) =>
      prisma.study_group_members.findUnique({ where: { group_id_student_id: { group_id: id, student_id: userId } }, select: { membership_status: true } }),
    isManager: (group, membership, userId) => group.creator_id === userId,
  },
  organization: {
    findGroup: (id) => prisma.organizations.findUnique({ where: { id }, select: { id: true, status: true, created_by: true } }),
    findMembership: (id, userId) =>
      prisma.organization_members.findFirst({ where: { organization_id: id, student_id: userId }, select: { membership_status: true, role: true } }),
    isManager: (group, membership, userId) => group.created_by === userId || (membership?.role === 'admin' && membership?.membership_status === 'active'),
  },
};

const withPeople = async (rows, field) => {
  const ids = [...new Set(rows.map((r) => r[field]))];
  const people = ids.length ? await prisma.profiles.findMany({ where: { id: { in: ids } }, select: personSelect }) : [];
  const byId = new Map(people.map((p) => [p.id, p]));
  return rows.map((r) => ({ ...r, [field === 'sender_id' ? 'sender' : 'added_by_person']: byId.get(r[field]) || null }));
};

const listMessages = async (groupType, groupId, skip, take) => {
  const where = { group_type: groupType, group_id: groupId };
  const [rows, total] = await prisma.$transaction([
    prisma.group_messages.findMany({ where, orderBy: [{ created_at: 'desc' }], skip, take }),
    prisma.group_messages.count({ where }),
  ]);
  return { items: await withPeople(rows, 'sender_id'), total };
};
const createMessage = async (data) => (await withPeople([await prisma.group_messages.create({ data })], 'sender_id'))[0];
const findMessage = (id) => prisma.group_messages.findUnique({ where: { id } });
const removeMessage = (id) => prisma.group_messages.delete({ where: { id } });

const listResources = async (groupType, groupId, skip, take) => {
  const where = { group_type: groupType, group_id: groupId };
  const [rows, total] = await prisma.$transaction([
    prisma.group_resources.findMany({ where, orderBy: [{ created_at: 'desc' }], skip, take }),
    prisma.group_resources.count({ where }),
  ]);
  return { items: await withPeople(rows, 'added_by'), total };
};
const createResource = async (data) => (await withPeople([await prisma.group_resources.create({ data })], 'added_by'))[0];
const findResource = (id) => prisma.group_resources.findUnique({ where: { id } });
const removeResource = (id) => prisma.group_resources.delete({ where: { id } });

module.exports = { TYPES, listMessages, createMessage, findMessage, removeMessage, listResources, createResource, findResource, removeResource };
