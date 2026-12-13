const Language = require('../models/Languages');
const Level = require('../models/LanguageLevel');
const LanguageApplication = require('../models/LanguageApplication');
const Job = require('../models/Job');
const JobApplication = require('../models/JobApplication');
const Contact = require('../models/ContactMessage');

// DASHBOARD OVERVIEW STATS
const getDashboardStats = async (req, res) => {
  try {
    // Get current date ranges
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay()));
    const last30Days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // Basic counts
    const totalLanguages = await Language.countDocuments();
    const totalJobs = await Job.countDocuments();
    const totalLanguageApplications = await LanguageApplication.countDocuments();
    const totalJobApplications = await JobApplication.countDocuments();
    const totalContacts = await Contact.countDocuments();

    // This month stats
    const thisMonthLanguageApps = await LanguageApplication.countDocuments({
      createdAt: { $gte: startOfMonth }
    });
    const thisMonthJobApps = await JobApplication.countDocuments({
      createdAt: { $gte: startOfMonth }
    });
    const thisMonthContacts = await Contact.countDocuments({
      createdAt: { $gte: startOfMonth }
    });

    // Last 30 days trend
    const last30DaysLanguageApps = await LanguageApplication.countDocuments({
      createdAt: { $gte: last30Days }
    });
    const last30DaysJobApps = await JobApplication.countDocuments({
      createdAt: { $gte: last30Days }
    });

    // Active content
    const publishedJobs = await Job.countDocuments({ status: 'published' });
    const visibleLanguages = await Language.countDocuments({ visible: true });

    res.json({
      success: true,
      data: {
        overview: {
          totalLanguages,
          totalJobs,
          totalLanguageApplications,
          totalJobApplications,
          totalContacts,
          publishedJobs,
          visibleLanguages
        },
        thisMonth: {
          languageApplications: thisMonthLanguageApps,
          jobApplications: thisMonthJobApps,
          contacts: thisMonthContacts,
          total: thisMonthLanguageApps + thisMonthJobApps + thisMonthContacts
        },
        trends: {
          last30Days: {
            languageApplications: last30DaysLanguageApps,
            jobApplications: last30DaysJobApps,
            total: last30DaysLanguageApps + last30DaysJobApps
          }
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
};

// LANGUAGE APPLICATIONS ANALYTICS
const getLanguageApplicationsStats = async (req, res) => {
  try {
    const { period = '30' } = req.query; // days
    const days = parseInt(period);
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Applications by status
    const statusStats = await LanguageApplication.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Applications by language
    const languageStats = await LanguageApplication.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $lookup: {
          from: 'languages',
          localField: 'languageId',
          foreignField: '_id',
          as: 'language'
        }
      },
      { $unwind: '$language' },
      {
        $group: {
          _id: '$languageId',
          languageName: { $first: '$language.name' },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Applications by level
    const levelStats = await LanguageApplication.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $lookup: {
          from: 'levels',
          localField: 'levelId',
          foreignField: '_id',
          as: 'level'
        }
      },
      { $unwind: '$level' },
      {
        $group: {
          _id: '$levelId',
          levelName: { $first: '$level.name' },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Applications by country
    const countryStats = await LanguageApplication.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: '$applicant.country',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Daily applications trend
    const dailyTrend = await LanguageApplication.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    res.json({
      success: true,
      data: {
        period: `${days} days`,
        byStatus: statusStats,
        byLanguage: languageStats,
        byLevel: levelStats,
        byCountry: countryStats,
        dailyTrend
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// JOB APPLICATIONS ANALYTICS
const getJobApplicationsStats = async (req, res) => {
  try {
    const { period = '30' } = req.query;
    const days = parseInt(period);
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Applications by status
    const statusStats = await JobApplication.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Applications by job
    const jobStats = await JobApplication.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $lookup: {
          from: 'jobs',
          localField: 'jobId',
          foreignField: '_id',
          as: 'job'
        }
      },
      { $unwind: '$job' },
      {
        $group: {
          _id: '$jobId',
          jobTitle: { $first: '$job.title' },
          jobCountry: { $first: '$job.country' },
          jobCity: { $first: '$job.city' },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Applications by country
    const countryStats = await JobApplication.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: '$applicant.country',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Applications by job location
    const locationStats = await JobApplication.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $lookup: {
          from: 'jobs',
          localField: 'jobId',
          foreignField: '_id',
          as: 'job'
        }
      },
      { $unwind: '$job' },
      {
        $group: {
          _id: {
            country: '$job.country',
            city: '$job.city'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Daily applications trend
    const dailyTrend = await JobApplication.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    res.json({
      success: true,
      data: {
        period: `${days} days`,
        byStatus: statusStats,
        byJob: jobStats,
        byApplicantCountry: countryStats,
        byJobLocation: locationStats,
        dailyTrend
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// JOBS ANALYTICS
const getJobsStats = async (req, res) => {
  try {
    // Jobs by status
    const statusStats = await Job.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Jobs by country
    const countryStats = await Job.aggregate([
      { $group: { _id: '$country', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Jobs by category
    const categoryStats = await Job.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Jobs with visa assistance
    const visaAssistanceStats = await Job.aggregate([
      { $group: { _id: '$visaAssistance', count: { $sum: 1 } } }
    ]);

    // Featured vs non-featured
    const featuredStats = await Job.aggregate([
      { $group: { _id: '$featured', count: { $sum: 1 } } }
    ]);

    // Salary analysis
    const salaryStats = await Job.aggregate([
      {
        $match: {
          'salary.min': { $exists: true },
          'salary.max': { $exists: true }
        }
      },
      {
        $group: {
          _id: '$salary.currency',
          avgMin: { $avg: '$salary.min' },
          avgMax: { $avg: '$salary.max' },
          minSalary: { $min: '$salary.min' },
          maxSalary: { $max: '$salary.max' },
          count: { $sum: 1 }
        }
      }
    ]);

    // Jobs created over time (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const creationTrend = await Job.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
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
    ]);

    res.json({
      success: true,
      data: {
        byStatus: statusStats,
        byCountry: countryStats,
        byCategory: categoryStats,
        visaAssistance: visaAssistanceStats,
        featured: featuredStats,
        salaryAnalysis: salaryStats,
        creationTrend
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// LANGUAGES & LEVELS ANALYTICS
const getLanguagesStats = async (req, res) => {
  try {
    // Languages by visibility
    const visibilityStats = await Language.aggregate([
      { $group: { _id: '$visible', count: { $sum: 1 } } }
    ]);

    // Levels per language
    const levelsPerLanguage = await Language.aggregate([
      {
        $lookup: {
          from: 'levels',
          localField: '_id',
          foreignField: 'languageId',
          as: 'levels'
        }
      },
      {
        $project: {
          name: 1,
          levelCount: { $size: '$levels' },
          visible: 1
        }
      },
      { $sort: { levelCount: -1 } }
    ]);

    // Average level pricing
    const pricingStats = await Level.aggregate([
      {
        $group: {
          _id: '$currency',
          avgPrice: { $avg: '$price' },
          minPrice: { $min: '$price' },
          maxPrice: { $max: '$price' },
          count: { $sum: 1 }
        }
      }
    ]);

    // Level availability stats
    const availabilityStats = await Level.aggregate([
      { $group: { _id: '$available', count: { $sum: 1 } } }
    ]);

    // Most popular languages (by applications)
    const popularityStats = await LanguageApplication.aggregate([
      {
        $lookup: {
          from: 'languages',
          localField: 'languageId',
          foreignField: '_id',
          as: 'language'
        }
      },
      { $unwind: '$language' },
      {
        $group: {
          _id: '$languageId',
          languageName: { $first: '$language.name' },
          applicationCount: { $sum: 1 }
        }
      },
      { $sort: { applicationCount: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        visibility: visibilityStats,
        levelsPerLanguage,
        pricing: pricingStats,
        availability: availabilityStats,
        popularity: popularityStats
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// CONTACT ANALYTICS
const getContactStats = async (req, res) => {
  try {
    const { period = '30' } = req.query;
    const days = parseInt(period);
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Contacts by status (if you have status field)
    const statusStats = await Contact.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]).catch(() => []); // In case status field doesn't exist

    // Daily contact trend
    const dailyTrend = await Contact.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    // Total contacts in period
    const totalContacts = await Contact.countDocuments({
      createdAt: { $gte: startDate }
    });

    res.json({
      success: true,
      data: {
        period: `${days} days`,
        total: totalContacts,
        byStatus: statusStats,
        dailyTrend
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// COMPREHENSIVE ANALYTICS (for charts and visuals)
const getComprehensiveStats = async (req, res) => {
  try {
    const { period = '90' } = req.query; // default 3 months
    const days = parseInt(period);
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Combined daily activity
    const dailyActivity = await Promise.all([
      // Language applications
      LanguageApplication.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
              day: { $dayOfMonth: '$createdAt' }
            },
            languageApplications: { $sum: 1 }
          }
        }
      ]),
      // Job applications
      JobApplication.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
              day: { $dayOfMonth: '$createdAt' }
            },
            jobApplications: { $sum: 1 }
          }
        }
      ]),
      // Contacts
      Contact.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
              day: { $dayOfMonth: '$createdAt' }
            },
            contacts: { $sum: 1 }
          }
        }
      ])
    ]);

    // Performance metrics
    const conversionRate = {
      languageApplicationsToEnrolled: await calculateConversionRate('LanguageApplication', 'enrolled'),
      jobApplicationsToHired: await calculateConversionRate('JobApplication', 'hired')
    };

    res.json({
      success: true,
      data: {
        period: `${days} days`,
        dailyActivity: {
          languageApplications: dailyActivity[0],
          jobApplications: dailyActivity[1],
          contacts: dailyActivity[2]
        },
        performance: {
          conversionRates: conversionRate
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
};

// Helper function for conversion rates
const calculateConversionRate = async (model, targetStatus) => {
  try {
    const Model = model === 'LanguageApplication' ? LanguageApplication : JobApplication;
    const total = await Model.countDocuments();
    const converted = await Model.countDocuments({ status: targetStatus });
    return total > 0 ? ((converted / total) * 100).toFixed(2) : 0;
  } catch (error) {
    return 0;
  }
};

module.exports = {
  getDashboardStats,
  getLanguageApplicationsStats,
  getJobApplicationsStats,
  getJobsStats,
  getLanguagesStats,
  getContactStats,
  getComprehensiveStats
};
