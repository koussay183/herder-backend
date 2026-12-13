const express = require('express');
const router = express.Router();
const { getLevel } = require('../controllers/languageController');

// Middleware to log all requests to this router
router.use((req, res, next) => {
  console.log(`Levels Route: ${req.method} ${req.path}`);
  next();
});

// GET /api/levels/:id - Get single level details
router.get('/:id', getLevel);

// GET /api/levels/:id/sessions - Get all sessions for a specific level
router.get('/:id/sessions', async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 10, type, startDate, includePast = 'false' } = req.query;
    const Session = require('../models/Session');
    const Level = require('../models/LanguageLevel');

    // Verify level exists and is visible
    const level = await Level.findOne({ _id: id, visible: true });
    if (!level) {
      return res.status(404).json({
        success: false,
        message: 'Level not found'
      });
    }

    const query = {
      levelId: id,
      visible: true,
      status: { $in: ['scheduled', 'active'] }
    };

    // Add date filter based on includePast parameter
    if (includePast === 'false') {
      query['schedule.startDate'] = { $gte: new Date() };
    }

    // Add optional filters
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
        select: 'name level.code level.category',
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
});

module.exports = router;