const authService = require('../services/authService');
const respond = require('../utils/respond');

exports.register = async (req, res) => {
  const data = await authService.register(req.validated.body);
  respond(res, 201, 'Registration successful', data);
};

exports.login = async (req, res) => {
  const data = await authService.login(req.validated.body);
  respond(res, 200, 'Login successful', data);
};

exports.me = (req, res) => {
  respond(res, 200, 'Profile retrieved', authService.toPublicUser(req.user));
};
