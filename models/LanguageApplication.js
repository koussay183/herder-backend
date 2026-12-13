const mongoose = require('mongoose');

const languageApplicationSchema = new mongoose.Schema({
  languageId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Language',
    required: true
  },
  levelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Level',
    required: true
  },
  sessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Session' // Optional - for session-specific applications
  },
  applicant: {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      trim: true
    },
    country: {
      type: String,
      required: true,
      trim: true
    }
  },
  referenceId: {
    type: String,
    unique: true,
    required: true
  },
  status: {
    type: String,
    enum: ['new', 'reviewed', 'approved', 'rejected', 'enrolled', 'waitlisted', 'completed'],
    default: 'new'
  },
  waitingListPosition: {
    type: Number,
    min: 1
  },
  message: {
    type: String,
    maxlength: 500
  },
  adminNote: {
    type: String,
    maxlength: 1000 // Internal notes for admins
  },
  ip: String,
  userAgent: String
}, {
  timestamps: true
});

// Pre-save middleware to generate reference ID
languageApplicationSchema.pre('save', function(next) {
  if (!this.referenceId) {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomId = Math.random().toString(36).substr(2, 6).toUpperCase();
    this.referenceId = `LANG-${date}-${randomId}`;
  }
  next();
});

// Indexes
languageApplicationSchema.index({ languageId: 1, createdAt: -1 });
languageApplicationSchema.index({ levelId: 1, createdAt: -1 });
languageApplicationSchema.index({ sessionId: 1, createdAt: -1 });
languageApplicationSchema.index({ 'applicant.email': 1 });
languageApplicationSchema.index({ status: 1, createdAt: -1 });
languageApplicationSchema.index({ waitingListPosition: 1 });

module.exports = mongoose.model('LanguageApplication', languageApplicationSchema);
