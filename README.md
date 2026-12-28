# SajiloFix — Community Problem Reporting and Management System

SajiloFix is a full-stack community problem reporting and management platform built for neighborhoods, wards, colleges, hostels, and local civic organizations.

## Implemented Stack

Note: Because this workspace runs on Node.js/TypeScript on port 3000, SajiloFix is implemented as a complete, real-world full-stack web application using:

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Chart.js (analytics), Leaflet + OpenStreetMap (interactive location mapping), Lucide Icons
- **Backend:** Express.js (`server.ts`), Zod server-side validation, scrypt password hashing, SHA-256 hashed sessions, strict RBAC middleware, safe image upload validation (magic-byte check + path confinement)
- **Database:** SQLite via Node.js built-in `node:sqlite` (`./data/sajilofix.db`) with foreign keys, WAL mode, indexes, and relational tables

## Features

- **Public Pages:** Homepage with live database statistics, Public Issues directory (search, category/status/location filters, pagination), How It Works, About Us, Contact Us (persisted to database), Login, Registration.
- **Role-Based Dashboards:**
  - **Citizen Dashboard:** Report new problems (with optional Leaflet map pin and validated JPG/PNG/WEBP upload up to 4 MB), track personal complaint timelines, manage profile/password, receive notifications.
  - **Maintenance Staff Dashboard:** View only assigned complaints, update progress (`Assigned`, `In Progress`, `Resolved`), add completion remarks, upload resolution photographs.
  - **Administrator Dashboard:** Live KPI overview, Chart.js monthly & category-wise analytics, staff performance table, complaint review/assignment/rejection workflow, CSV export (with formula-injection protection), user/staff management (create staff, activate/deactivate accounts), contact inquiry management.
- **Internal Notifications:** Database-stored notifications for submission, review, assignment, progress updates, resolution, and rejection.

## Demo Environment Accounts

Realistic sample records are automatically seeded on an empty database:

| Role | Username | Password |
| --- | --- | --- |
| Citizen | `puja` | `Citizen@1234` |
| Maintenance Staff | `bikash_staff` | `Staff@1234` |
| Administrator | `admin` | `Admin@1234` |

*(You can override the seeded admin password with the `DEMO_ADMIN_PASSWORD` environment variable before starting with a fresh database.)*

## Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run start
```
