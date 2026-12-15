const mongoose = require('mongoose');

const urlSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    originalUrl: { type: String, required: true, maxlength: 2048 },
    shortCode: { type: String, required: true, unique: true },
    clicks: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
    disabledByAdmin: { type: Boolean, default: false },
    expiresAt: { type: Date, default: null },
    lastClickedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Speeds up "show my newest links"
urlSchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.model('Url', urlSchema);
