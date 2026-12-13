const mongoose = require('mongoose');

// Helper function to create slug from title, city, and country
const createSlug = (title, city, country) => {
  const baseSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .trim();
  
  const locationSlug = `${city}-${country}`
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-');
  
  return `${baseSlug}-${locationSlug}`;
};

const jobSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  slug: {
    type: String,
    lowercase: true,
    trim: true
    // Removed required: true and unique: true
  },
  employmentType: {
    type: String,
    enum: ['full-time', 'part-time', 'contract', 'internship'],
    default: 'full-time'
  },
  experienceLevel: {
    type: String,
    enum: ['entry', 'mid', 'senior', 'executive'],
    default: 'mid'
  },
  status: {
    type: String,
    required: true,
    enum: ['draft', 'published', 'closed'],
    default: 'draft'
  },
  country: {
    type: String,
    required: true,
    trim: true
  },
  city: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    trim: true
  },
  salary: {
    type: {
      type: String,
      enum: ['range', 'fixed', 'experience-based'],
      default: 'range'
    },
    currency: {
      type: String,
      default: 'TND'
    },
    period: {
      type: String,
      enum: ['hourly', 'monthly', 'yearly'],
      default: 'monthly'
    },
    // For range type
    min: Number,
    max: Number,
    // For fixed type
    amount: Number,
    // For experience-based type (optional - if not provided, means negotiable)
    experienceBased: {
      entry: Number,
      mid: Number,
      senior: Number,
      executive: Number
    }
  },
  visaAssistance: {
    type: Boolean,
    default: false
  },
  description: {
    summary: {
      type: String,
      required: true,
      maxlength: 500
    },
    requirements: {
      type: String,
      required: true,
      maxlength: 2000
    },
    responsibilities: {
      type: String,
      required: true,
      maxlength: 2000
    },
    benefits: {
      type: String,
      maxlength: 1000
    }
  },
  applicationDeadline: Date,
  featured: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Pre-save middleware to auto-generate slug
jobSchema.pre('save', function(next) {
  if (!this.slug || this.isModified('title') || this.isModified('city') || this.isModified('country')) {
    this.slug = createSlug(this.title, this.city, this.country);
  }
  next();
});

// Indexes (removed unique constraint from slug)
jobSchema.index({ slug: 1 }); // Non-unique index for performance
jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ country: 1, city: 1 });
jobSchema.index({ category: 1 });
jobSchema.index({ featured: -1, createdAt: -1 });

// Text search index
jobSchema.index({
  title: 'text',
  'description.summary': 'text',
  'description.requirements': 'text',
  country: 'text',
  city: 'text',
  category: 'text'
});

module.exports = mongoose.model('Job', jobSchema);
