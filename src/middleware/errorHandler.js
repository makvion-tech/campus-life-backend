const ApiError = require('../utils/ApiError');

// Express recognises an error handler by its 4 parameters. Keep all 4.
module.exports = (err, req, res, next) => {
  if (err instanceof ApiError) {
    const body = { success: false, message: err.message };
    if (err.errors) body.errors = err.errors;
    return res.status(err.statusCode).json(body);
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON in request body' });
  }

  // Prisma errors
  if (err.code === 'P2002') {
    return res.status(409).json({ success: false, message: 'This record already exists' });
  }
  if (err.code === 'P2003') {
    return res.status(400).json({ success: false, message: 'A related record does not exist' });
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ success: false, message: 'Record not found' });
  }

  console.error(err);
  return res.status(500).json({ success: false, message: 'Internal server error' });
};