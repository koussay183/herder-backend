const Job = require('../models/Job');
const JobApplication = require('../models/JobApplication');
const { uploadImage } = require('../utils/cloudinaryUtils');
const fs = require('fs').promises;
const { getIO } = require("../config/socket");
const Notification = require("../models/Notification");
const { sendJobApplicationEmail } = require('../utils/emailService');

// Validate salary structure based on type
const validateSalary = (salary) => {
  if (!salary || !salary.type) {
    throw new Error('Salary type is required');
  }

  const { type, currency, period, min, max, amount, experienceBased } = salary;

  // Validate common fields
  if (!currency || typeof currency !== 'string') {
    throw new Error('Salary currency is required and must be a string');
  }

  if (!period || !['hourly', 'monthly', 'yearly'].includes(period)) {
    throw new Error('Salary period must be hourly, monthly, or yearly');
  }

  switch (type) {
    case 'range':
      if (typeof min !== 'number' || typeof max !== 'number') {
        throw new Error('For range salary type, both min and max must be numbers');
      }
      if (min >= max) {
        throw new Error('Salary min must be less than max for range type');
      }
      break;

    case 'fixed':
      if (typeof amount !== 'number' || amount <= 0) {
        throw new Error('For fixed salary type, amount must be a positive number');
      }
      break;

    case 'experience-based':
      // experienceBased is optional - if not provided, salary is negotiable
      if (experienceBased && typeof experienceBased === 'object') {
        const requiredLevels = ['entry', 'mid', 'senior', 'executive'];
        for (const level of requiredLevels) {
          if (experienceBased[level] !== undefined && (typeof experienceBased[level] !== 'number' || experienceBased[level] <= 0)) {
            throw new Error(`Experience-based salary ${level} level must be a positive number if provided`);
          }
        }
      }
      // If experienceBased is not provided or empty, it means salary is negotiable
      break;

    default:
      throw new Error('Salary type must be range, fixed, or experience-based');
  }

  return true;
};

// Get recommended jobs (public)
const getRecommendedJobs = async (req, res) => {
  try {
    // Get 3 recommended jobs based on featured status, recent postings, and high application count
    const recommendedJobs = await Job.find({ 
      status: 'published',
      applicationDeadline: { $gte: new Date() } // Only jobs with future deadlines
    })
    .select('title country city category salary description.summary featured applicationDeadline createdAt')
    .sort({ 
      featured: -1,        // Featured jobs first
      createdAt: -1        // Then most recent
    })
    .limit(3);

    // If we don't have 3 jobs, get any available published jobs
    if (recommendedJobs.length < 3) {
      const additionalJobs = await Job.find({ 
        status: 'published',
        _id: { $nin: recommendedJobs.map(job => job._id) }
      })
      .select('title country city category salary description.summary featured applicationDeadline createdAt')
      .sort({ createdAt: -1 })
      .limit(3 - recommendedJobs.length);

      recommendedJobs.push(...additionalJobs);
    }

    res.json({
      success: true,
      count: recommendedJobs.length,
      data: recommendedJobs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// PUBLIC ROUTES

// Get all published jobs
const getJobs = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      country, 
      category, 
      minSalary, 
      maxSalary, 
      search 
    } = req.query;

    const query = { status: 'published' };

    // Add filters
    if (country) query.country = { $regex: country, $options: 'i' };
    if (category) query.category = { $regex: category, $options: 'i' };
    
    // Salary filtering - handle different salary types
    if (minSalary || maxSalary) {
      const min = minSalary ? parseInt(minSalary) : 0;
      const max = maxSalary ? parseInt(maxSalary) : Number.MAX_SAFE_INTEGER;
      
      query.$or = [
        // Range type: check if range overlaps with requested range
        {
          'salary.type': 'range',
          'salary.min': { $lte: max },
          'salary.max': { $gte: min }
        },
        // Fixed type: check if amount is within range
        {
          'salary.type': 'fixed',
          'salary.amount': { $gte: min, $lte: max }
        },
        // Experience-based type: check if specific amounts are within range, or include negotiable ones
        {
          'salary.type': 'experience-based',
          $or: [
            // Has specific amounts that match the range
            { 'salary.experienceBased.entry': { $gte: min, $lte: max } },
            { 'salary.experienceBased.mid': { $gte: min, $lte: max } },
            { 'salary.experienceBased.senior': { $gte: min, $lte: max } },
            { 'salary.experienceBased.executive': { $gte: min, $lte: max } },
            // Negotiable salaries (no specific amounts set)
            { 'salary.experienceBased': { $exists: false } },
            { 'salary.experienceBased': null },
            { 'salary.experienceBased.entry': null },
            { 'salary.experienceBased.mid': null },
            { 'salary.experienceBased.senior': null },
            { 'salary.experienceBased.executive': null }
          ]
        }
      ];
    }

    // Text search
    if (search) {
      query.$text = { $search: search };
    }

    const jobs = await Job.find(query)
      .select('title country city category salary description.summary featured applicationDeadline createdAt')
      .sort({ featured: -1, createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Job.countDocuments(query);

    res.json({
      success: true,
      data: jobs,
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

// Get single job
const getJob = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Find job by ID without status restriction (allows viewing draft jobs)
    const job = await Job.findOne({ _id: id });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    res.json({
      success: true,
      data: job
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// Apply for job (with CV upload)
const applyForJob = async (req, res) => {
  try {
    const { id: jobId } = req.params;
    const { name, email, phone, country, coverLetter, message } = req.body;
    const finalCoverLetter = coverLetter || message;

    // Check if job exists and is published
    const job = await Job.findOne({ _id: jobId, status: 'published' });
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found or not available'
      });
    }

    // Check if CV file is provided
    console.log('Received files:', req.files);
    console.log('Received body:', req.body);
    
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'CV file is required'
      });
    }

    // Separate CV and other files
    const cvFiles = req.files.filter(file => file.fieldname === 'cv');
    const otherFiles = req.files.filter(file => file.fieldname === 'otherFiles' || file.fieldname === 'other');

    if (cvFiles.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'CV file is required'
      });
    }

    if (cvFiles.length > 1) {
      return res.status(400).json({
        success: false,
        message: 'Only one CV file is allowed'
      });
    }

    if (otherFiles.length > 5) {
      return res.status(400).json({
        success: false,
        message: 'Maximum 5 additional files allowed'
      });
    }

    // Upload all files to Cloudinary
    const uploadedFiles = [];

    // Upload CV file
    const cvFile = cvFiles[0];
    try {
      const cvUploadResult = await uploadImage(
        cvFile.path,
        `yasmine-working-abroad/applications/${new Date().getFullYear()}/${jobId}`
      );

      uploadedFiles.push({
        type: 'cv',
        url: cvUploadResult.secure_url,
        meta: {
          originalName: cvFile.originalname,
          size: cvFile.size,
          mimetype: cvFile.mimetype,
          publicId: cvUploadResult.public_id
        }
      });

      // Clean up CV temporary file
      await fs.unlink(cvFile.path);
    } catch (uploadError) {
      // Clean up temporary file if upload fails
      if (cvFile.path) await fs.unlink(cvFile.path).catch(() => {});
      throw uploadError;
    }

    // Upload other files if provided
    for (const file of otherFiles) {
      try {
        const uploadResult = await uploadImage(
          file.path,
          `yasmine-working-abroad/applications/${new Date().getFullYear()}/${jobId}`
        );

        uploadedFiles.push({
          type: 'other',
          url: uploadResult.secure_url,
          meta: {
            originalName: file.originalname,
            size: file.size,
            mimetype: file.mimetype,
            publicId: uploadResult.public_id
          }
        });

        // Clean up temporary file
        await fs.unlink(file.path);
      } catch (uploadError) {
        // Clean up temporary file if upload fails
        if (file.path) await fs.unlink(file.path).catch(() => {});
        throw uploadError;
      }
    }

    // Create application with manual reference ID generation
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomId = Math.random().toString(36).substr(2, 6).toUpperCase();
    const referenceId = `JOB-${date}-${randomId}`;

    const application = await JobApplication.create({
      jobId,
      applicant: { name, email, phone, country },
      files: uploadedFiles,
      coverLetter: finalCoverLetter,
      referenceId,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });

    const notif = new Notification({
      title : application.applicant.name + " Applied to a Job",
      type : "jobApply"
    });
    await notif.save();

    getIO().to("admins").emit("adminNotification",{
      type : "jobApply",
      title : application.applicant.name + " Applied to a Job"
    });

    // Send email notification for job application
    try {
      await sendJobApplicationEmail({
        applicant: application.applicant,
        job: {
          title: job.title,
          city: job.city,
          country: job.country,
          category: job.category
        },
        coverLetter: application.coverLetter,
        referenceId: application.referenceId
      });
    } catch (emailError) {
      console.error('Failed to send job application email:', emailError);
      // Don't fail the application if email fails
    }

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data: {
        referenceId: application.referenceId,
        status: application.status
      }
    });
  } catch (error) {
    // Clean up temporary files if there's an error
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        try {
          if (file.path) {
            await fs.unlink(file.path);
            console.log(`Temporary file deleted after error: ${file.path}`);
          }
        } catch (unlinkError) {
          console.error('Error deleting temporary file after error:', unlinkError.message);
        }
      }
    }

    res.status(400).json({
      success: false,
      message: 'Bad Request',
      error: error.message
    });
  }
};

// ADMIN ROUTES

// Get all jobs (admin)
const getJobsAdmin = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search } = req.query;
    const query = {};

    if (status) query.status = status;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { country: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } }
      ];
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

// Create job (admin)
const createJob = async (req, res) => {
  try {
    // Validate salary if provided
    if (req.body.salary) {
      validateSalary(req.body.salary);
    }

    const job = await Job.create(req.body);

    res.status(201).json({
      success: true,
      message: 'Job created successfully',
      data: job
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Bad Request',
      error: error.message
    });
  }
};

// Update job (admin)
const updateJob = async (req, res) => {
  try {
    // Find the job first
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    // Validate salary if being updated
    if (req.body.salary) {
      validateSalary(req.body.salary);
    }

    // Update fields
    Object.keys(req.body).forEach(key => {
      job[key] = req.body[key];
    });

    // Save to trigger pre-save middleware for slug generation
    await job.save();

    res.json({
      success: true,
      message: 'Job updated successfully',
      data: job
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Bad Request',
      error: error.message
    });
  }
};

// Delete job (admin)
const deleteJob = async (req, res) => {
  try {
    const job = await Job.findByIdAndDelete(req.params.id);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    res.json({
      success: true,
      message: 'Job deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// Get job applications (admin)
const getJobApplications = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, jobId } = req.query;
    const query = {};

    if (status) query.status = status;
    if (jobId) query.jobId = jobId;

    const applications = await JobApplication.find(query)
      .populate('jobId', 'title')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await JobApplication.countDocuments(query);

    // Modify CV URLs to use our proxy endpoints
    const applicationsData = applications.map(app => {
      const appData = app.toJSON();
      
      if (appData.cvUrl) {
        appData.cvViewUrl = `/api/jobs/admin/applications/${app._id}/cv?action=view`;
        appData.cvDownloadUrl = `/api/jobs/admin/applications/${app._id}/cv?action=download`;
        // Keep original URL for internal use but don't expose it
        delete appData.cvUrl;
      }
      
      return appData;
    });

    res.json({
      success: true,
      data: applicationsData,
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
const updateJobApplicationStatus = async (req, res) => {
  try {
    const { status, notes } = req.body;
    
    const application = await JobApplication.findByIdAndUpdate(
      req.params.id,
      { status, notes },
      { new: true }
    ).populate('jobId', 'title');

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

// Get single application (admin)
const getJobApplication = async (req, res) => {
  try {
    const application = await JobApplication.findById(req.params.id)
      .populate('jobId', 'title country city');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    // Convert to JSON and modify CV URL to use our proxy endpoint
    const applicationData = application.toJSON();
    
    if (applicationData.cvUrl) {
      // Replace the direct Cloudinary URL with our proxy endpoint
      applicationData.cvViewUrl = `/api/jobs/admin/applications/${application._id}/cv?action=view`;
      applicationData.cvDownloadUrl = `/api/jobs/admin/applications/${application._id}/cv?action=download`;
      // Keep original URL for internal use but don't expose it
      delete applicationData.cvUrl;
    }

    res.json({
      success: true,
      data: applicationData
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// Get application status by reference ID (public)
const getApplicationStatus = async (req, res) => {
  try {
    const { referenceId } = req.params;

    if (!referenceId) {
      return res.status(400).json({
        success: false,
        message: 'Reference ID is required'
      });
    }

    const application = await JobApplication.findOne({ referenceId })
      .populate('jobId', 'title country city company')
      .select('referenceId status createdAt updatedAt notes jobId applicant.name applicant.email');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found. Please check your reference ID.'
      });
    }

    // Format the response for user-friendly display
    const statusInfo = {
      referenceId: application.referenceId,
      status: application.status,
      applicantName: application.applicant.name,
      applicantEmail: application.applicant.email,
      job: {
        title: application.jobId.title,
        company: application.jobId.company,
        location: `${application.jobId.city}, ${application.jobId.country}`
      },
      submittedAt: application.createdAt,
      lastUpdated: application.updatedAt,
      notes: application.notes || null,
      statusMessage: getStatusMessage(application.status)
    };

    res.json({
      success: true,
      data: statusInfo
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
};

// Helper function to get user-friendly status messages
const getStatusMessage = (status) => {
  const statusMessages = {
    'pending': 'Your application has been received and is under review.',
    'reviewing': 'Your application is currently being reviewed by our team.',
    'shortlisted': 'Congratulations! You have been shortlisted for this position.',
    'interview_scheduled': 'An interview has been scheduled. You should receive details soon.',
    'rejected': 'Thank you for your interest. Unfortunately, we have decided to proceed with other candidates.',
    'accepted': 'Congratulations! Your application has been accepted.',
    'withdrawn': 'This application has been withdrawn.'
  };
  
  return statusMessages[status] || 'Application status is being processed.';
};

// Serve CV file (admin) - Proxy to Cloudinary with proper headers
const getCVFile = async (req, res) => {
  try {
    const application = await JobApplication.findById(req.params.applicationId);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    if (!application.files || application.files.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No files found for this application'
      });
    }

    // Get file index from query params (default to 0 for backward compatibility)
    const fileIndex = parseInt(req.query.fileIndex) || 0;
    const fileType = req.query.fileType; // 'cv' or 'other'

    let selectedFile;

    if (fileType) {
      // Find file by type
      selectedFile = application.files.find(file => file.type === fileType);
      if (!selectedFile) {
        return res.status(404).json({
          success: false,
          message: `No ${fileType} file found for this application`
        });
      }
    } else {
      // Use file index
      if (fileIndex >= application.files.length) {
        return res.status(404).json({
          success: false,
          message: `File index ${fileIndex} not found. Available files: ${application.files.length}`
        });
      }
      selectedFile = application.files[fileIndex];
    }

    // Get the action from query params (view or download)
    const action = req.query.action || 'view';
    
    // Fetch the file from Cloudinary
    let fetchFn;
    if (typeof fetch === 'function') {
      fetchFn = fetch;
    } else {
      const mod = await import('node-fetch');
      fetchFn = mod.default || mod;
    }
    const response = await fetchFn(selectedFile.url);
    
    if (!response.ok) {
      return res.status(404).json({
        success: false,
        message: 'File not accessible'
      });
    }

    // Set appropriate headers based on action
    const originalName = selectedFile.meta?.originalName || `file-${selectedFile.type}.pdf`;
    const mimeType = selectedFile.meta?.mimetype || 'application/pdf';
    
    if (action === 'download') {
      res.setHeader('Content-Disposition', `attachment; filename="${originalName}"`);
    } else {
      res.setHeader('Content-Disposition', `inline; filename="${originalName}"`);
    }
    
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'no-cache');
    
    // Stream the file to response
    try {
      // Prefer existing Node.js stream (node-fetch v2)
      if (response.body && typeof response.body.pipe === 'function') {
        response.body.pipe(res);
        return;
      }

      // If running in Node 18+ or fetch returns a WHATWG ReadableStream, convert to Node stream
      const { Readable } = require('stream');
      if (response.body && typeof Readable.fromWeb === 'function') {
        const nodeStream = Readable.fromWeb(response.body);
        nodeStream.pipe(res);
        return;
      }

      // Fallback: buffer the response and send
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const contentLength = response.headers && response.headers.get ? response.headers.get('content-length') : null;
      if (contentLength) {
        res.setHeader('Content-Length', contentLength);
      }
      res.end(buffer);
    } catch (streamError) {
      console.error('Streaming fallback error:', streamError);
      return res.status(500).json({
        success: false,
        message: 'Error streaming file',
        error: streamError.message
      });
    }
    
  } catch (error) {
    console.error('Error serving file:', error);
    res.status(500).json({
      success: false,
      message: 'Error serving file',
      error: error.message
    });
  }
};

module.exports = {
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
};
