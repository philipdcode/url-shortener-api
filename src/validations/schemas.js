const Joi = require('joi');

const email = Joi.string().trim().lowercase().email().required();
const originalUrl = Joi.string().trim().uri({ scheme: ['http', 'https'] }).max(2048);
const expiresAt = Joi.date().iso().greater('now');

const page = Joi.number().integer().min(1).default(1);
const limit = Joi.number().integer().min(1).max(100).default(10);

module.exports = {
  register: Joi.object({
    name: Joi.string().trim().min(2).max(60).required(),
    email,
    password: Joi.string().min(8).max(72).required(),
  }),

  login: Joi.object({
    email,
    password: Joi.string().max(72).required(),
  }),

  createUrl: Joi.object({
    originalUrl: originalUrl.required(),
    customCode: Joi.string()
      .pattern(/^[A-Za-z0-9_-]{4,20}$/)
      .messages({ 'string.pattern.base': 'customCode must be 4-20 letters, numbers, - or _' }),
    expiresAt,
  }),

  updateUrl: Joi.object({
    originalUrl,
    isActive: Joi.boolean(),
    expiresAt: expiresAt.allow(null), // null removes the expiry date
  }).min(1),

  setStatus: Joi.object({ isActive: Joi.boolean().required() }),

  idParam: Joi.object({ id: Joi.string().hex().length(24).required() }),

  listUrls: Joi.object({
    page,
    limit,
    search: Joi.string().trim().max(100),
    isActive: Joi.boolean(),
  }),

  listUsers: Joi.object({ page, limit }),
};
