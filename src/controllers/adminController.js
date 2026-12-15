const User = require('../models/User');
const authService = require('../services/authService');
const urlService = require('../services/urlService');
const paginate = require('../utils/paginate');
const respond = require('../utils/respond');

exports.listUsers = async (req, res) => {
  const { page, limit } = req.validated.query;
  const [users, total] = await Promise.all([
    User.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(),
  ]);
  const data = paginate(users.map(authService.toPublicUser), total, { page, limit });
  respond(res, 200, 'Users retrieved', data);
};

exports.listUrls = async (req, res) => {
  const data = await urlService.listUrls({}, req.validated.query);
  respond(res, 200, 'All links retrieved', data);
};

exports.setUrlStatus = async (req, res) => {
  const data = await urlService.setStatus(req.validated.params.id, req.validated.body.isActive);
  respond(res, 200, 'Link status updated', data);
};
