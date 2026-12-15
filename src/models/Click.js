const mongoose = require('mongoose');

// One document for every visit to a short link
const clickSchema = new mongoose.Schema(
  {
    url: { type: mongoose.Schema.Types.ObjectId, ref: 'Url', required: true },
    referrer: { type: String, default: 'direct' },
    userAgent: { type: String, default: 'unknown' },
  },
  { timestamps: true }
);

clickSchema.index({ url: 1, createdAt: -1 });

module.exports = mongoose.model('Click', clickSchema);
