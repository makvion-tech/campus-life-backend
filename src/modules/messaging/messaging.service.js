const repository = require('./messaging.repository');
const ApiError = require('../../utils/ApiError');
const notificationsService = require('../notifications/notifications.service');

// Conversations are one-to-one for the first release.
const shapeConversation = (conversation, viewerId) => {
  const { members, messages, ...rest } = conversation;
  const participants = members.map((m) => m.user);
  return {
    ...rest,
    participants,
    other_participant: participants.find((p) => p.id !== viewerId) || null,
    last_message: messages.length ? messages[0] : null,
  };
};

// Non-members get a 404, so nobody can find out which conversation ids exist.
const requireMembership = async (conversationId, userId) => {
  const membership = await repository.findMembership(conversationId, userId);
  if (!membership) throw new ApiError(404, 'Conversation not found');
};

const startConversation = async (user, otherUserId) => {
  if (otherUserId === user.id) {
    throw new ApiError(422, 'Validation failed', [
      { field: 'user_id', message: 'You cannot start a conversation with yourself' },
    ]);
  }
  const other = await repository.findProfile(otherUserId);
  if (!other || other.account_status !== 'active') throw new ApiError(404, 'User not found');

  const key = [user.id, otherUserId].sort().join(':');
  return repository.transaction(async (tx) => {
    await repository.lockPair(key, tx);
    const existing = await repository.findDirect(user.id, otherUserId, tx);
    if (existing) return { conversation: shapeConversation(existing, user.id), created: false };
    const created = await repository.createDirect(user.id, otherUserId, tx);
    return { conversation: shapeConversation(created, user.id), created: true };
  });
};

// Most recently active conversations first.
const listConversations = async (user, { skip, limit }) => {
  const activity = await repository.findActivityForUser(user.id);
  activity.sort((a, b) => b.activity - a.activity);

  const pageIds = activity.slice(skip, skip + limit).map((a) => a.id);
  if (pageIds.length === 0) return { items: [], total: activity.length };

  const conversations = await repository.findConversationsByIds(pageIds);
  const byId = new Map(conversations.map((c) => [c.id, c]));
  const items = pageIds.filter((id) => byId.has(id)).map((id) => shapeConversation(byId.get(id), user.id));
  return { items, total: activity.length };
};

const getConversation = async (user, id) => {
  await requireMembership(id, user.id);
  const conversation = await repository.findConversationById(id);
  if (!conversation) throw new ApiError(404, 'Conversation not found');
  return shapeConversation(conversation, user.id);
};

// Newest messages first. The frontend reverses the page for display and asks for page 2 to load older ones.
const listMessages = async (user, conversationId, { skip, limit }) => {
  await requireMembership(conversationId, user.id);
  return repository.findMessages({ conversationId, skip, take: limit });
};

const sendMessage = async (user, conversationId, input) => {
  await requireMembership(conversationId, user.id);
  // sender_id always comes from the verified user, never the request body.
  const message = await repository.createMessage({
    conversation_id: conversationId,
    sender_id: user.id,
    content: input.content,
  });
  await notifyRecipients(user, conversationId);
  return message;
};

// Tell the other person in the chat, without copying the text: a deleted or edited message must not live on in a notification.
// A failed notification must never lose the message itself.
const notifyRecipients = async (user, conversationId) => {
  try {
    const conversation = await repository.findConversationById(conversationId);
    const others = (conversation?.members || []).map((m) => m.user.id).filter((id) => id !== user.id);
    await Promise.all(
      others.map((userId) =>
        notificationsService.notify({
          userId,
          type: 'message',
          title: 'New message from ' + (user.full_name || 'a student'),
          message: 'Open the chat to read it.',
          referenceId: conversationId,
        })
      )
    );
  } catch (err) {
    console.error('Could not create the message notification:', err.message);
  }
};

const getOwnMessage = async (user, id) => {
  const message = await repository.findMessageById(id);
  if (!message) throw new ApiError(404, 'Message not found');
  await requireMembership(message.conversation_id, user.id).catch(() => {
    throw new ApiError(404, 'Message not found');
  });
  if (message.sender_id !== user.id) throw new ApiError(403, 'You can only modify your own messages');
  return message;
};

const editMessage = async (user, id, input) => {
  await getOwnMessage(user, id);
  return repository.updateMessage(id, { content: input.content });
};

const deleteMessage = async (user, id) => {
  await getOwnMessage(user, id);
  await repository.deleteMessage(id);
};

module.exports = {
  startConversation,
  listConversations,
  getConversation,
  listMessages,
  sendMessage,
  editMessage,
  deleteMessage,
};
