const repository = require('./studyGroups.repository');
const ApiError = require('../../utils/ApiError');
const notificationsService = require('../notifications/notifications.service');

// Joining is instant for now. The API catalogue has no endpoint for approving
// requests, so change this to 'pending' only after an approval endpoint is agreed.
const JOIN_STATUS = 'active';

const isAdmin = (user) => user.roles.includes('admin');
const isUniqueViolation = (err) => err && err.code === 'P2002';

// Students see groups from their own university, plus groups with no university set.
const universityScope = (user) =>
  user.university_id ? { OR: [{ university_id: user.university_id }, { university_id: null }] } : {};

const contains = (field, value) => ({ [field]: { contains: value, mode: 'insensitive' } });

const withCount = (group) => {
  const { _count, members, ...rest } = group;
  const shaped = { ...rest, member_count: _count.members };
  if (members) shaped.my_membership_status = members.length ? members[0].membership_status : null;
  return shaped;
};

const list = async (user, query, { skip, limit }) => {
  const and = [universityScope(user)];
  if (query.subject) and.push({ subject: { equals: query.subject, mode: 'insensitive' } });
  if (query.search) {
    and.push({
      OR: [contains('name', query.search), contains('subject', query.search), contains('description', query.search)],
    });
  }
  const { items, total } = await repository.findMany({
    where: { status: 'active', AND: and },
    orderBy: query.sort === 'name' ? [{ name: 'asc' }] : [{ created_at: 'desc' }],
    skip,
    take: limit,
  });
  return { items: items.map(withCount), total };
};

const listMine = async (user, query, { skip, limit }) => {
  const { items, total } = await repository.findMine({
    studentId: user.id,
    membershipStatus: query.membership_status,
    skip,
    take: limit,
  });
  return { items: items.map(withCount), total };
};

const getById = async (user, id) => {
  const group = await repository.findById(id);
  if (!group) throw new ApiError(404, 'Study group not found');
  const membership = await repository.findMembership(id, user.id);
  if (group.status !== 'active' && group.creator_id !== user.id && !isAdmin(user) && !membership) {
    throw new ApiError(404, 'Study group not found');
  }
  return {
    ...withCount(group),
    my_membership_status: membership ? membership.membership_status : null,
  };
};

const getOwnedGroup = async (user, id) => {
  const group = await repository.findById(id);
  if (!group) throw new ApiError(404, 'Study group not found');
  if (group.creator_id !== user.id) throw new ApiError(403, 'You can only modify your own study groups');
  return group;
};

const createGroup = async (user, input) => {
  // creator_id and university_id come from the verified user, never the request body.
  const group = await repository.create({
    ...input,
    creator_id: user.id,
    university_id: user.university_id || null,
    status: 'active',
  });
  return { ...withCount(group), my_membership_status: 'active' };
};

const updateGroup = async (user, id, input) => {
  await getOwnedGroup(user, id);
  return withCount(await repository.update(id, input));
};

const deleteGroup = async (user, id) => {
  await getOwnedGroup(user, id);
  await repository.remove(id);
};

const join = async (user, id) => {
  const group = await repository.findById(id);
  if (!group || group.status !== 'active') throw new ApiError(404, 'Study group not found');

  const existing = await repository.findMembership(id, user.id);
  if (existing && existing.membership_status === 'active') {
    throw new ApiError(409, 'You are already a member of this group');
  }
  if (existing && existing.membership_status === 'pending') {
    throw new ApiError(409, 'Your request to join is already pending');
  }

  let membership;
  try {
    membership = existing
      ? await repository.setMembershipStatus(existing.id, JOIN_STATUS)
      : await repository.createMembership({ group_id: id, student_id: user.id, membership_status: JOIN_STATUS });
  } catch (err) {
    if (isUniqueViolation(err)) throw new ApiError(409, 'You are already a member of this group');
    throw err;
  }

  // Tell the person who runs the group. A failed notification must never undo the join.
  if (group.creator_id && group.creator_id !== user.id) {
    notificationsService
      .notify({ userId: group.creator_id, type: 'system', title: 'New member in your study group', message: (user.full_name || 'A student') + ' joined ' + group.name, referenceId: id })
      .catch((err) => console.error('Could not create the join notification:', err.message));
  }
  return membership;
};

const leave = async (user, id) => {
  const group = await repository.findById(id);
  if (!group) throw new ApiError(404, 'Study group not found');
  if (group.creator_id === user.id) {
    throw new ApiError(409, 'The creator cannot leave their own group. Archive or delete the group instead');
  }
  const membership = await repository.findMembership(id, user.id);
  if (!membership) throw new ApiError(404, 'You are not a member of this group');
  await repository.deleteMembership(membership.id);
};

const listMembers = async (user, id, { skip, limit }) => {
  const group = await repository.findById(id);
  if (!group) throw new ApiError(404, 'Study group not found');
  const membership = await repository.findMembership(id, user.id);
  const isActiveMember = membership && membership.membership_status === 'active';
  if (!isActiveMember && !isAdmin(user)) {
    throw new ApiError(403, 'Only group members can view the member list');
  }
  const { items, total } = await repository.findMembers({
    where: { group_id: id, membership_status: 'active' },
    skip,
    take: limit,
  });
  return {
    items: items.map((m) => ({
      student: m.student,
      membership_status: m.membership_status,
      is_creator: m.student_id === group.creator_id,
      joined_at: m.created_at,
    })),
    total,
  };
};

module.exports = { list, listMine, getById, createGroup, updateGroup, deleteGroup, join, leave, listMembers };
