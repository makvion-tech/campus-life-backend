const prisma = require('../../config/database');

const LIMIT = 5;
const personSelect = { id: true, full_name: true, avatar_path: true };

// Records shared by all universities, or belonging to the student's own.
const sameUniversity = (user) => ({
  OR: [{ university_id: null }, { university_id: user.university_id }],
});
const activeOwner = { account_status: 'active' };

const latestVerification = (userId) =>
  prisma.verification_requests.findFirst({
    where: { student_id: userId },
    orderBy: { created_at: 'desc' },
    select: { status: true },
  });

const upcomingEvents = (user) =>
  prisma.events.findMany({
    where: {
      status: 'published',
      start_date: { gte: new Date() },
      organizer: activeOwner,
      ...sameUniversity(user),
    },
    orderBy: { start_date: 'asc' },
    take: LIMIT,
  });

// Listings have no university_id, so the seller's university is used.
const marketplaceListings = (user) =>
  prisma.marketplace_listings.findMany({
    where: { status: 'active', seller: { ...activeOwner, ...sameUniversity(user) } },
    include: { images: { select: { storage_path: true } } },
    orderBy: { created_at: 'desc' },
    take: LIMIT,
  });

const communityPosts = (user) =>
  prisma.posts.findMany({
    where: { status: 'published', author: activeOwner, ...sameUniversity(user) },
    include: { author: { select: personSelect }, media: { select: { storage_path: true } } },
    orderBy: { created_at: 'desc' },
    take: LIMIT,
  });

const opportunities = (user) =>
  prisma.opportunities.findMany({
    where: {
      status: 'published',
      publisher: activeOwner,
      AND: [sameUniversity(user), { OR: [{ deadline: null }, { deadline: { gte: new Date() } }] }],
    },
    orderBy: { created_at: 'desc' },
    take: LIMIT,
  });

const unreadCount = (userId) =>
  prisma.notifications.count({ where: { user_id: userId, is_read: false } });

module.exports = {
  LIMIT,
  latestVerification,
  upcomingEvents,
  marketplaceListings,
  communityPosts,
  opportunities,
  unreadCount,
};
