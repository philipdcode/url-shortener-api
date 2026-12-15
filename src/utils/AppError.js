// An error we expect (bad input, not found, ...) with the HTTP status to send back
class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = AppError;
