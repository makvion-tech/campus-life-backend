const prisma = require('../../config/database');

const participantSelect = { id: true, full_name: true, avatar_path: true };
const messageSelect = {
  id: true,
  conversation_id: true,
  sender_id: true,
  content: true,
  created_at: true,
  updated_at: true,
};

const conversationInclude = {
  members: { include: { user: { select: participantSelect } } },
  messages: { orderBy: [{ created_at: 'desc' }], take: 1, select: messageSelect },
};

const findProfile = (id) =>
  prisma.profiles.findUnique({
    where: { id },
    select: { id: true, account_status: true, full_name: true, avatar_path: true },
  });

const transaction = (fn) => prisma.$transaction(fn, { maxWait: 5000, timeout: 10000 });

// Serializes "find or create" for one pair of users so two simultaneous requests
// cannot create two conversations between the same people.
const lockPair = (key, db = prisma) => db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))`;

const findDirect = (userA, userB, db = prisma) =>
  db.conversations.findFirst({
    where: {
      conversation_type: 'direct',
      AND: [{ members: { some: { user_id: userA } } }, { members: { some: { user_id: userB } } }],
    },
    include: conversationInclude,
  });

const createDirect = (userA, userB, db = prisma) =>
  db.conversations.create({
    data: {
      conversation_type: 'direct',
      members: { create: [{ user_id: userA }, { user_id: userB }] },
    },
    include: conversationInclude,
  });

const findMembership = (conversationId, userId) =>
  prisma.conversation_members.findUnique({
    where: { conversation_id_user_id: { conversation_id: conversationId, user_id: userId } },
  });

const findConversationById = (id) => prisma.conversations.findUnique({ where: { id }, include: conversationInclude });

// Conversation ids of a user, each with the time of its latest message (or creation time).
const findActivityForUser = async (userId) => {
  const memberships = await prisma.conversation_members.findMany({
    where: { user_id: userId },
    select: { conversation_id: true, conversation: { select: { created_at: true } } },
  });
  const ids = memberships.map((m) => m.conversation_id);
  if (ids.length === 0) return [];

  const latest = await prisma.messages.groupBy({
    by: ['conversation_id'],
    where: { conversation_id: { in: ids } },
    _max: { created_at: true },
  });
  const lastByConversation = new Map(latest.map((l) => [l.conversation_id, l._max.created_at]));

  return memberships.map((m) => ({
    id: m.conversation_id,
    activity: lastByConversation.get(m.conversation_id) || m.conversation.created_at,
  }));
};

const findConversationsByIds = (ids) =>
  prisma.conversations.findMany({ where: { id: { in: ids } }, include: conversationInclude });

const findMessages = async ({ conversationId, skip, take }) => {
  const where = { conversation_id: conversationId };
  const [items, total] = await prisma.$transaction([
    prisma.messages.findMany({
      where,
      skip,
      take,
      orderBy: [{ created_at: 'desc' }],
      select: { ...messageSelect, sender: { select: participantSelect } },
    }),
    prisma.messages.count({ where }),
  ]);
  return { items, total };
};

const findMessageById = (id) => prisma.messages.findUnique({ where: { id }, select: messageSelect });
const createMessage = (data) => prisma.messages.create({ data, select: messageSelect });
const updateMessage = (id, data) => prisma.messages.update({ where: { id }, data, select: messageSelect });
const deleteMessage = (id) => prisma.messages.delete({ where: { id } });

module.exports = {
  findProfile,
  transaction,
  lockPair,
  findDirect,
  createDirect,
  findMembership,
  findConversationById,
  findActivityForUser,
  findConversationsByIds,
  findMessages,
  findMessageById,
  createMessage,
  updateMessage,
  deleteMessage,
};
