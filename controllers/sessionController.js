const Session = require('../models/Session');
const Level = require('../models/LanguageLevel');
const LanguageApplication = require('../models/LanguageApplication');
const { getIO } = require("../config/socket");
const Notification = require("../models/Notification");
const { sendSessionReservationEmail } = require('../utils/emailService');

// PUBLIC ROUTES

// Get all available sessions
const getSessions = async (req, res) => {
  try {
    const { 
      languageId, 
      levelId, 
      type, 
      startDate, 
      page = 1, 
      limit = 10 
    } = req.query;

    const query = { 
      visible: true, 
      status: 'scheduled',
      'schedule.startDate': { $gte: new Date() }
    };

    // Add filters
    if (languageId) {
      // Find levels for this language first
      const levels = await Level.find({ languageId, visible: true });
      const levelIds = levels.map(level => level._id);
      query.levelId = { $in: levelIds };
    }
    
    if (levelId) query.levelId = levelId;
    if (type) query.type = type;
    if (startDate) {
      query['schedule.startDate'] = { 
        $gte: new Date(startDate),
        $lt: new Date(new Date(startDate).getTime() + 24 * 60 * 60 * 1000)
      };
    }

    const sessions = await Session.find(query)
      .populate({
        path: 'levelId',
        select: 'name level.code level.category languageId',
        populate: {
          path: 'languageId',
          select: 'name'
        }
      })
      .sort({ 'schedule.startDate': 1, featured: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Session.countDocuments(query);

    res.json({
      success: true,
      data: sessions,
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

// Get single session
const getSession = async (req, res) => {
  try {
    const session = await Session.findOne({ 
      _id: req.params.id, 
      visible: true 
    }).populate({
      path: 'levelId',
      populate: {
        path: 'languageId',
        select: 'name description'
      }
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }

    res.json({
      success: true,
      data: session
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// Apply to a session
const applyToSession = async (req, res) => {
  try {
    const { id: sessionId } = req.params;
    const { name, email, phone, country, message } = req.body;

    // Check if session exists and is available
    const session = await Session.findOne({ 
      _id: sessionId, 
      visible: true, 
      status: 'scheduled',
      'schedule.startDate': { $gte: new Date() }
    }).populate('levelId');

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found or not available'
      });
    }

    // Generate reference ID
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomId = Math.random().toString(36).substr(2, 6).toUpperCase();
    const referenceId = `SESSION-${date}-${randomId}`;

    // Try to enroll student
    const enrollmentResult = session.enrollStudent();
    
    // Create application
    const application = await LanguageApplication.create({
      languageId: session.levelId.languageId,
      levelId: session.levelId._id,
      sessionId: session._id,
      applicant: { name, email, phone, country },
      referenceId,
      message,
      status: enrollmentResult.success ? 'enrolled' : 'waitlisted',
      waitingListPosition: enrollmentResult.waitingList ? enrollmentResult.position : null,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    // Save session with updated enrollment
    await session.save();

    // Create notification for admin
    const notif = new Notification({
      title: `${application.applicant.name} applied to session ${session.name}`,
      type: "sessionReservation"
    });
    await notif.save();

    // Send real-time notification to admins
    getIO().to("admins").emit("adminNotification", {
      type: "sessionReservation",
      title: `${application.applicant.name} applied to session ${session.name}`
    });

    // Send email notification for session reservation
    try {
      await sendSessionReservationEmail({
        applicant: application.applicant,
        session: {
          name: session.name,
          levelId: session.levelId,
          type: session.type,
          schedule: session.schedule
        },
        application: {
          referenceId: application.referenceId,
          status: application.status,
          waitingListPosition: application.waitingListPosition,
          message: application.message
        }
      });
    } catch (emailError) {
      console.error('Failed to send session reservation email:', emailError);
      // Don't fail the reservation if email fails
    }

    res.status(201).json({
      success: true,
      message: enrollmentResult.success 
        ? 'Successfully enrolled in session'
        : `Added to waiting list (position ${enrollmentResult.position})`,
      data: {
        referenceId: application.referenceId,
        status: application.status,
        enrolled: enrollmentResult.success,
        waitingList: enrollmentResult.waitingList,
        waitingListPosition: application.waitingListPosition,
        session: {
          name: session.name,
          startDate: session.schedule.startDate,
          type: session.type
        }
      }
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Bad Request',
      error: error.message
    });
  }
};

// ADMIN ROUTES

// Get all sessions (admin)
const getSessionsAdmin = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      status, 
      type, 
      languageId,
      levelId,
      search 
    } = req.query;

    const query = {};

    if (status) query.status = status;
    if (type) query.type = type;
    if (levelId) query.levelId = levelId;
    
    if (languageId) {
      const levels = await Level.find({ languageId });
      const levelIds = levels.map(level => level._id);
      query.levelId = { $in: levelIds };
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { platform: { $regex: search, $options: 'i' } }
      ];
    }

    const sessions = await Session.find(query)
      .populate({
        path: 'levelId',
        populate: {
          path: 'languageId',
          select: 'name'
        }
      })
      .sort({ 'schedule.startDate': -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Session.countDocuments(query);

    res.json({
      success: true,
      data: sessions,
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

// Create session (admin)
const createSession = async (req, res) => {
  try {
    const session = await Session.create(req.body);
    await session.populate({
      path: 'levelId',
      populate: {
        path: 'languageId',
        select: 'name'
      }
    });

    res.status(201).json({
      success: true,
      message: 'Session created successfully',
      data: session
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Bad Request',
      error: error.message
    });
  }
};

// Update session (admin)
const updateSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }

    Object.keys(req.body).forEach(key => {
      session[key] = req.body[key];
    });

    await session.save();
    await session.populate({
      path: 'levelId',
      populate: {
        path: 'languageId',
        select: 'name'
      }
    });

    res.json({
      success: true,
      message: 'Session updated successfully',
      data: session
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Bad Request',
      error: error.message
    });
  }
};

// Delete session (admin)
const deleteSession = async (req, res) => {
  try {
    const session = await Session.findByIdAndDelete(req.params.id);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }

    res.json({
      success: true,
      message: 'Session deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// Get session applications (admin)
const getSessionApplications = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = { sessionId: req.params.id };

    if (status) query.status = status;

    const applications = await LanguageApplication.find(query)
      .populate('languageId', 'name')
      .populate('levelId', 'name')
      .populate('sessionId', 'name schedule.startDate')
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

module.exports = {
  // Public routes
  getSessions,
  getSession,
  applyToSession,
  // Admin routes
  getSessionsAdmin,
  createSession,
  updateSession,
  deleteSession,
  getSessionApplications
};
