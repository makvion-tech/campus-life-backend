const repository = require('./groupSpace.repository');
const ApiError = require('../../utils/ApiError');
const { getPagination, buildMeta } = require('../../utils/pagination');

// Every route goes through here first: only active members may read or write a group's chat and links.
const requireMember = async (user, groupType, groupId) => {
  const type = repository.TYPES[groupType];
  const group = await type.findGroup(groupId);
  if (!group || group.status !== 'active') throw new ApiError(404, 'Group not found');
  const membership = await type.findMembership(groupId, user.id);
  const isActive = membership && membership.membership_status === 'active';
  const manager = type.isManager(group, membership, user.id);
  if (!isActive && !manager) throw new ApiError(403, 'Join this group to see its chat and resources');
  return { manager };
};

// A WhatsApp invite is shown to members as the group's own button, so only a manager may add one.
// Judged by the parsed host, so a port, a scheme, a capital letter or a trailing dot cannot get around it.
const isWhatsAppLink = (url) => {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/\.$/, '');
    return host === 'wa.me' || host.endsWith('.wa.me') || host === 'whatsapp.com' || host.endsWith('.whatsapp.com');
  } catch {
    return false;
  }
};

const listMessages = async (user, groupType, groupId, query) => {
  await requireMember(user, groupType, groupId);
  const { page, limit, skip } = getPagination(query);
  const { items, total } = await repository.listMessages(groupType, groupId, skip, limit);
  return { items, meta: buildMeta(page, limit, total) };
};

const sendMessage = async (user, groupType, groupId, input) => {
  await requireMember(user, groupType, groupId);
  // sender_id always comes from the verified user, never the request body.
  return repository.createMessage({ group_type: groupType, group_id: groupId, sender_id: user.id, content: input.content });
};

const deleteMessage = async (user, groupType, groupId, messageId) => {
  const { manager } = await requireMember(user, groupType, groupId);
  const message = await repository.findMessage(messageId);
  if (!message || message.group_id !== groupId || message.group_type !== groupType) throw new ApiError(404, 'Message not found');
  if (message.sender_id !== user.id && !manager) throw new ApiError(403, 'You can only delete your own messages');
  await repository.removeMessage(messageId);
};

const listResources = async (user, groupType, groupId, query) => {
  await requireMember(user, groupType, groupId);
  const { page, limit, skip } = getPagination(query);
  const { items, total } = await repository.listResources(groupType, groupId, skip, limit);
  return { items, meta: buildMeta(page, limit, total) };
};

const addResource = async (user, groupType, groupId, input) => {
  const { manager } = await requireMember(user, groupType, groupId);
  if (isWhatsAppLink(input.url) && !manager) throw new ApiError(403, 'Only a group manager can add the WhatsApp group link');
  return repository.createResource({ group_type: groupType, group_id: groupId, added_by: user.id, title: input.title, url: input.url, description: input.description || null });
};

const deleteResource = async (user, groupType, groupId, resourceId) => {
  const { manager } = await requireMember(user, groupType, groupId);
  const resource = await repository.findResource(resourceId);
  if (!resource || resource.group_id !== groupId || resource.group_type !== groupType) throw new ApiError(404, 'Resource not found');
  if (resource.added_by !== user.id && !manager) throw new ApiError(403, 'You can only remove resources you added');
  await repository.removeResource(resourceId);
};

module.exports = { requireMember, listMessages, sendMessage, deleteMessage, listResources, addResource, deleteResource };
