const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require("http");
const { initSocket } = require("./config/socket");

// Load environment variables
dotenv.config();

// Import configurations
const connectDB = require('./config/database');
const cloudinaryConfig = require('./config/cloudinary');
const logger = require('./middleware/logger');

// Import routes
const languageRoutes = require('./routes/languageRoutes');
const levelsRoutes = require('./routes/levelsRoutes');
const jobRoutes = require('./routes/jobRoutes');
const contactRoutes = require('./routes/contactRoutes');
const statsRoutes = require('./routes/statsRoutes');
const sessionRoutes = require('./routes/sessionRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();
const server = http.createServer(app);

// Init socket.io with server
initSocket(server);


// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(logger);

// Configure Cloudinary
cloudinaryConfig();

// Connect to MongoDB
connectDB();

// Basic route
app.get('/', (req, res) => {
  res.json({
    message: 'Yasmine Working Abroad Backend API',
    status: 'Server is running successfully!',
    environment: process.env.NODE_ENV
  });
});

// Health check route
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Routes
app.use('/api/languages', languageRoutes);
app.use('/api/levels', levelsRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// Handle 404 routes
app.use((req, res) => {
  res.status(404).json({
    message: 'Route not found'
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV}`);
  console.log(`📱 Server URL: http://localhost:${PORT}`);
  console.log(`🔌 Socket.io is ready for real-time connections`);
});