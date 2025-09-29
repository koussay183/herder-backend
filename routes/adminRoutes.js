const express = require('express');
const router = express.Router();
const {
  adminLogin,
  verifyAdminToken,
  getAdminProfile,
  adminLogout
} = require('../controllers/adminController');

/* ========================
   ADMIN AUTHENTICATION ROUTES
   ======================== */

// POST /api/admin/login - Admin login with static credentials
router.post('/login', adminLogin);

// POST /api/admin/logout - Admin logout (protected)
router.post('/logout', verifyAdminToken, adminLogout);

// GET /api/admin/profile - Get admin profile (protected)
router.get('/profile', verifyAdminToken, getAdminProfile);

/* ========================
   ADMIN DASHBOARD ROUTES (Protected)
   These routes require admin authentication
   ======================== */

// GET /api/admin/dashboard - Admin dashboard stats (protected)
router.get('/dashboard', verifyAdminToken, (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to admin dashboard',
    data: {
      adminId: req.admin.adminId,
      accessGranted: true,
      timestamp: new Date().toISOString()
    }
  });
});

// GET /api/admin/verify - Verify admin token (protected)
router.get('/verify', verifyAdminToken, (req, res) => {
  res.json({
    success: true,
    message: 'Admin token is valid',
    data: {
      adminId: req.admin.adminId,
      role: req.admin.role,
      valid: true
    }
  });
});

/* ========================
   ADMIN DATA ROUTES (Protected)
   These routes provide admin access to various data
   ======================== */

// GET /api/admin/levels/language/:languageId - Get levels for a specific language (admin)
router.get('/levels/language/:languageId', verifyAdminToken, async (req, res) => {
  try {
    const { languageId } = req.params;
    const Level = require('../models/LanguageLevel');
    
    // Admin should see ALL levels regardless of visibility
    const levels = await Level.find({ 
      languageId: languageId
      // No visible filter for admin - they should see hidden levels too
    })
    .populate('languageId', 'name slug')
    .sort({ order: 1, createdAt: 1 });

    res.json({
      success: true,
      data: levels,
      count: levels.length,
      languageId: languageId
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
});

// GET /api/admin/languages - Get all languages (admin)
router.get('/languages', verifyAdminToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const Language = require('../models/Languages');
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
        pages: Math.ceil(total / limit),
        limit: parseInt(limit)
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

// GET /api/admin/jobs - Get all jobs (admin)
router.get('/jobs', verifyAdminToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, search, status } = req.query;
    const Job = require('../models/Job');
    const query = {};

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    if (status) {
      query.status = status;
    }

    const jobs = await Job.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Job.countDocuments(query);

    res.json({
      success: true,
      data: jobs,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        limit: parseInt(limit)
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

// GET /api/admin/sessions/level/:levelId - Get all sessions for a specific level (admin)
router.get('/sessions/level/:levelId', verifyAdminToken, async (req, res) => {
  try {
    const { levelId } = req.params;
    const { page = 1, limit = 10, status } = req.query;
    const Session = require('../models/Session');
    
    const query = { levelId };
    
    // Filter by status if provided
    if (status) {
      query.status = status;
    }

    const sessions = await Session.find(query)
      .populate('levelId', 'name level')
      .sort({ 'schedule.startDate': 1, createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Session.countDocuments(query);

    res.json({
      success: true,
      data: sessions,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        limit: parseInt(limit)
      },
      levelId: levelId
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
});

// PUT /api/admin/levels/:id - Update level (admin)
router.put('/levels/:id', verifyAdminToken, async (req, res) => {
  try {
    const { id } = req.params;
    const Level = require('../models/LanguageLevel');
    
    console.log('Raw request body:', JSON.stringify(req.body, null, 2));
    
    // Create a clean update object that matches the schema exactly
    const updateData = {};
    
    // Handle simple fields
    if (req.body.name !== undefined) updateData.name = req.body.name;
    if (req.body.description !== undefined) updateData.description = req.body.description;
    if (req.body.visible !== undefined) updateData.visible = req.body.visible;
    if (req.body.featured !== undefined) updateData.featured = req.body.featured;
    if (req.body.active !== undefined) updateData.active = req.body.active;
    
    // Handle languageId - but don't update it as it should remain the same
    if (req.body.languageId && req.body.languageId._id) {
      updateData.languageId = req.body.languageId._id;
    }
    
    // Handle level object
    if (req.body.level) {
      updateData.level = {
        code: req.body.level.code,
        category: req.body.level.category,
        cefr: req.body.level.cefr
      };
    }
    
    // Handle defaultPricing object
    if (req.body.defaultPricing) {
      updateData.defaultPricing = {
        basePrice: Number(req.body.defaultPricing.basePrice),
        currency: req.body.defaultPricing.currency,
        discountedPrice: req.body.defaultPricing.discountedPrice ? Number(req.body.defaultPricing.discountedPrice) : undefined
      };
    }
    
    // Handle defaultDuration object
    if (req.body.defaultDuration) {
      updateData.defaultDuration = {
        totalHours: Number(req.body.defaultDuration.totalHours),
        recommendedWeeks: Number(req.body.defaultDuration.recommendedWeeks),
        hoursPerWeek: Number(req.body.defaultDuration.hoursPerWeek)
      };
    }
    
    // Handle prerequisites - convert strings to empty array since they should be ObjectIds
    if (req.body.prerequisites !== undefined) {
      // If prerequisites are sent as strings, convert to empty array
      // In a real app, you'd want to handle actual prerequisite level selections
      updateData.prerequisites = [];
    }
    
    // Handle learningObjectives
    if (req.body.learningObjectives !== undefined) {
      updateData.learningObjectives = Array.isArray(req.body.learningObjectives) ? req.body.learningObjectives : [];
    }
    
    // Handle courseContent object
    if (req.body.courseContent) {
      updateData.courseContent = {
        topics: Array.isArray(req.body.courseContent.topics) ? req.body.courseContent.topics : [],
        skills: Array.isArray(req.body.courseContent.skills) ? req.body.courseContent.skills : [],
        materials: Array.isArray(req.body.courseContent.materials) ? req.body.courseContent.materials : []
      };
    }
    
    // Handle certification object - this is the problematic one
    if (req.body.certification) {
      updateData.certification = {
        provides: Boolean(req.body.certification.provides),
        type: String(req.body.certification.type || ''),
        recognizedBy: Array.isArray(req.body.certification.recognizedBy) ? req.body.certification.recognizedBy : []
      };
    }
    
    console.log('Final update data:', JSON.stringify(updateData, null, 2));
    
    // Use findByIdAndUpdate with the clean data and proper validation
    const updatedLevel = await Level.findByIdAndUpdate(
      id, 
      updateData, 
      { 
        new: true, 
        runValidators: true, // Re-enable validation
        overwrite: false // Only update specified fields
      }
    ).populate('languageId', 'name slug');

    if (!updatedLevel) {
      return res.status(404).json({
        success: false,
        message: 'Level not found'
      });
    }

    res.json({
      success: true,
      message: 'Level updated successfully',
      data: updatedLevel
    });
  } catch (error) {
    console.error('Level update error:', error);
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
});

// DELETE /api/admin/levels/:id - Delete level (admin)
router.delete('/levels/:id', verifyAdminToken, async (req, res) => {
  try {
    const { id } = req.params;
    const Level = require('../models/LanguageLevel');
    
    const deletedLevel = await Level.findByIdAndDelete(id);

    if (!deletedLevel) {
      return res.status(404).json({
        success: false,
        message: 'Level not found'
      });
    }

    res.json({
      success: true,
      message: 'Level deleted successfully',
      data: deletedLevel
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
});

module.exports = router;