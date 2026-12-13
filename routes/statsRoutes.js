const express = require('express');
const router = express.Router();

const {
  getDashboardStats,
  getLanguageApplicationsStats,
  getJobApplicationsStats,
  getJobsStats,
  getLanguagesStats,
  getContactStats,
  getComprehensiveStats
} = require('../controllers/statsController');

// ADMIN DASHBOARD STATS ROUTES

// Dashboard overview - main KPIs and summary
// GET /api/stats/dashboard
router.get('/dashboard', getDashboardStats);

// Language applications analytics
// GET /api/stats/language-applications?period=30
// Query params: period (days, default: 30)
router.get('/language-applications', getLanguageApplicationsStats);

// Job applications analytics  
// GET /api/stats/job-applications?period=30
// Query params: period (days, default: 30)
router.get('/job-applications', getJobApplicationsStats);

// Jobs analytics (all jobs data)
// GET /api/stats/jobs
router.get('/jobs', getJobsStats);

// Languages & levels analytics
// GET /api/stats/languages
router.get('/languages', getLanguagesStats);

// Contact form analytics
// GET /api/stats/contacts?period=30
// Query params: period (days, default: 30)
router.get('/contacts', getContactStats);

// Comprehensive analytics for advanced charts
// GET /api/stats/comprehensive?period=90
// Query params: period (days, default: 90)
router.get('/comprehensive', getComprehensiveStats);

// QUICK STATS ENDPOINTS (for widgets)

// Quick counts for dashboard widgets
router.get('/quick/counts', async (req, res) => {
  try {
    const Language = require('../models/Languages');
    const Job = require('../models/Job');
    const LanguageApplication = require('../models/LanguageApplication');
    const JobApplication = require('../models/JobApplication');

    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    const todayStats = await Promise.all([
      LanguageApplication.countDocuments({ createdAt: { $gte: startOfToday } }),
      JobApplication.countDocuments({ createdAt: { $gte: startOfToday } }),
      Language.countDocuments({ visible: true }),
      Job.countDocuments({ status: 'published' })
    ]);

    res.json({
      success: true,
      data: {
        today: {
          languageApplications: todayStats[0],
          jobApplications: todayStats[1],
          totalApplications: todayStats[0] + todayStats[1]
        },
        active: {
          languages: todayStats[2],
          jobs: todayStats[3]
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
});

// Recent activity feed
router.get('/recent-activity', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    const LanguageApplication = require('../models/LanguageApplication');
    const JobApplication = require('../models/JobApplication');
    const Contact = require('../models/ContactMessage');

    const recentLanguageApps = await LanguageApplication.find()
      .populate('languageId', 'name')
      .populate('levelId', 'name')
      .select('referenceId applicant.name applicant.country status createdAt')
      .sort({ createdAt: -1 })
      .limit(limit);

    const recentJobApps = await JobApplication.find()
      .populate('jobId', 'title country city')
      .select('referenceId applicant.name applicant.country status createdAt')
      .sort({ createdAt: -1 })
      .limit(limit);

    const recentContacts = await Contact.find()
      .select('name email subject createdAt')
      .sort({ createdAt: -1 })
      .limit(limit);

    // Combine and sort by date
    const activities = [
      ...recentLanguageApps.map(app => ({
        type: 'language_application',
        id: app._id,
        referenceId: app.referenceId,
        applicantName: app.applicant.name,
        applicantCountry: app.applicant.country,
        language: app.languageId?.name,
        level: app.levelId?.name,
        status: app.status,
        createdAt: app.createdAt
      })),
      ...recentJobApps.map(app => ({
        type: 'job_application',
        id: app._id,
        referenceId: app.referenceId,
        applicantName: app.applicant.name,
        applicantCountry: app.applicant.country,
        jobTitle: app.jobId?.title,
        jobLocation: `${app.jobId?.city}, ${app.jobId?.country}`,
        status: app.status,
        createdAt: app.createdAt
      })),
      ...recentContacts.map(contact => ({
        type: 'contact',
        id: contact._id,
        name: contact.name,
        email: contact.email,
        subject: contact.subject,
        createdAt: contact.createdAt
      }))
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
     .slice(0, limit);

    res.json({
      success: true,
      data: activities
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
});

// Monthly trends (for trend charts)
router.get('/trends/monthly', async (req, res) => {
  try {
    const { months = 6 } = req.query;
    const monthsAgo = new Date();
    monthsAgo.setMonth(monthsAgo.getMonth() - parseInt(months));

    const LanguageApplication = require('../models/LanguageApplication');
    const JobApplication = require('../models/JobApplication');

    const trends = await Promise.all([
      // Language applications trend
      LanguageApplication.aggregate([
        { $match: { createdAt: { $gte: monthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]),
      // Job applications trend
      JobApplication.aggregate([
        { $match: { createdAt: { $gte: monthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ])
    ]);

    res.json({
      success: true,
      data: {
        months: parseInt(months),
        languageApplications: trends[0],
        jobApplications: trends[1]
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
});

// Export statistics as CSV (for reports)
router.get('/export/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const { format = 'json' } = req.query;

    let data = [];
    const LanguageApplication = require('../models/LanguageApplication');
    const JobApplication = require('../models/JobApplication');

    switch (type) {
      case 'language-applications':
        data = await LanguageApplication.find()
          .populate('languageId', 'name')
          .populate('levelId', 'name')
          .lean();
        break;
      case 'job-applications':
        data = await JobApplication.find()
          .populate('jobId', 'title country city')
          .lean();
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid export type'
        });
    }

    if (format === 'csv') {
      // Convert to CSV format
      const csv = convertToCSV(data);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${type}-export.csv"`);
      return res.send(csv);
    }

    res.json({
      success: true,
      data,
      count: data.length,
      exportType: type,
      generatedAt: new Date().toISOString()
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
});

// Helper function for CSV conversion
function convertToCSV(data) {
  if (!data.length) return '';
  
  const headers = Object.keys(data[0]).join(',');
  const rows = data.map(row => 
    Object.values(row).map(value => 
      typeof value === 'object' ? JSON.stringify(value) : value
    ).join(',')
  );
  
  return [headers, ...rows].join('\n');
}

module.exports = router;
