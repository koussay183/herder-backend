const express = require('express');
const router = express.Router();

const {
  getSessions,
  getSession,
  applyToSession,
  getSessionsAdmin,
  createSession,
  updateSession,
  deleteSession,
  getSessionApplications
} = require('../controllers/sessionController');

// PUBLIC ROUTES

// Get all available sessions
// GET /api/sessions?languageId=&levelId=&type=online&startDate=2025-09-13
router.get('/', getSessions);

// Get single session
// GET /api/sessions/:id
router.get('/:id', getSession);

// Apply to a session
// POST /api/sessions/:id/apply
router.post('/:id/apply', applyToSession);

// ADMIN ROUTES

// Get all sessions (admin)
// GET /api/sessions/admin/all?status=scheduled&type=online
router.get('/admin/all', getSessionsAdmin);

// Create new session (admin)
// POST /api/sessions/admin
router.post('/admin', createSession);

// Update session (admin)
// PUT /api/sessions/admin/:id
router.put('/admin/:id', updateSession);

// Delete session (admin)
// DELETE /api/sessions/admin/:id
router.delete('/admin/:id', deleteSession);

// Get session applications (admin)
// GET /api/sessions/admin/:id/applications
router.get('/admin/:id/applications', getSessionApplications);

// Bulk operations (admin)

// Bulk update session status
router.put('/admin/bulk/status', async (req, res) => {
  try {
    const { sessionIds, status } = req.body;
    
    if (!sessionIds || !Array.isArray(sessionIds) || !status) {
      return res.status(400).json({
        success: false,
        message: 'Session IDs array and status are required'
      });
    }

    const Session = require('../models/Session');
    const result = await Session.updateMany(
      { _id: { $in: sessionIds } },
      { status }
    );

    res.json({
      success: true,
      message: `Updated ${result.modifiedCount} sessions`,
      data: { modified: result.modifiedCount }
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Bad Request',
      error: error.message
    });
  }
});

// Duplicate session (admin)
router.post('/admin/:id/duplicate', async (req, res) => {
  try {
    const Session = require('../models/Session');
    const originalSession = await Session.findById(req.params.id);
    
    if (!originalSession) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }

    // Create duplicate with modified details from request body
    const duplicateData = originalSession.toObject();
    delete duplicateData._id;
    delete duplicateData.createdAt;
    delete duplicateData.updatedAt;
    
    // Reset capacity
    duplicateData.capacity = {
      ...duplicateData.capacity,
      currentEnrollment: 0,
      waitingList: 0
    };

    // Apply any updates from request body
    Object.keys(req.body).forEach(key => {
      duplicateData[key] = req.body[key];
    });

    const newSession = await Session.create(duplicateData);
    await newSession.populate({
      path: 'levelId',
      populate: {
        path: 'languageId',
        select: 'name'
      }
    });

    res.status(201).json({
      success: true,
      message: 'Session duplicated successfully',
      data: newSession
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Bad Request',
      error: error.message
    });
  }
});

module.exports = router;
