const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  levelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Level',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100 // e.g., "Session A1.1 (13 Septembre)"
  },
  type: {
    type: String,
    required: true,
    enum: ['online', 'in-person', 'hybrid'],
    default: 'online'
  },
  platform: {
    type: String,
    trim: true // e.g., "ZOOM", "Google Meet", "Classroom"
  },
  schedule: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    },
    daysOfWeek: [{
      type: String,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
      required: true
    }], // e.g., ['tuesday', 'thursday', 'saturday']
    timeSlot: {
      start: {
        type: String,
        required: true // e.g., "19:00"
      },
      end: {
        type: String,
        required: true // e.g., "22:00"
      }
    },
    sessionsPerWeek: {
      type: Number,
      required: true,
      min: 1,
      max: 7,
      default: 3
    }
  },
  duration: {
    totalHours: {
      type: Number,
      required: true,
      min: 1 // e.g., 40 hours
    },
    totalWeeks: {
      type: Number,
      required: true,
      min: 1 // e.g., 4 weeks
    },
    hoursPerSession: {
      type: Number,
      required: true,
      min: 0.5 // e.g., 3 hours per session
    }
  },
  pricing: {
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      required: true,
      default: 'TND',
      enum: ['TND', 'EUR', 'USD', 'GBP', 'CAD', 'AUD']
    },
    discountedAmount: {
      type: Number,
      min: 0
    },
    paymentOptions: [{
      type: String,
      enum: ['full', 'installments', 'monthly']
    }]
  },
  capacity: {
    maxStudents: {
      type: Number,
      required: true,
      min: 1,
      default: 20
    },
    currentEnrollment: {
      type: Number,
      default: 0,
      min: 0
    },
    waitingList: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  instructor: {
    name: String,
    qualifications: [String], // e.g., ["Certified", "Experienced"]
    experience: String
  },
  certification: {
    isStateCertified: {
      type: Boolean,
      default: false
    },
    certificationNumber: String, // State certification number
    certifyingBody: String // e.g., "Ministry of Education"
  },
  location: {
    address: String,
    city: String,
    country: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  materials: {
    included: [String], // e.g., ["Digital Book", "Exercise Materials"]
    requirements: [String] // e.g., ["Computer", "Internet Connection"]
  },
  status: {
    type: String,
    enum: ['scheduled', 'active', 'completed', 'cancelled', 'postponed'],
    default: 'scheduled'
  },
  visible: {
    type: Boolean,
    default: true
  },
  featured: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
sessionSchema.index({ levelId: 1, visible: 1 });
sessionSchema.index({ 'schedule.startDate': 1, status: 1 });
sessionSchema.index({ type: 1, visible: 1 });
sessionSchema.index({ status: 1, visible: 1 });
sessionSchema.index({ featured: -1, 'schedule.startDate': 1 });

// Virtual for available spots
sessionSchema.virtual('availableSpots').get(function() {
  return this.capacity.maxStudents - this.capacity.currentEnrollment;
});

// Virtual for session status
sessionSchema.virtual('isAvailable').get(function() {
  const now = new Date();
  return this.visible && 
         this.status === 'scheduled' && 
         this.schedule.startDate > now &&
         this.availableSpots > 0;
});

// Virtual for formatted schedule
sessionSchema.virtual('formattedSchedule').get(function() {
  const days = this.schedule.daysOfWeek.map(day => 
    day.charAt(0).toUpperCase() + day.slice(1)
  ).join(' - ');
  
  return {
    days,
    time: `${this.schedule.timeSlot.start} - ${this.schedule.timeSlot.end}`,
    frequency: `${this.schedule.sessionsPerWeek} séances/semaine`,
    duration: `${this.duration.totalHours} heures en ${this.duration.totalWeeks} semaines`
  };
});

// Method to check if session is full
sessionSchema.methods.isFull = function() {
  return this.capacity.currentEnrollment >= this.capacity.maxStudents;
};

// Method to enroll student
sessionSchema.methods.enrollStudent = function() {
  if (this.isFull()) {
    this.capacity.waitingList += 1;
    return { success: false, waitingList: true, position: this.capacity.waitingList };
  }
  
  this.capacity.currentEnrollment += 1;
  return { success: true, waitingList: false };
};

// Post-save hook to update level stats when session is created or updated
sessionSchema.post('save', async function(doc) {
  try {
    const LanguageLevel = mongoose.model('Level');
    await LanguageLevel.updateLevelStats(doc.levelId);
  } catch (error) {
    console.error('Error updating level stats after session save:', error);
  }
});

// Post-remove hook to update level stats when session is deleted
sessionSchema.post('remove', async function(doc) {
  try {
    const LanguageLevel = mongoose.model('Level');
    await LanguageLevel.updateLevelStats(doc.levelId);
  } catch (error) {
    console.error('Error updating level stats after session remove:', error);
  }
});

// Post-update hook to update level stats when session is updated
sessionSchema.post('findOneAndUpdate', async function(doc) {
  try {
    if (doc) {
      const LanguageLevel = mongoose.model('Level');
      await LanguageLevel.updateLevelStats(doc.levelId);
    }
  } catch (error) {
    console.error('Error updating level stats after session update:', error);
  }
});

module.exports = mongoose.model('Session', sessionSchema);
