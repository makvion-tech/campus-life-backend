const router = require('express').Router();
const { sendSuccess } = require('../utils/ApiResponse');
const verificationRoutes = require('../modules/verification/verification.routes');
const announcementRoutes = require('../modules/announcements/announcements.routes');
const dashboardRoutes = require('../modules/dashboard/dashboard.routes');
const adminRoutes = require('../modules/admin/admin.routes');
const directoryRoutes = require('../modules/directory/directory.routes');
const notificationRoutes = require('../modules/notifications/notifications.routes');

router.get('/health', (req, res) => {
  sendSuccess(res, { message: 'Campus Life API is running', data: { status: 'ok' } });
});

router.use('/students', require('../modules/students/students.routes'));

// From feature/delight-branch
router.use('/marketplace', require('../modules/marketplace/marketplace.routes'));
router.use('/events', require('../modules/events/events.routes'));
router.use('/services', require('../modules/services/services.routes'));
router.use('/food-vendors', require('../modules/foodVendors/foodVendors.routes'));
router.use('/accommodations', require('../modules/accommodation/accommodation.routes'));
router.use('/roommates', require('../modules/roommates/roommates.routes'));
router.use('/opportunities', require('../modules/opportunities/opportunities.routes'));
router.use('/study-groups', require('../modules/studyGroups/studyGroups.routes'));
router.use('/organizations', require('../modules/organizations/organizations.routes'));
// Chat and shared links inside a study group or a club (members only)
router.use('/study-groups/:groupId', require('../modules/groupSpace/groupSpace.routes')('study_group'));
router.use('/organizations/:groupId', require('../modules/groupSpace/groupSpace.routes')('organization'));
router.use('/vendors', require('../modules/vendors/vendors.routes'));
router.use('/posts', require('../modules/community/community.routes').postsRoutes);
router.use('/comments', require('../modules/community/community.routes').commentsRoutes);
router.use('/conversations', require('../modules/messaging/messaging.routes').conversationsRoutes);
router.use('/messages', require('../modules/messaging/messaging.routes').messagesRoutes);
router.use('/admin/reports', require('../modules/moderation/moderation.routes').reportsRoutes);
router.use('/admin/moderation', require('../modules/moderation/moderation.routes').moderationRoutes);

// From main
router.use('/verification', verificationRoutes.studentRoutes);
router.use('/admin/verifications', verificationRoutes.adminRoutes);
router.use('/announcements', announcementRoutes.publicRoutes);
router.use('/admin/announcements', announcementRoutes.adminRoutes);

router.use('/notifications', notificationRoutes);

router.use('/directory', directoryRoutes.publicRoutes);
router.use('/admin/directory', directoryRoutes.adminRoutes);

router.use('/admin', adminRoutes);

router.use('/dashboard', dashboardRoutes);

// Each new module is registered here.

module.exports = router;