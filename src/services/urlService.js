const crypto = require('crypto');
const env = require('../config/env');
const Url = require('../models/Url');
const Click = require('../models/Click');
const AppError = require('../utils/AppError');
const paginate = require('../utils/paginate');

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const RESERVED_CODES = ['api', 'api-docs', 'health', 'admin'];

const toPublicUrl = (url) => ({
  id: String(url._id),
  shortCode: url.shortCode,
  shortUrl: `${env.baseUrl}/${url.shortCode}`,
  originalUrl: url.originalUrl,
  clicks: url.clicks,
  isActive: url.isActive,
  disabledByAdmin: url.disabledByAdmin,
  expiresAt: url.expiresAt,
  lastClickedAt: url.lastClickedAt,
  createdAt: url.createdAt,
});

// Business rule: we do not shorten our own links (that could create redirect loops)
function checkDestination(originalUrl) {
  let host;
  try {
    host = new URL(originalUrl).host;
  } catch {
    throw new AppError(400, 'originalUrl is not a valid web address');
  }
  if (host === new URL(env.baseUrl).host) {
    throw new AppError(400, 'You cannot shorten a link that points to this service');
  }
}

const randomCode = (length = 7) =>
  Array.from({ length }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');

async function pickShortCode(customCode) {
  if (customCode) {
    if (RESERVED_CODES.includes(customCode.toLowerCase())) {
      throw new AppError(400, 'That custom code is reserved');
    }
    if (await Url.exists({ shortCode: customCode })) {
      throw new AppError(409, 'That custom code is already taken');
    }
    return customCode;
  }

  // Try a few times in the very unlikely case a random code is already used
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = randomCode();
    if (!(await Url.exists({ shortCode: code }))) return code;
  }
  throw new AppError(503, 'Could not create a short code, please try again');
}

// Finds a link and makes sure this user is allowed to touch it
async function findAllowed(id, user, { adminAllowed = false } = {}) {
  const url = await Url.findById(id);
  if (!url) throw new AppError(404, 'Link not found');

  const isOwner = String(url.owner) === String(user._id);
  if (!isOwner && !(adminAllowed && user.role === 'admin')) {
    throw new AppError(403, 'You do not have permission to access this link');
  }
  return url;
}

async function createUrl(user, { originalUrl, customCode, expiresAt }) {
  checkDestination(originalUrl);
  const shortCode = await pickShortCode(customCode);
  const url = await Url.create({ owner: user._id, originalUrl, shortCode, expiresAt });
  return toPublicUrl(url);
}

// Used by users (their own links) and by admins (all links)
async function listUrls(baseFilter, { page, limit, search, isActive }) {
  const filter = { ...baseFilter };
  if (isActive !== undefined) filter.isActive = isActive;
  if (search) {
    // Escape special characters so the search text is treated as plain text
    const text = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = { $regex: text, $options: 'i' };
    filter.$or = [{ originalUrl: match }, { shortCode: match }];
  }

  const [urls, total] = await Promise.all([
    Url.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Url.countDocuments(filter),
  ]);
  return paginate(urls.map(toPublicUrl), total, { page, limit });
}

async function getUrl(id, user) {
  return toPublicUrl(await findAllowed(id, user, { adminAllowed: true }));
}

async function updateUrl(id, user, changes) {
  const url = await findAllowed(id, user); // only the owner can edit
  if (url.disabledByAdmin) {
    throw new AppError(403, 'An administrator disabled this link, so it cannot be changed');
  }
  if (changes.originalUrl) checkDestination(changes.originalUrl);

  url.set(changes);
  await url.save();
  return toPublicUrl(url);
}

async function deleteUrl(id, user) {
  const url = await findAllowed(id, user, { adminAllowed: true });
  await Click.deleteMany({ url: url._id });
  await url.deleteOne();
}

async function getStats(id, user) {
  const url = await findAllowed(id, user, { adminAllowed: true });
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [recentClicks, daily] = await Promise.all([
    Click.find({ url: url._id }).sort({ createdAt: -1 }).limit(10),
    Click.aggregate([
      { $match: { url: url._id, createdAt: { $gte: sevenDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, clicks: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  return {
    shortCode: url.shortCode,
    totalClicks: url.clicks,
    lastClickedAt: url.lastClickedAt,
    clicksPerDay: daily.map((day) => ({ date: day._id, clicks: day.clicks })),
    recentClicks: recentClicks.map((c) => ({
      referrer: c.referrer,
      userAgent: c.userAgent,
      clickedAt: c.createdAt,
    })),
  };
}

// Someone visited a short link: check it, count the click, return where to send them
async function visit(shortCode, { referrer, userAgent }) {
  const url = await Url.findOne({ shortCode });
  if (!url) throw new AppError(404, 'Short link not found');
  if (!url.isActive) throw new AppError(410, 'This link has been disabled');
  if (url.expiresAt && url.expiresAt <= new Date()) throw new AppError(410, 'This link has expired');

  // $inc is safe even when many people click at the same moment
  await Url.updateOne({ _id: url._id }, { $inc: { clicks: 1 }, $set: { lastClickedAt: new Date() } });
  await Click.create({
    url: url._id,
    referrer: referrer?.slice(0, 500),
    userAgent: userAgent?.slice(0, 300),
  });
  return url.originalUrl;
}

async function setStatus(id, isActive) {
  const url = await Url.findById(id);
  if (!url) throw new AppError(404, 'Link not found');

  url.isActive = isActive;
  url.disabledByAdmin = !isActive;
  await url.save();
  return toPublicUrl(url);
}

module.exports = { createUrl, listUrls, getUrl, updateUrl, deleteUrl, getStats, visit, setStatus };
