const urlService = require('../services/urlService');
const respond = require('../utils/respond');

exports.create = async (req, res) => {
  const data = await urlService.createUrl(req.user, req.validated.body);
  respond(res, 201, 'Short link created', data);
};

exports.list = async (req, res) => {
  const data = await urlService.listUrls({ owner: req.user._id }, req.validated.query);
  respond(res, 200, 'Links retrieved', data);
};

exports.getOne = async (req, res) => {
  const data = await urlService.getUrl(req.validated.params.id, req.user);
  respond(res, 200, 'Link retrieved', data);
};

exports.update = async (req, res) => {
  const data = await urlService.updateUrl(req.validated.params.id, req.user, req.validated.body);
  respond(res, 200, 'Link updated', data);
};

exports.remove = async (req, res) => {
  await urlService.deleteUrl(req.validated.params.id, req.user);
  respond(res, 200, 'Link deleted');
};

exports.stats = async (req, res) => {
  const data = await urlService.getStats(req.validated.params.id, req.user);
  respond(res, 200, 'Statistics retrieved', data);
};

exports.redirect = async (req, res) => {
  const destination = await urlService.visit(req.params.code, {
    referrer: req.get('referer'),
    userAgent: req.get('user-agent'),
  });
  res.redirect(302, destination);
};
