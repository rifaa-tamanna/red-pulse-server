# 🩸 RedPulse Backend — REST API

RedPulse is a blood donation platform that connects blood donors with people who need blood across Bangladesh.

This repository contains the backend REST API built with Express.js, TypeScript, and MongoDB Native Driver. It handles authentication, user management, donation requests, and other platform operations.

## 🌐 Live API

**Backend:** https://red-pulse-server-opal.vercel.app/

**Frontend:** https://red-pulse-tau.vercel.app/

## 📂 Repository

- **Backend:** https://github.com/rifaa-tamanna/red-pulse-server
- **Frontend:** https://github.com/rifaa-tamanna/red-pulse

## ✨ Key Features

- RESTful API development with Express.js.
- User authentication using Better Auth.
- Session-based authentication and protected routes.
- User profile management.
- User role and status management.
- Donation request creation and management.
- Blood donation request status tracking.
- Request validation using Zod.
- MongoDB database integration.
- Payment and funding functionality.
- Role-based access control.
- CORS configuration for frontend integration.

## 🛠️ Technology Stack

- Node.js
- Express.js
- TypeScript
- MongoDB Native Driver
- Better Auth
- Zod
- dotenv
- CORS

## 📁 Project Structure

```text
src/
├── config/
│   ├── auth.ts
│   └── db.ts
├── middlewares/
│   └── auth.middleware.ts
├── modules/
│   ├── users/
│   ├── availability/
│   ├── donation-requests/
│   └── payments/
├── routes/
│   └── index.ts
├── types/
│   └── express.d.ts
├── app.ts
└── server.ts
```

## 🔗 API Base URL

```text
https://red-pulse-server-opal.vercel.app/api/v1
```

## 📌 API Modules

| Module | Description |
|---|---|
| Users | User profile and account management |
| Availability | Blood donor availability |
| Donation Requests | Create and manage donation requests |
| Payments | Payment and funding operations |

### Example API Endpoint

**Create Donation Request**

```http
POST /api/v1/donation-requests
```

Requires an authenticated user session.

## 🚀 Run Locally

### 1. Clone the repository

```bash
git clone https://github.com/rifaa-tamanna/red-pulse-server.git
```

### 2. Navigate to the project

```bash
cd red-pulse-server
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory:

```env
PORT=5000

DB_USER=your_mongodb_username
DB_PASSWORD=your_mongodb_password

BETTER_AUTH_SECRET=your_better_auth_secret
BETTER_AUTH_URL=http://localhost:3000

CLIENT_URL=http://localhost:3000
```

## 🗄️ Database

**Database:** MongoDB Atlas

**Database Name:** `red-pulse`

The backend uses the native MongoDB Node.js driver without Mongoose.

## 🔐 Authentication & Authorization

- Better Auth handles user authentication and sessions.
- Protected API routes verify authenticated sessions.
- User roles include Donor, Volunteer, and Admin.
- User status management supports Active and Blocked accounts.
- Zod validates incoming request data.

## 🚀 Deployment

The backend is deployed on Vercel.

**Live URL:** https://red-pulse-server-opal.vercel.app/

---

**RedPulse — Connecting Donors, Saving Lives. ❤️**
