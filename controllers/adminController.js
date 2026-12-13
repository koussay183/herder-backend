const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Static Admin Credentials (Generated securely)
const ADMIN_CREDENTIALS = {
  adminId: 'admin_yasmine_2025',
  // Password: AdminYasmine@2025! (hashed with bcrypt)
  passwordHash: '$2b$12$woDrOSgltKC0T7umSQNFfu2GtZOOJhaPzXaNHZ0TDooMnXB7nNzc2'
};

// JWT Secret (in production, this should be in environment variables)
const JWT_SECRET = process.env.JWT_SECRET || 'yasmine_admin_secret_key_2025';

/**
 * Admin Login
 * POST /api/admin/login
 * Body: { adminId, adminPassword }
 */
const adminLogin = async (req, res) => {
  try {
    const { adminId, adminPassword } = req.body;

    // Validation
    if (!adminId || !adminPassword) {
      return res.status(400).json({
        success: false,
        message: 'Admin ID and password are required'
      });
    }

    // Check admin ID
    if (adminId !== ADMIN_CREDENTIALS.adminId) {
      return res.status(401).json({
        success: false,
        message: 'Invalid admin credentials'
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(adminPassword, ADMIN_CREDENTIALS.passwordHash);
    
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid admin credentials'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        adminId: adminId,
        role: 'admin',
        timestamp: Date.now()
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Successful login
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        adminId: adminId,
        role: 'admin',
        expiresIn: '24h'
      }
    });

    // Log successful login
    console.log(`Admin login successful: ${adminId} at ${new Date().toISOString()}`);

  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login',
      error: error.message
    });
  }
};

/**
 * Verify Admin Token Middleware
 * Use this middleware to protect admin routes
 */
const verifyAdminToken = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]; // Bearer token

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required'
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    if (decoded.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }

    req.admin = decoded;
    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token'
    });
  }
};

/**
 * Get Admin Profile
 * GET /api/admin/profile
 */
const getAdminProfile = (req, res) => {
  res.json({
    success: true,
    data: {
      adminId: req.admin.adminId,
      role: req.admin.role,
      loginTime: new Date(req.admin.timestamp).toISOString()
    }
  });
};

/**
 * Admin Logout (Optional - mainly for frontend)
 * POST /api/admin/logout
 */
const adminLogout = (req, res) => {
  // Since we're using JWT, logout is handled on frontend by removing token
  // But we can log the logout event
  console.log(`Admin logout: ${req.admin.adminId} at ${new Date().toISOString()}`);
  
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
};

module.exports = {
  adminLogin,
  verifyAdminToken,
  getAdminProfile,
  adminLogout
};