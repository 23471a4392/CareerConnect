# CareerConnect — Smart Job Portal & Recruitment Management System

CareerConnect is a local-first, full-featured job portal and recruitment management system built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **React Router**, **Lucide Icons**, **Recharts**, and **HTML5 Canvas + QRCode**. It runs completely locally without any paid API keys or hosted databases.

---

## Features Implemented

### 1. Public Landing Page & Catalog
- Editorial navigation bar (`Home`, `About Us`, `Features`, `How It Works`, `Explore Jobs`, `Contact`, `Sign In`, `Sign Up`)
- Hero section with custom SVG career-pipeline & auto-poster illustration
- Dynamic portal statistics (`Total Jobs`, `Registered Job Seekers`, `Total Applications`, `Successful Placements`) derived from live application data
- About CareerConnect, 8 platform features, 3-step How It Works, all 11 Job Categories with live counts linking into pre-filtered Explore Jobs, and Featured Open Roles
- Working Contact Inquiry form (persisted locally & dispatched to Admin Notifications), About page, Privacy Policy, and Terms & Conditions
- Light / Dark theme toggle persisted across reloads

### 2. Authentication & Role-Based Access Control
- Job Seeker registration with all fields (`Full Name`, `Email`, `Phone`, `Password`, `Confirm Password`, `Qualification`, `Skills`, `Preferred Category`, `Experience Level`, `Location`)
- **Public Admin registration is intentionally disabled**; an initial admin account is provisioned via development seed configuration
- Salted, multi-round SHA-256 password hashing (plain-text passwords are never stored in LocalStorage)
- Role-protected routes (`/admin/*` strictly for admins, `/seeker/*` strictly for job seekers) with explicit Access Denied protection for mismatched roles
- Deactivated accounts are blocked from signing in

### 3. Admin Dashboard (Dark Charcoal Executive Console)
- **Dashboard Overview**: 8 dynamic KPI cards + 4 Recharts visualizations (`Applications by Job Category`, `Monthly Applications`, `Application Status Distribution`, `Most Popular Jobs`) + Recent Applications table
- **Post / Edit a Job**: All 16 fields including optional Company Logo upload/URL and external Application URL. Publishing generates a unique `CC-JOB-YYYY-XXXX` ID, auto-generates a job poster, and notifies matching job seekers. Editing automatically refreshes the linked poster and updates application snapshots.
- **Automatic Job Poster Generator (HTML5 Canvas + QR Code)**:
  - Generates unique promotional PNG posters per job with **real scannable QR codes** (`qrcode` package, 100% local)
  - 3 themes (`Emerald Executive`, `Charcoal Editorial`, `Warm Terracotta`) & 4 formats (`Portrait 4:5`, `Square 1:1`, `Story 9:16`, `Landscape 1.9:1`)
  - Includes logo/monogram, title, company, category, job type, salary, location, work mode, skills chips, qualification, deadline, Apply Now CTA, link, Job ID, and CareerConnect branding
  - Live preview, **Download PNG**, **Share** (Web Share API with caption clipboard fallback), **Regenerate**, and Copy Link/Caption
- **Manage Jobs**: Table & Card views, search, category/type/status filters, view details, edit, delete (with confirm modal), activate/deactivate/close, view applicants, view/download poster
- **All Applications**: Full candidate table, search/job/category/status filters, Candidate Profile review modal, inline **PDF Resume Preview & Download**, status updates (`Pending`, `Under Review`, `Shortlisted`, `Accepted`, `Rejected`), persisted **Admin Remarks**, Quick Accept / Quick Reject, and automatic candidate notifications
- **Job Seekers Management**: Search, filter by qualification/skills/status, inspect full profile + application history + resume, activate/deactivate accounts
- **Notifications Center**: Unread count in sidebar & topbar bell, alerts for registrations, applications, profile updates, and contact inquiries, Mark Read / Mark All Read / Delete / navigate
- **Analytics & Reports**: Date range & category filters, 6 charts covering all 8 required metrics/trends, **Export Filtered CSV**
- **Settings**: Admin profile, poster defaults, auto-expire toggle, reminder window, password change, JSON backup export/import, and reset demo data

### 4. Job Seeker Dashboard (Clean Light Career Workspace)
- **Dashboard Overview**: Calculated Profile Completion % bar + missing checklist, 6 KPI cards, Recommended Jobs, Recent Application Updates, Latest Notifications, Recently Posted Jobs
- **My Profile**: Full editable profile, Photo upload, PDF Resume upload (max 2 MB, persisted in IndexedDB), inline preview/download, LinkedIn/GitHub/Portfolio URLs, multi-select preferred categories; saving notifies Admin
- **Browse Jobs & Job Details**: Multi-facet search/filter/sort (keyword, category, type, work mode, location, salary, experience, latest/deadline/salary/title), clear distinction between **Internal CareerConnect Application** and **External Application URL**, duplicate/deadline/closed-job guards
- **Recommended Jobs**: Deterministic scoring by preferred categories, skill overlap, experience fit, and location/remote mode
- **My Applications**: Full timeline (`Applied → Under Review → Shortlisted → Accepted / Rejected`), activity log, and Admin Remarks
- **Notifications**: Strictly user-specific (one candidate cannot see another's private notifications), including deduplicated **Application Deadline Reminders**
- **Saved Jobs**: Bookmark/unbookmark jobs persisted per user
- **Settings**: Alert preferences, Light/Dark mode, change password

---

## Local Demo Seed Accounts

> These accounts are seeded locally for development & college demonstration only. Passwords are stored strictly as salted SHA-256 hashes.

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@careerconnect.local` | `Admin@2026` |
| **Job Seeker** (Ananya Sharma) | `ananya.sharma@careerconnect.local` | `Seeker@2026` |
| **Job Seeker** (Rohan Verma) | `rohan.verma@careerconnect.local` | `Seeker@2026` |
| **Job Seeker** (Meera Nair) | `meera.nair@careerconnect.local` | `Seeker@2026` |
| **Job Seeker** (Karthik Reddy) | `karthik.reddy@careerconnect.local` | `Seeker@2026` |

---

## Quick Start (Windows)

### Option A: One-Click Launcher
Double-click `START_WEBSITE.bat`. It checks Node.js/npm, installs packages if needed, launches Vite, and opens the active localhost URL in your browser.
Use `STOP_WEBSITE.bat` to stop the server safely.

### Option B: Command Line
```powershell
npm install
npm run dev
```
Open the URL displayed by Vite (default `http://localhost:5173`).

### Scripts
- `npm run dev` — Start development server
- `npm run typecheck` — TypeScript strict type checking (`tsc -b --noEmit`)
- `npm test` — Run automated Vitest end-to-end workflow test suite
- `npm run build` — Production build to `dist/`
- `npm run preview` — Serve the production build locally

---

## Project Structure

```
src/
  types/        Entity definitions & filter/analytics contracts
  constants/    Categories (11), types, modes, statuses, poster specs
  utils/        Salted SHA-256 crypto, ID generators, formatters, validation, PDF builder, matching
  data/         LocalStorage + IndexedDB blob store + cross-tab sync + realistic seed dataset
  services/     Modular auth, job, application, notification, profile, poster, analytics, settings services
  context/      Reactive AppContext with live cross-tab `storage` synchronization
  components/   Reusable UI primitives, layouts (Public/Admin/Seeker), shared modals & Poster Canvas
  pages/        public/, admin/, seeker/
  tests/        End-to-end workflow & security tests
```

---

## Known Limitations (Local-First Scope)

- **Browser-scoped persistence**: Data lives in LocalStorage & IndexedDB on the current browser origin; clearing site data resets it (use Settings → Export JSON Backup to archive snapshots).
- **Simulated real-time & communications**: Notifications synchronize immediately in-app and across open browser tabs via the `storage` event, but no external emails, SMS, or push notifications are dispatched.
- **Client-side auth hashing**: Salted SHA-256 prevents plain-text password storage in the browser, but production deployments must move authentication to a backend server using Argon2id/bcrypt and HTTP-only cookies.
- **Sample candidate resumes**: Seeded demo candidates serve valid dynamically constructed PDF resumes containing their profile fields; user-uploaded PDFs are persisted natively in IndexedDB.
- **External company logo CORS**: Uploaded logos render onto exported PNG posters reliably; remote logo URLs without CORS headers gracefully fall back to the styled company monogram badge so PNG export always succeeds.

---

## Troubleshooting

- **Port 5173 already in use**: Vite automatically picks the next free port (e.g., `5174`) and prints it in the terminal.
- **Need a clean slate**: Sign in as Admin → **Settings** → **Reset Demo Data**.
- **QR code destination on localhost**: Posters link to `http://localhost:<port>/jobs/<jobId>` unless the job specifies an external Application URL; for mobile scanning from another device, enter a reachable LAN/HTTPS URL in the job's Application URL field.
