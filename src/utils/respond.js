// Every response in the API has the same shape: { success, message, data }
module.exports = (res, statusCode, message, data = null) =>
  res.status(statusCode).json({ success: statusCode < 400, message, data });
