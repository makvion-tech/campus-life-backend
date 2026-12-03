const rateLimit = require('express-rate-limit');

const createLimiter = (windowMs, limit) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, please try again later' },
  });

// 300 requests per 15 minutes per IP, for the whole API
const generalLimiter = createLimiter(15 * 60 * 1000, 300);

// Stricter, for abuse-prone routes later (messaging, reports)
const strictLimiter = createLimiter(15 * 60 * 1000, 30);

module.exports = { generalLimiter, strictLimiter };