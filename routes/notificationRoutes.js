const express = require('express');
const router = express.Router();
const { verifyAdminToken } = require('../controllers/adminController');
const {
  getNotifications,
  getNotification,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getNotificationStats
} = require('../controllers/notificationController');

/* ========================
   NOTIFICATION ROUTES (Admin Only)
   All routes require admin authentication
   ======================== */

// GET /api/notifications - Get all notifications with pagination and filtering
router.get('/', verifyAdminToken, getNotifications);

// GET /api/notifications/stats - Get notification statistics
router.get('/stats', verifyAdminToken, getNotificationStats);

// GET /api/notifications/:id - Get specific notification by ID
router.get('/:id', verifyAdminToken, getNotification);

// PUT /api/notifications/:id/read - Mark notification as read
router.put('/:id/read', verifyAdminToken, markAsRead);

// PUT /api/notifications/mark-all-read - Mark all notifications as read
router.put('/mark-all-read', verifyAdminToken, markAllAsRead);

// DELETE /api/notifications/:id - Delete notification
router.delete('/:id', verifyAdminToken, deleteNotification);

module.exports = router;