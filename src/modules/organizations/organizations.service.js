const repository = require('./organizations.repository');
const ApiError = require('../../utils/ApiError');
const notificationsService = require('../notifications/notifications.service');

// Joining is instant for now. The API catalogue has no endpoint for approving
// requests, so change this to 'pending' only after an approval endpoint is agreed.
const JOIN_STATUS = 'active';

const isAdmin = (user) => user.roles.includes('admin');
const isUniqueViolation = (err) => err && err.code === 'P2002';

// Students see organizations from their own university, plus ones with no university set.
const universityScope = (user) =>
  user.university_id ? { OR: [{ university_id: user.university_id }, { university_id: null }] } : {};

const contains = (field, value) => ({ [field]: { contains: value, mode: 'insensitive' } });

const withCount = (org) => {
  const { _count, members, ...rest } = org;
  const shaped = { ...rest, member_count: _count.members };
  if (members) {
    shaped.my_role = members.length ? members[0].role : null;
    shaped.my_membership_status = members.length ? members[0].membership_status : null;
  }
  return shaped;
};

const isActiveOrgAdmin = (membership) =>
  Boolean(membership && membership.role === 'admin' && membership.membership_status === 'active');

const list = async (user, query, { skip, limit }) => {
  const and = [universityScope(user)];
  if (query.search) and.push({ OR: [contains('name', query.search), contains('description', query.search)] });
  const { items, total } = await repository.findMany({
    where: { status: 'active', AND: and },
    orderBy: query.sort === 'name' ? [{ name: 'asc' }] : [{ created_at: 'desc' }],
    skip,
    take: limit,
  });
  return { items: items.map(withCount), total };
};

const listMine = async (user, query, { skip, limit }) => {
  const { items, total } = await repository.findMine({ studentId: user.id, role: query.role, skip, take: limit });
  return { items: items.map(withCount), total };
};

const getById = async (user, id) => {
  const org = await repository.findById(id);
  if (!org) throw new ApiError(404, 'Organization not found');
  const membership = await repository.findMembership(id, user.id);
  const privileged = isAdmin(user);
  const canSee =
    org.status === 'active' ||
    privileged ||
    (org.status !== 'hidden' && (org.created_by === user.id || Boolean(membership)));
  if (!canSee) throw new ApiError(404, 'Organization not found');
  return {
    ...withCount(org),
    my_role: membership ? membership.role : null,
    my_membership_status: membership ? membership.membership_status : null,
  };
};

// Loads an organization and makes sure the user is one of its admins.
const getManagedOrg = async (user, id) => {
  const org = await repository.findById(id);
  if (!org) throw new ApiError(404, 'Organization not found');
  const membership = await repository.findMembership(id, user.id);
  if (!isActiveOrgAdmin(membership)) {
    throw new ApiError(403, 'Only organization admins can do this');
  }
  if (org.status === 'hidden') throw new ApiError(403, 'This organization has been hidden by moderators');
  return org;
};

const createOrganization = async (user, input) => {
  // created_by and university_id come from the verified user, never the request body.
  const org = await repository.create({
    ...input,
    created_by: user.id,
    university_id: user.university_id || null,
    status: 'active',
  });
  return { ...withCount(org), my_role: 'admin', my_membership_status: 'active' };
};

const updateOrganization = async (user, id, input) => {
  await getManagedOrg(user, id);
  return withCount(await repository.update(id, input));
};

// Only the creator (or a platform admin) can delete an organization.
const deleteOrganization = async (user, id) => {
  const org = await repository.findById(id);
  if (!org) throw new ApiError(404, 'Organization not found');
  if (org.created_by !== user.id && !isAdmin(user)) {
    throw new ApiError(403, 'Only the organization creator can delete it');
  }
  await repository.remove(id);
};

const join = async (user, id) => {
  const org = await repository.findById(id);
  if (!org || org.status !== 'active') throw new ApiError(404, 'Organization not found');

  const existing = await repository.findMembership(id, user.id);
  if (existing && existing.membership_status === 'active') {
    throw new ApiError(409, 'You are already a member of this organization');
  }
  if (existing && existing.membership_status === 'pending') {
    throw new ApiError(409, 'Your request to join is already pending');
  }

  let membership;
  try {
    membership = existing
      ? await repository.setMembershipStatus(existing.id, JOIN_STATUS)
      : await repository.createMembership({
          organization_id: id,
          student_id: user.id,
          role: 'member',
          membership_status: JOIN_STATUS,
        });
  } catch (err) {
    if (isUniqueViolation(err)) throw new ApiError(409, 'You are already a member of this organization');
    throw err;
  }

  // Tell the person who runs the club. A failed notification must never undo the join.
  if (org.created_by && org.created_by !== user.id) {
    notificationsService
      .notify({ userId: org.created_by, type: 'system', title: 'New member in your club', message: (user.full_name || 'A student') + ' joined ' + org.name, referenceId: id })
      .catch((err) => console.error('Could not create the join notification:', err.message));
  }
  return membership;
};

const leave = async (user, id) => {
  const org = await repository.findById(id);
  if (!org) throw new ApiError(404, 'Organization not found');
  const membership = await repository.findMembership(id, user.id);
  if (!membership) throw new ApiError(404, 'You are not a member of this organization');

  if (isActiveOrgAdmin(membership) && (await repository.countActiveAdmins(id)) <= 1) {
    throw new ApiError(409, 'You are the only admin. Delete or archive the organization instead of leaving');
  }
  await repository.deleteMembership(membership.id);
};

const listMembers = async (user, id, { skip, limit }) => {
  const org = await repository.findById(id);
  if (!org) throw new ApiError(404, 'Organization not found');
  const membership = await repository.findMembership(id, user.id);
  const isActiveMember = membership && membership.membership_status === 'active';
  if (!isActiveMember && !isAdmin(user)) {
    throw new ApiError(403, 'Only organization members can view the member list');
  }
  const { items, total } = await repository.findMembers({
    where: { organization_id: id, membership_status: 'active' },
    skip,
    take: limit,
  });
  return {
    items: items.map((m) => ({
      student: m.student,
      role: m.role,
      membership_status: m.membership_status,
      joined_at: m.created_at,
    })),
    total,
  };
};

module.exports = {
  list,
  listMine,
  getById,
  createOrganization,
  updateOrganization,
  deleteOrganization,
  join,
  leave,
  listMembers,
};
