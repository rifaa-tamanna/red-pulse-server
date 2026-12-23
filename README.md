# RedPulse Server

Backend REST API for **RedPulse** — a full-stack Blood Donation Application built with Node.js, Express 5, TypeScript, MongoDB, Better Auth, Zod, SSLCommerz, and Google Gemini AI.

## Live URLs
- **API Base URL:** https://red-pulse-server-opal.vercel.app
- **Frontend URL:** https://red-pulse-tau.vercel.app
- **Server GitHub:** https://github.com/rifaa-tamanna/red-pulse-server
- **Client GitHub:** https://github.com/rifaa-tamanna/red-pulse

## Features
- **Authentication & RBAC:** Better Auth MongoDB session verification (`authMiddleware`), `requireRole`, and `requireActiveUser` guards.
- **Users:** Public donor search (`/api/v1/users/search`), profile read/update (`/api/v1/users/me`), and admin user management (status filter, pagination, block/unblock, make volunteer/admin).
- **Donation Requests:** Public pending requests, personal requests, admin/volunteer management (volunteers restricted to status updates only), create/edit/delete, and donate confirmation (`pending` → `inprogress`).
- **Funding (SSLCommerz):** Initiate payments, handle `success`/`fail`/`cancel`/`ipn` callbacks with validation API, and aggregate total funding.
- **Dashboard Search & Analytics:** Live search (`/api/v1/dashboard/search`), public stats, and admin/volunteer daily/weekly/monthly trends (`/api/v1/statistics/dashboard`).
- **AI Chatbot:** Gemini 2.5 Flash blood donation Q&A (`/api/v1/chatbot/ask`) with medical disclaimers.
- **Contacts:** Persistent Contact Us form submissions (`/api/v1/contacts`).

## NPM Packages Used
- `express`, `cors`, `dotenv`, `mongodb`, `better-auth`, `@better-auth/mongo-adapter`, `zod`
- Dev: `typescript`, `tsx`, `@types/express`, `@types/cors`, `@types/node`

## Scripts
```bash
npm install
npm run dev       # Development server with watch
npm run typecheck # TypeScript type verification
npm run build     # Compile to dist/
npm start         # Run production server
```
