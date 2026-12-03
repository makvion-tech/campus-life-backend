const router = require('express').Router();
const { sendSuccess } = require('../utils/ApiResponse');

router.get('/health', (req, res) => {
  sendSuccess(res, { message: 'Campus Life API is running', data: { status: 'ok' } });
});

router.use('/students', require('../modules/students/students.routes'));

// Each new module is registered here, one line per module.

module.exports = router;