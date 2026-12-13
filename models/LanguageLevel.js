const mongoose = require('mongoose');

const languageLevelSchema = new mongoose.Schema({
  languageId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Language',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50 // e.g., A1, A1.1, A1.2, B2 Advanced, etc.
  },
  description: {
    type: String,
    required: true,
    maxlength: 2000
  },
  level: {
    code: {
      type: String,
      required: true,
      trim: true // e.g., "A1.1", "B2.2", "TOEFL", "IELTS"
    },
    category: {
      type: String,
      enum: ['beginner', 'elementary', 'intermediate', 'upper-intermediate', 'advanced', 'proficiency', 'test-preparation'],
      required: true
    },
    cefr: {
      type: String,
      enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
    },
    testType: {
      type: String,
      enum: ['TOEFL', 'IELTS', 'TOEIC', 'DELF', 'DALF', 'TCF', 'TEF', 'GOETHE', 'TESTDAF', 'TELC'],
      required: function() { return this.category === 'test-preparation'; }
    }
  },
  prerequisites: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Level'
  }],
  learningObjectives: [String],
  courseContent: {
    topics: [String],
    skills: [{
      type: String,
      enum: ['speaking', 'listening', 'reading', 'writing', 'grammar', 'vocabulary', 'test-taking', 'exam-strategies']
    }],
    materials: [String]
  },
  certification: {
    provides: {
      type: Boolean,
      default: false
    },
    type: String, // e.g., "Certificate of Completion"
    recognizedBy: [String] // e.g., ["Ministry of Education", "European Council"]
  },
  // Automatically calculated fields from sessions
  pricingRange: {
    min: Number,
    max: Number,
    average: Number,
    currency: {
      type: String,
      default: 'TND'
    }
  },
  durationStats: {
    minHours: Number,
    maxHours: Number,
    averageHours: Number,
    minWeeks: Number,
    maxWeeks: Number,
    averageWeeks: Number,
    totalSessions: {
      type: Number,
      default: 0
    }
  },
  visible: {
    type: Boolean,
    default: true
  },
  featured: {
    type: Boolean,
    default: false
  },
  active: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for fast lookups
languageLevelSchema.index({ languageId: 1, visible: 1, active: 1 });
languageLevelSchema.index({ languageId: 1, 'level.code': 1 });
languageLevelSchema.index({ visible: 1, active: 1 });
languageLevelSchema.index({ 'level.category': 1 });
languageLevelSchema.index({ featured: -1, createdAt: -1 });

// Virtual for available sessions count
languageLevelSchema.virtual('sessionCount', {
  ref: 'Session',
  localField: '_id',
  foreignField: 'levelId',
  count: true,
  match: { visible: true, status: { $in: ['scheduled', 'active'] } }
});

// Virtual for upcoming sessions
languageLevelSchema.virtual('upcomingSessions', {
  ref: 'Session',
  localField: '_id',
  foreignField: 'levelId',
  match: function() {
    return { 
      visible: true, 
      status: 'scheduled',
      'schedule.startDate': { $gte: new Date() }
    };
  },
  options: { 
    sort: { 'schedule.startDate': 1 },
    limit: 5 
  }
});

// Method to get next available session
languageLevelSchema.methods.getNextSession = async function() {
  const Session = mongoose.model('Session');
  return await Session.findOne({
    levelId: this._id,
    visible: true,
    status: 'scheduled',
    'schedule.startDate': { $gte: new Date() },
    $expr: { $lt: ['$capacity.currentEnrollment', '$capacity.maxStudents'] }
  }).sort({ 'schedule.startDate': 1 });
};

// Method to check if level has prerequisites met
languageLevelSchema.methods.checkPrerequisites = function(completedLevels) {
  if (!this.prerequisites || this.prerequisites.length === 0) {
    return { met: true, missing: [] };
  }
  
  const completedIds = completedLevels.map(level => level.toString());
  const missing = this.prerequisites.filter(prereq => 
    !completedIds.includes(prereq.toString())
  );
  
  return {
    met: missing.length === 0,
    missing
  };
};

// Static method to get levels by language with sessions
languageLevelSchema.statics.getWithSessions = function(languageId) {
  return this.find({ 
    languageId, 
    visible: true, 
    active: true 
  }).populate('upcomingSessions');
};

// Method to calculate pricing range based on sessions
// Method to calculate and update pricing range from sessions
languageLevelSchema.methods.updatePricingRange = async function() {
  const Session = mongoose.model('Session');
  
  const sessions = await Session.find({
    levelId: this._id,
    visible: true,
    status: { $in: ['scheduled', 'active'] }
  }).select('pricing');
  
  if (sessions.length === 0) {
    this.pricingRange = undefined;
    return;
  }
  
  const prices = sessions
    .map(session => session.pricing?.amount)
    .filter(price => price != null)
    .sort((a, b) => a - b);
  
  if (prices.length === 0) {
    this.pricingRange = undefined;
    return;
  }
  
  this.pricingRange = {
    min: prices[0],
    max: prices[prices.length - 1],
    currency: sessions[0].pricing?.currency || 'TND',
    average: Math.round(prices.reduce((sum, price) => sum + price, 0) / prices.length)
  };
};

// Method to calculate and update duration stats from sessions
languageLevelSchema.methods.updateDurationStats = async function() {
  const Session = mongoose.model('Session');
  
  const sessions = await Session.find({
    levelId: this._id,
    visible: true,
    status: { $in: ['scheduled', 'active'] }
  }).select('duration');
  
  if (sessions.length === 0) {
    this.durationStats = { totalSessions: 0 };
    return;
  }
  
  const hours = sessions
    .map(session => session.duration?.totalHours)
    .filter(hours => hours != null)
    .sort((a, b) => a - b);
  
  const weeks = sessions
    .map(session => session.duration?.totalWeeks)
    .filter(weeks => weeks != null)
    .sort((a, b) => a - b);
  
  this.durationStats = {
    totalSessions: sessions.length
  };
  
  if (hours.length > 0) {
    this.durationStats.minHours = hours[0];
    this.durationStats.maxHours = hours[hours.length - 1];
    this.durationStats.averageHours = Math.round(hours.reduce((sum, h) => sum + h, 0) / hours.length);
  }
  
  if (weeks.length > 0) {
    this.durationStats.minWeeks = weeks[0];
    this.durationStats.maxWeeks = weeks[weeks.length - 1];
    this.durationStats.averageWeeks = Math.round(weeks.reduce((sum, w) => sum + w, 0) / weeks.length);
  }
};

// Method to update all stats (pricing and duration)
languageLevelSchema.methods.updateStats = async function() {
  await this.updatePricingRange();
  await this.updateDurationStats();
  await this.save();
};

// Static method to update level stats when session changes
languageLevelSchema.statics.updateLevelStats = async function(levelId) {
  const level = await this.findById(levelId);
  if (level) {
    await level.updateStats();
  }
};

module.exports = mongoose.model('Level', languageLevelSchema);
