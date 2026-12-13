const Language = require('../models/Languages');
const Level = require('../models/LanguageLevel');
const LanguageApplication = require('../models/LanguageApplication');
// PUBLIC ROUTES

// Get all visible languages
const getLanguages = async (req, res) => {
  try {
    const languages = await Language.find({ visible: true })
      .select('name slug description slogan meta')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: languages.length,
      data: languages
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// Get single language with levels
const getLanguage = async (req, res) => {
  try {
    const { id } = req.params;
    
    const language = await Language.findOne({ 
      $or: [{ _id: id }, { slug: id }],
      visible: true 
    });

    if (!language) {
      return res.status(404).json({
        success: false,
        message: 'Language not found'
      });
    }

    const levels = await Level.find({ 
      languageId: language._id, 
      visible: true 
    }).sort({ createdAt: 1 });

    res.json({
      success: true,
      data: {
        ...language.toObject(),
        levels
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

// Get levels for a language
const getLanguageLevels = async (req, res) => {
  try {
    const { id } = req.params;
    
    const language = await Language.findOne({ 
      $or: [{ _id: id }, { slug: id }],
      visible: true 
    });

    if (!language) {
      return res.status(404).json({
        success: false,
        message: 'Language not found'
      });
    }

    const levels = await Level.find({ 
      languageId: language._id, 
      visible: true 
    });

    // Custom sorting function for language levels (A1, A1.1, A1.2, A2, B1, B1.1, B2, etc.)
    const sortedLevels = levels.sort((a, b) => {
      const nameA = a.name.toLowerCase().trim();
      const nameB = b.name.toLowerCase().trim();
      
      // Extract the main level (A1, A2, B1, etc.) and sublevel (1, 2, etc.)
      const parseLevel = (name) => {
        const match = name.match(/^([a-z])(\d+)(?:\.(\d+))?/);
        if (match) {
          return {
            letter: match[1], // A, B, C
            number: parseInt(match[2]), // 1, 2
            sublevel: match[3] ? parseInt(match[3]) : 0 // 1, 2 (for A1.1, A1.2)
          };
        }
        return { letter: 'z', number: 999, sublevel: 999 }; // Put unrecognized formats at the end
      };
      
      const levelA = parseLevel(nameA);
      const levelB = parseLevel(nameB);
      
      // First sort by letter (A < B < C)
      if (levelA.letter !== levelB.letter) {
        return levelA.letter.localeCompare(levelB.letter);
      }
      
      // Then sort by main number (1 < 2)
      if (levelA.number !== levelB.number) {
        return levelA.number - levelB.number;
      }
      
      // Finally sort by sublevel (0 < 1 < 2) - A1 comes before A1.1
      return levelA.sublevel - levelB.sublevel;
    });

    res.json({
      success: true,
      count: sortedLevels.length,
      data: sortedLevels
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// Get language application status by reference ID (public)
const getLanguageApplicationStatus = async (req, res) => {
  try {
    const { referenceId } = req.params;

    if (!referenceId) {
      return res.status(400).json({
        success: false,
        message: 'Reference ID is required'
      });
    }

    const application = await LanguageApplication.findOne({ referenceId })
      .populate('languageId', 'name slug')
      .populate('levelId', 'name description')
      .populate('sessionId', 'name schedule.startDate schedule.endDate type')
      .select('referenceId status createdAt updatedAt waitingListPosition languageId levelId sessionId applicant.name applicant.email');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found. Please check your reference ID.'
      });
    }

    // Format the response
    const response = {
      referenceId: application.referenceId,
      status: application.status,
      applicantName: application.applicant.name,
      applicantEmail: application.applicant.email,
      language: application.languageId ? {
        name: application.languageId.name,
        slug: application.languageId.slug
      } : null,
      level: application.levelId ? {
        name: application.levelId.name,
        description: application.levelId.description
      } : null,
      session: application.sessionId ? {
        name: application.sessionId.name,
        type: application.sessionId.type,
        startDate: application.sessionId.schedule?.startDate,
        endDate: application.sessionId.schedule?.endDate
      } : null,
      waitingListPosition: application.waitingListPosition,
      submittedAt: application.createdAt,
      lastUpdated: application.updatedAt
    };

    // Add status-specific messages
    let statusMessage = '';
    switch (application.status) {
      case 'new':
        statusMessage = 'Your application has been received and is being reviewed.';
        break;
      case 'reviewed':
        statusMessage = 'Your application is under review by our team.';
        break;
      case 'approved':
        statusMessage = 'Congratulations! Your application has been approved.';
        break;
      case 'rejected':
        statusMessage = 'Unfortunately, your application was not approved at this time.';
        break;
      case 'enrolled':
        statusMessage = 'You have been successfully enrolled in the program!';
        break;
      case 'waitlisted':
        statusMessage = `You are on the waiting list. Position: ${application.waitingListPosition || 'N/A'}`;
        break;
      case 'completed':
        statusMessage = 'You have successfully completed the program!';
        break;
      default:
        statusMessage = 'Status information is available.';
    }

    res.json({
      success: true,
      data: response,
      message: statusMessage
    });

  } catch (error) {
    console.error('Error fetching application status:', error);
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// ADMIN ROUTES

// Get all languages (admin)
const getLanguagesAdmin = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const languages = await Language.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Language.countDocuments(query);

    res.json({
      success: true,
      data: languages,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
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

// Get single language by ID (admin - no visibility filter)
const getLanguageAdmin = async (req, res) => {
  try {
    const language = await Language.findById(req.params.id);

    if (!language) {
      return res.status(404).json({
        success: false,
        message: 'Language not found'
      });
    }

    res.json({
      success: true,
      data: language
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// Create language (admin)
const createLanguage = async (req, res) => {
  try {
    const language = await Language.create(req.body);

    res.status(201).json({
      success: true,
      message: 'Language created successfully',
      data: language
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Bad Request',
      error: error.message
    });
  }
};

// Update language (admin)
const updateLanguage = async (req, res) => {
  try {
    const language = await Language.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!language) {
      return res.status(404).json({
        success: false,
        message: 'Language not found'
      });
    }

    res.json({
      success: true,
      message: 'Language updated successfully',
      data: language
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Bad Request',
      error: error.message
    });
  }
};

// Delete language (admin)
const deleteLanguage = async (req, res) => {
  try {
    const language = await Language.findByIdAndDelete(req.params.id);

    if (!language) {
      return res.status(404).json({
        success: false,
        message: 'Language not found'
      });
    }

    // Also delete associated levels
    await Level.deleteMany({ languageId: req.params.id });

    res.json({
      success: true,
      message: 'Language deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// Create level for language (admin)
const createLevel = async (req, res) => {
  try {
    const { id: languageId } = req.params;
    
    const language = await Language.findById(languageId);
    if (!language) {
      return res.status(404).json({
        success: false,
        message: 'Language not found'
      });
    }

    // Validate test-preparation levels have testType
    if (req.body.level?.category === 'test-preparation' && !req.body.level?.testType) {
      return res.status(400).json({
        success: false,
        message: 'Test type is required for test-preparation levels'
      });
    }

    const level = await Level.create({
      ...req.body,
      languageId
    });

    res.status(201).json({
      success: true,
      message: 'Level created successfully',
      data: level
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Bad Request',
      error: error.message
    });
  }
};

// Update level (admin)
const updateLevel = async (req, res) => {
  try {
    // Validate test-preparation levels have testType
    if (req.body.level?.category === 'test-preparation' && !req.body.level?.testType) {
      return res.status(400).json({
        success: false,
        message: 'Test type is required for test-preparation levels'
      });
    }

    const level = await Level.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!level) {
      return res.status(404).json({
        success: false,
        message: 'Level not found'
      });
    }

    res.json({
      success: true,
      message: 'Level updated successfully',
      data: level
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Bad Request',
      error: error.message
    });
  }
};

// Delete level (admin)
const deleteLevel = async (req, res) => {
  try {
    const level = await Level.findByIdAndDelete(req.params.id);

    if (!level) {
      return res.status(404).json({
        success: false,
        message: 'Level not found'
      });
    }

    res.json({
      success: true,
      message: 'Level deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// Get single level (public)
const getLevel = async (req, res) => {
  try {
    const level = await Level.findOne({ 
      _id: req.params.id, 
      visible: true 
    }).populate('languageId', 'name slug');

    if (!level) {
      return res.status(404).json({
        success: false,
        message: 'Level not found'
      });
    }

    res.json({
      success: true,
      data: level
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// Get applications for admin
const getApplications = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, languageId } = req.query;
    const query = {};

    if (status) query.status = status;
    if (languageId) query.languageId = languageId;

    const applications = await LanguageApplication.find(query)
      .populate('languageId', 'name')
      .populate('levelId', 'name')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await LanguageApplication.countDocuments(query);

    res.json({
      success: true,
      data: applications,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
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

// Update application status (admin)
const updateApplicationStatus = async (req, res) => {
  try {
    const { status, adminNote } = req.body;

    const updateData = { status };
    if (adminNote !== undefined) {
      updateData.adminNote = adminNote;
    }
    
    const application = await LanguageApplication.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('languageId', 'name').populate('levelId', 'name');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    res.json({
      success: true,
      message: 'Application status updated successfully',
      data: application
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Bad Request',
      error: error.message
    });
  }
};

module.exports = {
  // Public routes
  getLanguages,
  getLanguage,
  getLanguageLevels,
  getLevel,
  getLanguageApplicationStatus,
  // Admin routes
  getLanguagesAdmin,
  getLanguageAdmin,
  createLanguage,
  updateLanguage,
  deleteLanguage,
  createLevel,
  updateLevel,
  deleteLevel,
  getApplications,
  updateApplicationStatus
};
