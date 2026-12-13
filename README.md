# Yasmine Working Abroad - Backend

## Project Structure
```
backend/
├── config/
│   ├── database.js          # MongoDB configuration
│   └── cloudinary.js        # Cloudinary configuration
├── controllers/
│   └── userController.js    # User controller logic
├── middleware/
│   ├── logger.js           # Request logging middleware
│   └── asyncHandler.js     # Async error handler
├── models/
│   └── User.js             # User model
├── routes/
│   └── userRoutes.js       # User routes
├── utils/
│   └── cloudinaryUtils.js  # Cloudinary utility functions
├── .env                    # Environment variables
├── index.js               # Main server file
└── package.json           # Dependencies and scripts
```

## Setup Instructions

### 1. Environment Variables
Copy and update the `.env` file with your actual credentials:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/yasmine_working_abroad
# For MongoDB Atlas, use:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/yasmine_working_abroad

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Email Configuration (if using nodemailer)
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
```

### 2. MongoDB Setup
- **Local MongoDB**: Install MongoDB locally and ensure it's running on port 27017
- **MongoDB Atlas**: Create a cluster and get your connection string

### 3. Cloudinary Setup
1. Sign up at [Cloudinary](https://cloudinary.com/)
2. Get your Cloud Name, API Key, and API Secret from the dashboard
3. Update the `.env` file with your Cloudinary credentials

### 4. Running the Application

#### Development Mode (with auto-restart):
```bash
npm run dev
```

#### Production Mode:
```bash
npm start
```

## API Endpoints

### Base URL: `http://localhost:5000`

#### Health Check
- **GET** `/` - Server status
- **GET** `/health` - Health check

#### User Routes
- **GET** `/api/users` - Get all users
- **GET** `/api/users/:id` - Get single user
- **POST** `/api/users` - Create new user
- **PUT** `/api/users/:id` - Update user
- **DELETE** `/api/users/:id` - Soft delete user
- **POST** `/api/users/:id/upload-image` - Upload profile image

## Dependencies

- **express**: Web framework
- **mongoose**: MongoDB ODM
- **cors**: Cross-origin resource sharing
- **dotenv**: Environment variable loader
- **cloudinary**: Image and video management
- **nodemailer**: Email sending (if needed)
- **nodemon**: Development auto-restart

## Features

- ✅ Express.js server setup
- ✅ MongoDB connection with Mongoose
- ✅ Cloudinary integration for image management
- ✅ CORS enabled
- ✅ Environment-based configuration
- ✅ Error handling middleware
- ✅ Request logging
- ✅ Sample User model and CRUD operations
- ✅ Image upload functionality
- ✅ Development and production scripts

## Next Steps

1. Update `.env` with your actual credentials
2. Add more models as needed
3. Implement additional routes
4. Add validation middleware if needed
5. Implement email functionality using nodemailer
6. Add authentication if required later

## Development Notes

- The server runs on port 5000 by default
- All user operations are logged to console
- Images are uploaded to Cloudinary with automatic transformations
- User deletion is soft delete (sets isActive to false)
- All routes return JSON responses with consistent structure
