const express = require('express');
const router = express.Router();
const {
  // Public routes
  getLanguages,
  getLanguage,
  getLanguageLevels,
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
} = require('../controllers/languageController');

// Middleware to log all requests to this router
router.use((req, res, next) => {
  console.log(`Language Route: ${req.method} ${req.path}`);
  next();
});

/* ========================
   ROUTE ORDERING RULES:
   1. Static routes first (no parameters)
   2. Specific paths before generic patterns
   3. Longer paths before shorter paths
   4. Dynamic routes (:id) ALWAYS LAST
   ======================== */

// PUBLIC ROUTES

// Static routes first
// GET /api/languages - Get all visible languages
router.get('/', getLanguages);

// Specific static paths - these must come before any /:id routes
// GET /api/languages/application/:referenceId - Get application status by reference ID (public)
router.get('/application/:referenceId', (req, res, next) => {
  console.log('Application route hit with referenceId:', req.params.referenceId);
  getLanguageApplicationStatus(req, res, next);
});

// Longer dynamic paths before shorter ones
// GET /api/languages/:id/levels - Get levels for a language
router.get('/:id/levels', getLanguageLevels);

// Single dynamic parameter routes LAST
// GET /api/languages/:id - Get single language with levels (by ID or slug)
router.get('/:id', getLanguage);


/* ========================
   ADMIN ROUTES
   All admin routes start with /admin so they won't conflict
   ======================== */
// Static admin routes first (no parameters)
// GET /api/languages/admin/all - Get all languages (admin)
router.get('/admin/all', getLanguagesAdmin);

// GET /api/languages/admin/applications - Get all applications (admin)
router.get('/admin/applications', getApplications);

// POST /api/languages/admin/create - Create new language (admin)
router.post('/admin/create', createLanguage);

// Longer dynamic paths before shorter ones
// POST /api/languages/admin/:id/levels - Create level for language (admin)
router.post('/admin/:id/levels', createLevel);

// PUT /api/languages/admin/applications/:id/status - Update application status and admin notes (admin)
router.put('/admin/applications/:id/status', updateApplicationStatus);

// PUT /api/languages/admin/levels/:id - Update level (admin)
router.put('/admin/levels/:id', updateLevel);

// DELETE /api/languages/admin/levels/:id - Delete level (admin)
router.delete('/admin/levels/:id', deleteLevel);

// Single parameter dynamic routes LAST
// GET /api/languages/admin/:id - Get single language by ID (admin)
router.get('/admin/:id', getLanguageAdmin);

// PUT /api/languages/admin/:id - Update language (admin)
router.put('/admin/:id', updateLanguage);

// DELETE /api/languages/admin/:id - Delete language (admin)
router.delete('/admin/:id', deleteLanguage);

module.exports = router;
