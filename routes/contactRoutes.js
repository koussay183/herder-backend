const express = require("express");
const router = express.Router();

// Import the controller functions
const {
    createContactMessage,
    getContactMessages,
    getContactMessage,
    deleteContactMessage,
    markMessageAsRead,
    archiveMessage
} = require('../controllers/contactController');


// POST /api/contact - Submit a contact message
router.post("/", createContactMessage);

// GET /api/contact/admin/messages - Get all contact messages (admin)
router.get("/admin/messages", getContactMessages);

// GET /api/contact/admin/messages/:id - Get single contact message (admin)
router.get("/admin/messages/:id", getContactMessage);

// DELETE /api/contact/admin/messages/:id - Delete contact message (admin)
router.delete("/admin/messages/:id", deleteContactMessage);

// PUT /api/contact/admin/messages/:id/read - Mark contact message as read (admin)
router.put("/admin/messages/:id/read", markMessageAsRead);

// PUT /api/contact/admin/messages/:id/archive - Archive contact message (admin)
router.put("/admin/messages/:id/archive", archiveMessage);


module.exports = router;