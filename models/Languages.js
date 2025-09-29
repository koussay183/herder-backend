const mongoose = require('mongoose');

const languageSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    maxlength: 2000
  },
  slogan: {
    type: String,
    maxlength: 200
  },
  objectives: [String],
  visible: {
    type: Boolean,
    default: true
  },
  meta: {
    title: String,
    description: String,
    keywords: [String]
  }
}, {
  timestamps: true
});

// Indexes
languageSchema.index({ slug: 1 }, { unique: true });
languageSchema.index({ visible: 1 });
languageSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Language', languageSchema);