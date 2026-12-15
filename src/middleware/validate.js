const AppError = require('../utils/AppError');

// Checks req.body, req.query or req.params against a Joi schema.
// The cleaned values are saved in req.validated.
module.exports = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source] ?? {}, { abortEarly: false });

  if (error) {
    const message = error.details.map((d) => d.message.replace(/"/g, '')).join('; ');
    throw new AppError(400, message);
  }

  req.validated = { ...req.validated, [source]: value };
  next();
};
