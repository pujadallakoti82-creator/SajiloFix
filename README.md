# SajiloFix — Community Problem Reporting and Management System

SajiloFix is a full-stack community problem reporting and management platform built for neighborhoods, wards, colleges, hostels, and local civic organizations.

## Implemented Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Chart.js (analytics), Leaflet + OpenStreetMap (interactive location mapping), Lucide Icons, English/Nepali language switcher
- **Backend:** Express.js (`server.ts`), Zod server-side validation, scrypt password hashing, SHA-256 hashed sessions, strict RBAC middleware, safe image upload validation (magic-byte check + path confinement)
- **Database:** SQLite via Node.js built-in `node:sqlite` (`./data/sajilofix.db`) with foreign keys, WAL mode, indexes, and relational tables

## Features

- **Public Pages:** Homepage with live database statistics, Public Issues directory (search, category/status/location filters, pagination), How It Works, About Us, Contact Us (persisted to database), Login, Registration.
- **Bilingual UI (EN | नेपाली):** Toggle between English and Nepali across navigation, public pages, forms, and dashboards.
- **Role-Based Dashboards:**
  - **Citizen Dashboard:** Report new problems (with optional Leaflet map pin and validated JPG/PNG/WEBP upload up to 4 MB), track personal complaint timelines, manage profile/password, receive notifications.
  - **Maintenance Staff Dashboard:** View only assigned complaints, update progress (`Assigned`, `In Progress`, `Resolved`), add completion remarks, upload resolution photographs.
  - **Administrator Dashboard (`/admin`):** Live KPI overview, Chart.js monthly & category-wise analytics, staff performance table, complaint review/assignment/rejection workflow, CSV export (with formula-injection protection), user/staff management (create staff, activate/deactivate accounts), contact inquiry management.
- **Internal Notifications:** Database-stored notifications for submission, review, assignment, progress updates, resolution, and rejection.

## Security & Secrets Configuration

Private credentials and environment files are excluded from Git via `.gitignore` (`.env*`, `data/`, `uploads/`, `*.db*`).

Before deploying or sharing, set private passwords using environment variables (in `.env` locally or **Settings -> Secrets** in hosting):

- `DEMO_ADMIN_PASSWORD` — Sets/rotates the `admin` account password automatically on server startup
- `DEMO_STAFF_PASSWORD` — Initial password for seeded maintenance staff accounts
- `DEMO_CITIZEN_PASSWORD` — Initial password for seeded citizen demo accounts

Never commit `.env`, `data/`, or `uploads/` to version control.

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
