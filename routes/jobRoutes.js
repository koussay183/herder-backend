const express = require('express');
const multer = require('multer');
const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // Make sure this directory exists
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + '.' + file.originalname.split('.').pop());
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: function (req, file, cb) {
    // Accept PDF, DOC, DOCX, JPG, PNG, TXT files
    const allowedMimes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
      'text/plain'
    ];

    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, DOC, DOCX, JPG, PNG, and TXT files are allowed'), false);
    }
  }
});

const {
  // Public routes
  getJobs,
  getJob,
  getRecommendedJobs,
  applyForJob,
  getApplicationStatus,
  // Admin routes
  getJobsAdmin,
  createJob,
  updateJob,
  deleteJob,
  getJobApplications,
  getJobApplication,
  updateJobApplicationStatus,
  getCVFile
} = require('../controllers/jobController');

/* ========================
   ROUTE ORDERING - ADMIN ROUTES FIRST
   ======================== */

// ADMIN ROUTES (Static paths first to avoid conflicts)
// GET /api/jobs/admin/all - Get all jobs (admin)
router.get('/admin/all', getJobsAdmin);

// GET /api/jobs/admin - Alias for /admin/all (shortcut)
router.get('/admin', getJobsAdmin);

// GET /api/jobs/admin/applications - Get all job applications (admin)
router.get('/admin/applications', getJobApplications);

// POST /api/jobs/admin/create - Create new job (admin)
router.post('/admin/create', createJob);

// GET /api/jobs/admin/applications/:id - Get single job application (admin)
router.get('/admin/applications/:id', getJobApplication);

// PUT /api/jobs/admin/applications/:id/status - Update job application status (admin)
router.put('/admin/applications/:id/status', updateJobApplicationStatus);

// GET /api/jobs/admin/applications/:applicationId/cv - Get CV file (admin)
router.get('/admin/applications/:applicationId/cv', getCVFile);

// PUT /api/jobs/admin/:id - Update job (admin)
router.put('/admin/:id', updateJob);

// DELETE /api/jobs/admin/:id - Delete job (admin)
router.delete('/admin/:id', deleteJob);

/* ========================
   PUBLIC ROUTES
   ======================== */

// GET /api/jobs - Get all published jobs with filters
router.get('/', getJobs);

// GET /api/jobs/recommended - Get 3 recommended jobs
router.get('/recommended', getRecommendedJobs);

// GET /api/jobs/application/:referenceId - Get application status by reference ID (public)
router.get('/application/:referenceId', getApplicationStatus);

// POST /api/jobs/:id/apply - Apply for a job with CV and other files upload
router.post('/:id/apply', upload.any(), applyForJob);

// GET /api/jobs/:id - Get single job (by ID or slug) - MUST BE ABSOLUTE LAST
router.get('/:id', getJob);

module.exports = router;
