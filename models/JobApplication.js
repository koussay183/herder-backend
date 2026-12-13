const mongoose = require('mongoose');

const jobApplicationSchema = new mongoose.Schema({
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true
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
  files: [{
    type: {
      type: String,
      enum: ['cv', 'other'],
      required: true
    },
    url: {
      type: String,
      required: true
    },
    meta: {
      originalName: String,
      size: Number,
      mimetype: String,
      publicId: String // Cloudinary public ID for deletion
    }
  }],
  coverLetter: {
    type: String,
    maxlength: 2000
  },
  referenceId: {
    type: String,
    unique: true,
    required: true
  },
  status: {
    type: String,
    enum: ['new', 'reviewed', 'shortlisted', 'rejected', 'hired'],
    default: 'new'
  },
  ip: String,
  userAgent: String,
  notes: String // Admin notes
}, {
  timestamps: true
});

// Pre-save middleware to generate reference ID
jobApplicationSchema.pre('save', function(next) {
  if (!this.referenceId) {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomId = Math.random().toString(36).substr(2, 6).toUpperCase();
    this.referenceId = `JOB-${date}-${randomId}`;
  }
  next();
});

// Indexes
jobApplicationSchema.index({ jobId: 1, createdAt: -1 });
jobApplicationSchema.index({ 'applicant.email': 1 });
jobApplicationSchema.index({ status: 1, createdAt: -1 });
jobApplicationSchema.index({ ip: 1, createdAt: -1 });

module.exports = mongoose.model('JobApplication', jobApplicationSchema);
