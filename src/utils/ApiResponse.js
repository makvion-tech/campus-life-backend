const sendSuccess = (
  res,
  { statusCode = 200, message = 'Request successful', data = null, meta = null } = {}
) => {
  return res.status(statusCode).json({ success: true, message, data, meta });
};

module.exports = { sendSuccess };