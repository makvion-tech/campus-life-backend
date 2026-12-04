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