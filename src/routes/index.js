const router = require('express').Router();
const { sendSuccess } = require('../utils/ApiResponse');

router.get('/health', (req, res) => {
  sendSuccess(res, { message: 'Campus Life API is running', data: { status: 'ok' } });
});

router.use('/students', require('../modules/students/students.routes'));
router.use('/marketplace', require('../modules/marketplace/marketplace.routes'));
router.use('/events', require('../modules/events/events.routes'));
router.use('/services', require('../modules/services/services.routes'));
router.use('/food-vendors', require('../modules/foodVendors/foodVendors.routes'));
router.use('/accommodations', require('../modules/accommodation/accommodation.routes'));
router.use('/roommates', require('../modules/roommates/roommates.routes'));
router.use('/opportunities', require('../modules/opportunities/opportunities.routes'));

// Each new module is registered here, one line per module.

module.exports = router;
