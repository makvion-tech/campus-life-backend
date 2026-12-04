const ApiError = require('../utils/ApiError');

// Usage: validate({ body: someZodSchema, params: otherSchema, query: anotherSchema })
const validate = (schemas) => (req, res, next) => {
  const errors = [];

  for (const source of ['body', 'params', 'query']) {
    if (!schemas[source]) continue;

    const input = source === 'body' ? req.body ?? {} : req[source];
    const result = schemas[source].safeParse(input);

    if (!result.success) {
      result.error.issues.forEach((issue) => {
        errors.push({ field: issue.path.join('.'), message: issue.message });
      });
    } else if (source === 'body') {
      req.body = result.data; // cleaned data; unknown fields are removed
    }
  }

  if (errors.length > 0) {
    return next(new ApiError(422, 'Validation failed', errors));
  }
  next();
};

module.exports = validate;