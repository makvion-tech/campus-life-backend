const repository = require('./dashboard.repository');
const announcements = require('../announcements/announcements.service');

const studentFields = [
  'id', 'full_name', 'email', 'avatar_path', 'university_id', 'department', 'faculty', 'level',
];

const getDashboard = async (user) => {
  const [verification, news, events, listings, posts, opportunities, unread] = await Promise.all([
    repository.latestVerification(user.id),
    announcements.listVisible(user, { limit: repository.LIMIT }),
    repository.upcomingEvents(user),
    repository.marketplaceListings(user),
    repository.communityPosts(user),
    repository.opportunities(user),
    repository.unreadCount(user.id),
  ]);

  return {
    student: Object.fromEntries(studentFields.map((field) => [field, user[field]])),
    verification_status: verification ? verification.status : 'not_submitted',
    announcements: news.items,
    upcoming_events: events,
    marketplace_listings: listings,
    community_posts: posts,
    opportunities,
    notifications: { unread_count: unread },
  };
};

module.exports = { getDashboard };
