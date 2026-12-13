# 🚀 Complete Backend API Documentation for Admin Dashboard

## Base URL: `http://localhost:5000/api`

---

## 🔐 ADMIN AUTHENTICATION

### POST `/admin/login`
**Description:** Admin login with static credentials
```javascript
// Request
{
  "adminId": "admin_yasmine_2025",
  "adminPassword": "AdminYasmine@2025!"
}

// Response (Success)
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "adminId": "admin_yasmine_2025",
    "role": "admin",
    "expiresIn": "24h"
  }
}

// Response (Error)
{
  "success": false,
  "message": "Invalid admin credentials"
}
```

### GET `/admin/verify`
**Description:** Verify admin token validity
**Headers:** `Authorization: Bearer <token>`
```javascript
// Response
{
  "success": true,
  "message": "Admin token is valid",
  "data": {
    "adminId": "admin_yasmine_2025",
    "role": "admin",
    "valid": true
  }
}
```

### GET `/admin/profile`
**Description:** Get admin profile information
**Headers:** `Authorization: Bearer <token>`

### POST `/admin/logout`
**Description:** Admin logout (logs event)
**Headers:** `Authorization: Bearer <token>`

### GET `/admin/dashboard`
**Description:** Basic admin dashboard data
**Headers:** `Authorization: Bearer <token>`

---

## 💼 JOBS MANAGEMENT

### GET `/jobs/admin/all`
**Description:** Get all jobs for admin with pagination and filters
**Headers:** `Authorization: Bearer <token>`
**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 10)
- `search` (string): Search in title, company, or description
- `status` (string): Filter by status (published, draft, archived)
- `location` (string): Filter by location
- `company` (string): Filter by company
- `type` (string): Filter by job type (full-time, part-time, contract, etc.)

```javascript
// Response
{
  "success": true,
  "data": [
    {
      "_id": "job_id",
      "title": "Software Engineer",
      "company": "Tech Corp",
      "location": "Tunisia",
      "status": "published",
      "type": "full-time",
      "salary": {
        "min": 1000,
        "max": 2000,
        "currency": "TND"
      },
      "createdAt": "2025-09-17T10:00:00.000Z",
      "applicationsCount": 15
    }
  ],
  "pagination": {
    "total": 100,
    "page": 1,
    "pages": 10,
    "limit": 10
  }
}
```

### POST `/jobs/admin/create`
**Description:** Create a new job
**Headers:** `Authorization: Bearer <token>`
```javascript
// Request Body
{
  "title": "Software Engineer",
  "company": "Tech Corp",
  "description": "Job description...",
  "requirements": ["React", "Node.js"],
  "location": "Tunisia",
  "type": "full-time",
  "status": "published",
  "salary": {
    "min": 1000,
    "max": 2000,
    "currency": "TND"
  },
  "benefits": ["Health Insurance", "Remote Work"],
  "applicationDeadline": "2025-12-31T23:59:59.000Z"
}
```

### PUT `/jobs/admin/:id`
**Description:** Update existing job
**Headers:** `Authorization: Bearer <token>`
**Body:** Same as create job

### DELETE `/jobs/admin/:id`
**Description:** Delete job
**Headers:** `Authorization: Bearer <token>`

---

## 📄 JOB APPLICATIONS MANAGEMENT

### GET `/jobs/admin/applications`
**Description:** Get all job applications
**Headers:** `Authorization: Bearer <token>`
**Query Parameters:**
- `page`, `limit`: Pagination
- `status`: Filter by status (new, reviewed, approved, rejected)
- `jobId`: Filter by specific job
- `search`: Search in applicant name or email

```javascript
// Response
{
  "success": true,
  "data": [
    {
      "_id": "application_id",
      "referenceId": "JOB-20250917-ABC123",
      "jobId": {
        "_id": "job_id",
        "title": "Software Engineer",
        "company": "Tech Corp"
      },
      "applicant": {
        "name": "John Doe",
        "email": "john@example.com",
        "phone": "+216123456789"
      },
      "status": "new",
      "cvPath": "/uploads/cv-123.pdf",
      "createdAt": "2025-09-17T10:00:00.000Z"
    }
  ],
  "pagination": { ... }
}
```

### GET `/jobs/admin/applications/:id`
**Description:** Get single job application details
**Headers:** `Authorization: Bearer <token>`

### PUT `/jobs/admin/applications/:id/status`
**Description:** Update job application status
**Headers:** `Authorization: Bearer <token>`
```javascript
// Request Body
{
  "status": "approved", // new, reviewed, approved, rejected
  "notes": "Great candidate, proceed to interview"
}
```

### GET `/jobs/admin/applications/:applicationId/cv`
**Description:** Get CV file
**Headers:** `Authorization: Bearer <token>`
**Query Parameters:**
- `action`: "view" (default) or "download"

---

## 🌐 LANGUAGES MANAGEMENT

### GET `/languages/admin/all`
**Description:** Get all languages with levels count
**Headers:** `Authorization: Bearer <token>`
**Query Parameters:**
- `page`, `limit`: Pagination
- `search`: Search in language name or description

```javascript
// Response
{
  "success": true,
  "data": [
    {
      "_id": "language_id",
      "name": "German",
      "slug": "german",
      "description": "Learn German language",
      "visible": true,
      "featured": true,
      "levelsCount": 6,
      "applicationsCount": 25,
      "createdAt": "2025-09-17T10:00:00.000Z"
    }
  ],
  "pagination": { ... }
}
```

### POST `/languages/admin/create`
**Description:** Create new language
**Headers:** `Authorization: Bearer <token>`
```javascript
// Request Body
{
  "name": "German",
  "description": "Learn German language",
  "slogan": "Master German with us",
  "visible": true,
  "featured": false,
  "meta": {
    "keywords": ["german", "language", "learning"],
    "description": "German language courses"
  }
}
```

### PUT `/languages/admin/:id`
**Description:** Update language
**Headers:** `Authorization: Bearer <token>`

### DELETE `/languages/admin/:id`
**Description:** Delete language (and all its levels)
**Headers:** `Authorization: Bearer <token>`

---

## 📚 LANGUAGE LEVELS MANAGEMENT

### POST `/languages/admin/:id/levels`
**Description:** Create level for specific language
**Headers:** `Authorization: Bearer <token>`
```javascript
// Request Body
{
  "name": "A1.1 - Beginner",
  "description": "Basic German for beginners",
  "order": 1,
  "difficulty": "beginner",
  "prerequisites": [],
  "objectives": ["Basic conversation", "Simple grammar"],
  "visible": true
}
```

### PUT `/languages/admin/levels/:id`
**Description:** Update language level
**Headers:** `Authorization: Bearer <token>`

### DELETE `/languages/admin/levels/:id`
**Description:** Delete language level
**Headers:** `Authorization: Bearer <token>`

---

## 🎓 LANGUAGE APPLICATIONS MANAGEMENT

### GET `/languages/admin/applications`
**Description:** Get all language applications
**Headers:** `Authorization: Bearer <token>`
**Query Parameters:**
- `page`, `limit`: Pagination
- `status`: Filter by status
- `languageId`: Filter by language
- `levelId`: Filter by level

```javascript
// Response
{
  "success": true,
  "data": [
    {
      "_id": "application_id",
      "referenceId": "LANG-20250917-XYZ789",
      "languageId": {
        "_id": "language_id",
        "name": "German"
      },
      "levelId": {
        "_id": "level_id",
        "name": "A1.1 - Beginner"
      },
      "applicant": {
        "name": "Jane Smith",
        "email": "jane@example.com",
        "country": "Tunisia"
      },
      "status": "new",
      "createdAt": "2025-09-17T10:00:00.000Z"
    }
  ]
}
```

### PUT `/languages/admin/applications/:id/status`
**Description:** Update language application status
**Headers:** `Authorization: Bearer <token>`
```javascript
// Request Body
{
  "status": "approved", // new, reviewed, approved, rejected, enrolled, waitlisted
  "waitingListPosition": 5 // if status is waitlisted
}
```

---

## 📅 SESSIONS MANAGEMENT

### GET `/sessions/admin/all`
**Description:** Get all sessions for admin
**Headers:** `Authorization: Bearer <token>`
**Query Parameters:**
- `status`: Filter by status (scheduled, active, completed, cancelled)
- `type`: Filter by type (online, in-person, hybrid)
- `languageId`: Filter by language
- `levelId`: Filter by level

```javascript
// Response
{
  "success": true,
  "data": [
    {
      "_id": "session_id",
      "name": "German A1.1 - Session September 2025",
      "levelId": {
        "_id": "level_id",
        "name": "A1.1 - Beginner",
        "languageId": {
          "_id": "language_id",
          "name": "German"
        }
      },
      "type": "online",
      "status": "scheduled",
      "schedule": {
        "startDate": "2025-09-20T00:00:00.000Z",
        "endDate": "2025-11-15T00:00:00.000Z",
        "daysOfWeek": ["tuesday", "thursday", "saturday"],
        "timeSlot": {
          "start": "19:00",
          "end": "22:00"
        }
      },
      "capacity": {
        "maxStudents": 15,
        "currentEnrollment": 8,
        "waitingList": 0
      },
      "pricing": {
        "amount": 450,
        "currency": "TND"
      }
    }
  ]
}
```

### POST `/sessions/admin`
**Description:** Create new session
**Headers:** `Authorization: Bearer <token>`
```javascript
// Request Body
{
  "levelId": "level_id",
  "name": "German A1.1 - Session October 2025",
  "type": "online",
  "platform": "ZOOM",
  "schedule": {
    "startDate": "2025-10-01T00:00:00.000Z",
    "endDate": "2025-12-01T00:00:00.000Z",
    "daysOfWeek": ["monday", "wednesday", "friday"],
    "timeSlot": {
      "start": "18:00",
      "end": "21:00"
    },
    "sessionsPerWeek": 3
  },
  "duration": {
    "totalHours": 81,
    "totalWeeks": 9,
    "hoursPerSession": 3
  },
  "pricing": {
    "amount": 500,
    "currency": "TND"
  },
  "capacity": {
    "maxStudents": 12
  },
  "instructor": {
    "name": "Prof. Hans Weber",
    "qualifications": ["Master's in Germanic Languages"]
  }
}
```

### PUT `/sessions/admin/:id`
**Description:** Update session
**Headers:** `Authorization: Bearer <token>`

### DELETE `/sessions/admin/:id`
**Description:** Delete session
**Headers:** `Authorization: Bearer <token>`

### GET `/sessions/admin/:id/applications`
**Description:** Get applications for specific session
**Headers:** `Authorization: Bearer <token>`

---

## 📧 CONTACT MESSAGES MANAGEMENT

### GET `/contact/admin/messages`
**Description:** Get all contact messages
**Headers:** `Authorization: Bearer <token>`
**Query Parameters:**
- `page`, `limit`: Pagination
- `status`: Filter by status (unread, read, replied, archived)
- `search`: Search in name, email, or message

```javascript
// Response
{
  "success": true,
  "data": [
    {
      "_id": "message_id",
      "name": "John Customer",
      "email": "john@example.com",
      "phone": "+216123456789",
      "subject": "Question about German courses",
      "message": "I would like to know more about...",
      "status": "unread",
      "isArchived": false,
      "createdAt": "2025-09-17T10:00:00.000Z"
    }
  ],
  "pagination": { ... }
}
```

### GET `/contact/admin/messages/:id`
**Description:** Get single contact message
**Headers:** `Authorization: Bearer <token>`

### PUT `/contact/admin/messages/:id/read`
**Description:** Mark message as read
**Headers:** `Authorization: Bearer <token>`

### PUT `/contact/admin/messages/:id/archive`
**Description:** Archive/unarchive message
**Headers:** `Authorization: Bearer <token>`
```javascript
// Request Body
{
  "archived": true // or false to unarchive
}
```

### DELETE `/contact/admin/messages/:id`
**Description:** Delete contact message
**Headers:** `Authorization: Bearer <token>`

---

## 📊 STATISTICS & ANALYTICS

### GET `/stats/dashboard`
**Description:** Main dashboard statistics
**Headers:** `Authorization: Bearer <token>`
```javascript
// Response
{
  "success": true,
  "data": {
    "overview": {
      "totalJobs": 45,
      "publishedJobs": 40,
      "totalLanguages": 5,
      "totalLevels": 25,
      "totalSessions": 12,
      "activeSessions": 8
    },
    "applications": {
      "jobApplications": {
        "total": 250,
        "new": 15,
        "approved": 45,
        "pending": 20
      },
      "languageApplications": {
        "total": 180,
        "new": 25,
        "enrolled": 120,
        "waitlisted": 10
      }
    },
    "contacts": {
      "total": 85,
      "unread": 5,
      "thisMonth": 12
    },
    "recentActivity": [
      {
        "type": "job_application",
        "message": "New job application for Software Engineer",
        "timestamp": "2025-09-17T10:00:00.000Z"
      }
    ]
  }
}
```

### GET `/stats/jobs`
**Description:** Detailed jobs statistics
**Headers:** `Authorization: Bearer <token>`

### GET `/stats/language-applications`
**Description:** Language applications analytics
**Headers:** `Authorization: Bearer <token>`
**Query Parameters:**
- `period`: Number of days (default: 30)

### GET `/stats/job-applications`
**Description:** Job applications analytics
**Headers:** `Authorization: Bearer <token>`
**Query Parameters:**
- `period`: Number of days (default: 30)

### GET `/stats/contacts`
**Description:** Contact messages analytics
**Headers:** `Authorization: Bearer <token>`
**Query Parameters:**
- `period`: Number of days (default: 30)

### GET `/stats/comprehensive`
**Description:** Comprehensive analytics for charts and advanced insights
**Headers:** `Authorization: Bearer <token>`
**Query Parameters:**
- `period`: Number of days (default: 90)

---

## 🔍 PUBLIC ROUTES (For Reference)

### GET `/languages/application/:referenceId`
**Description:** Check language application status (public)
```javascript
// Example: GET /api/languages/application/LANG-20250917-XYZ789
```

### GET `/jobs/application/:referenceId`
**Description:** Check job application status (public)
```javascript
// Example: GET /api/jobs/application/JOB-20250917-ABC123
```

---

## 🚨 Error Handling

All endpoints return consistent error format:
```javascript
// Error Response
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message (in development)"
}
```

**Common HTTP Status Codes:**
- `200`: Success
- `400`: Bad Request (validation errors)
- `401`: Unauthorized (invalid/missing token)
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `500`: Internal Server Error

---

## 🔒 Authentication Notes

**All admin routes require authentication header:**
```javascript
Authorization: Bearer <jwt_token>
```

**Token expires in 24 hours**. Use `/admin/verify` to check token validity.

**If token is invalid/expired, redirect user to login page.**

---

## 📋 Data Models Summary

### Job Model
- title, company, description, requirements, location, type, status, salary, benefits, applicationDeadline

### Language Model  
- name, slug, description, slogan, visible, featured, meta

### Language Level Model
- name, description, order, difficulty, prerequisites, objectives, visible, languageId

### Session Model
- name, levelId, type, platform, schedule, duration, pricing, capacity, instructor, status

### Job Application Model
- referenceId, jobId, applicant details, status, cvPath, createdAt

### Language Application Model
- referenceId, languageId, levelId, sessionId, applicant details, status, waitingListPosition

### Contact Message Model
- name, email, phone, subject, message, status, isArchived, createdAt

---

This documentation provides everything needed to build a fully functional admin dashboard that integrates with your real backend API endpoints.