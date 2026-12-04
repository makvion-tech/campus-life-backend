const router = require('express').Router();
const { sendSuccess } = require('../utils/ApiResponse');
const verificationRoutes = require('../modules/verification/verification.routes');

router.get('/health', (req, res) => {
  sendSuccess(res, { message: 'Campus Life API is running', data: { status: 'ok' } });
});

router.use('/students', require('../modules/students/students.routes'));
router.use('/verification', verificationRoutes.studentRoutes);
router.use('/admin/verifications', verificationRoutes.adminRoutes);

// Each new module is registered here.

module.exports = router;