const AppError = require('../utils/AppError');
const respond = require('../utils/respond');

const notFound = (req, res) => respond(res, 404, 'Route not found');

// All errors end up here. Express knows this is an error handler because it has 4 arguments.
const errorHandler = (err, req, res, next) => {
  if (err instanceof AppError) return respond(res, err.statusCode, err.message);
  if (err.type === 'entity.parse.failed') return respond(res, 400, 'Request body is not valid JSON');
  if (err.type === 'entity.too.large') return respond(res, 413, 'Request body is too large');
  if (err.code === 11000) return respond(res, 409, 'That record already exists');
  if (err.name === 'CastError') return respond(res, 400, 'Invalid ID or value');

  console.error(err); // full details stay on the server
  return respond(res, 500, 'Something went wrong on our side');
};

module.exports = { notFound, errorHandler };
