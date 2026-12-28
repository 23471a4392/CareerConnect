# CareerConnect — Smart Job Portal & Recruitment Management System

CareerConnect is a local-first, full-featured job portal and recruitment management system built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **React Router**, **Lucide Icons**, **Recharts**, and **HTML5 Canvas + QRCode**. It runs completely locally without any paid API keys or hosted databases.

---

## Features Implemented

### 1. Public Landing Page, Company Directory & Job Catalog
- Editorial navigation bar (`Home`, `About Us`, `Features`, `How It Works`, `Explore Jobs`, `Companies`, `Contact`, `Sign In`, `Sign Up`)
- Hero section with custom SVG career-pipeline & auto-poster illustration
- Dynamic portal statistics (`Total Jobs`, `Registered Job Seekers`, `Total Applications`, `Successful Placements`) derived from live application data
- About CareerConnect, 8 platform features, 3-step How It Works, all 11 Job Categories with live counts linking into pre-filtered Explore Jobs, and Featured Open Roles
- **Company Directory** (`/companies`) aggregating active roles, open positions, categories, work-mode/active-only filters, and sorting (Most Active, Openings, Top Salary, A–Z)
- **Explore Jobs** with multi-facet search, removable active filter chips, recent search history chips, popular keyword chips, and pagination (6 roles/page)
- Working Contact Inquiry form (persisted locally & dispatched to Admin Notifications), About page, Privacy Policy, and Terms & Conditions
- Light / Dark theme toggle persisted across reloads and global `Ctrl+K` / `Cmd+K` **Command Palette** (accessible via keyboard or header Search button, with live job ID/title search)

### 2. Authentication, Security & Role-Based Access Control
- Job Seeker registration with all fields (`Full Name`, `Email`, `Phone`, `Password`, `Confirm Password`, `Qualification`, `Skills`, `Preferred Category`, `Experience Level`, `Location`)
- **Public Admin registration is intentionally disabled**; an initial admin account is provisioned via development seed configuration
- Salted, multi-round SHA-256 password hashing (plain-text passwords are never stored in LocalStorage)
- Client-side sign-in rate limiting (5 failed attempts trigger a 60-second lockout) and 12-hour session TTL expiry
- Role-protected routes (`/admin/*` strictly for admins, `/seeker/*` strictly for job seekers) with explicit Access Denied protection for mismatched roles
- Deactivated accounts are blocked from signing in

### 3. Admin Dashboard (Dark Charcoal Executive Console)
- **Dashboard Overview**: 8 dynamic KPI cards + live **Needs Attention** action queue (Pending Approval drafts, Pending Applications, Closing Within 5 Days, Scheduled Interviews, Sent Offers) + 4 Recharts visualizations (`Applications by Job Category`, `Monthly Applications`, `Application Status Distribution`, `Most Popular Jobs`) + Recent Applications table
- **Post / Edit a Job**: All 16 fields including optional Company Logo upload/URL and external Application URL. Publishing generates a unique `CC-JOB-YYYY-XXXX` ID, auto-generates a job poster, and notifies matching job seekers. Editing automatically refreshes the linked poster and updates application snapshots.
- **Automatic Job Poster Generator (HTML5 Canvas + Scannable QR Guard)**:
  - Generates unique promotional PNG posters per job with **local `qrcode` rendering**
  - Encodes a QR code **only** for real, openable URLs (automatically hides QR codes for `localhost`, `127.0.0.1`, `0.0.0.0`, `::1`, `.example`, `example.com/org/net`, or malformed/empty links, and provides an inline Apply Link editor in Poster Studio)
  - 3 themes (`Emerald Executive`, `Charcoal Editorial`, `Warm Terracotta`) & 4 formats (`Portrait 4:5`, `Square 1:1`, `Story 9:16`, `Landscape 1.9:1`)
  - Live preview, **Download PNG**, **Share** (Web Share API with caption clipboard fallback), **Regenerate**, and Copy Link/Caption
- **Manage Jobs**: Paginated Table & Card views (8/page), search/filters, **Clone as Draft**, **Bulk Actions** (Activate / Deactivate / Close / Delete), **Job Approval Workflow** (`Pending Review`, `Approved`, `Changes Requested` with audit logging), **Bulk CSV Job Importer** (RFC-4180 quoted CSV parser, row validation preview, downloadable sample template, imported as `Inactive` drafts), and **Export CSV**
- **All Applications**: Paginated table (8/page), search/job/category/status filters, **Bulk Status Review** (`Under Review`, `Shortlisted`, `Rejected`), **Export CSV**, Candidate Profile review modal, inline **PDF Resume Preview & Download**, persisted **Admin Remarks**, Quick Accept / Quick Reject, and automatic candidate notifications
- **Interviews & Offers Pipeline** (`/admin/pipeline`): Search, status filters, CSV exports, schedule interviews, capture mode/links/round/interviewer, mark Completed/Cancelled with ratings & feedback, and create/update job offers (`Draft`, `Sent`, `Accepted`, `Declined`)
- **In-App Messaging** (`/admin/messages`): Direct threaded communication between admins and candidates with `?userId=` deep-linking
- **Job Seekers Management**: Paginated directory (8/page), search, filter by qualification/skills/status, inspect full profile + application history + resume, **Verified Profile** badge toggle (with audit log & notification), **Message Candidate** button, activate/deactivate accounts, **Export CSV**
- **Categories & Skills Insights** (`/admin/taxonomy`): Demand vs. talent supply breakdown across job categories and required skills, **Shortages only** filter, and Categories/Skills CSV exports
- **Activity Audit Logs** (`/admin/audit-logs`): Paginated (10/page), filterable chronological record of job, application, and account actions with clickable target deep-links and **Export CSV**
- **Notifications Center**: Unread count in sidebar & topbar bell, search & type filters (`Applications & Status`, `Jobs & Alerts`, `Deadline Reminders`, `Accounts & Inquiries`), alerts for registrations, applications, withdrawals, profile updates, and contact inquiries
- **Analytics & Reports**: Quick date range presets (`Last 7/30/90 days`, `YTD`, `All time`), date range & category filters, **6-stage Recruitment Funnel** (`Applied → Reviewed → Shortlisted → Interviewed → Offered → Accepted`), 6 charts, **Print Report** (`@media print` styling), and **Export Filtered CSV**
- **Settings**: Admin profile, poster defaults, auto-expire toggle, reminder window, **Workflow Automation** (configurable auto-shortlist match threshold & custom acknowledgement message), **Local Storage Health & Diagnostics** meter, password change, JSON backup export/import, and reset demo data

### 4. Job Seeker Dashboard (Clean Light Career Workspace)
- **Dashboard Overview**: Calculated Profile Completion % bar + missing checklist, 6 KPI cards, live **Upcoming Interviews & Pending Job Offers** summary, Recommended Jobs, Recent Application Updates, Latest Notifications, Recently Posted Jobs
- **My Profile**: Full editable profile, Photo upload, PDF Resume upload (max 2 MB, persisted in IndexedDB), inline preview/download, LinkedIn/GitHub/Portfolio URLs, multi-select preferred categories, and deterministic **Auto-Suggest Skills from Bio** chips; saving notifies Admin
- **Browse Jobs & Job Details**: Multi-facet search/filter/sort, **Print Job Sheet**, **Copy Share Summary** (omits dead localhost/placeholder URLs), clear distinction between **Internal CareerConnect Application** and **External Application URL**, duplicate/deadline/closed-job guards
- **Recommended Jobs & Saved Alerts**: Deterministic scoring by preferred categories, skill overlap, experience fit, and location/remote mode, plus custom **Saved Job Alerts** with live match counts and deduplicated alert notifications
- **My Applications**: Full timeline (`Applied → Under Review → Shortlisted → Accepted / Rejected`), activity log, Admin Remarks, **Export CSV**, and **Application Withdrawal** for `Pending`/`Under Review` applications with confirmation dialog & admin alert
- **Interviews & Offers** (`/seeker/interviews`, with **Add to Calendar `.ics`** invite downloads) and **Messages** (`/seeker/messages`)
- **Notifications**: Strictly user-specific (one candidate cannot see another's private notifications), including deduplicated **Application Deadline Reminders**
- **Saved Jobs & Collections**: Bookmark jobs, organize into custom collections, filter active-only, sort (`Closing Soonest`, `Highest Salary`, `Latest`, `Title`), and **Export CSV**
- **Settings**: Alert preferences, Light/Dark mode, **Download My Data (JSON)** portability export, and change password

---

## Engineering Quality & Deployment Files
- **Resilience & Performance**: Global `ErrorBoundary`, route-level code splitting (`React.lazy` + `Suspense`), and Vite `manualChunks` splitting (`react-vendor`, `charts`, `icons`, `qrcode`)
- **Accessibility & Print**: Keyboard skip links (`#main-content`), `Ctrl+K` / `Cmd+K` Command Palette, focus-visible outlines, and `@media print` stylesheets
- **Deployment Configs**: Multi-stage `Dockerfile` + `nginx.conf` (`/healthz` endpoint & SPA fallback), `.dockerignore`, `vercel.json`, `netlify.toml`, and `.env.example`
- **Contributor Docs**: `CONTRIBUTING.md`, `SECURITY.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `docs/DEVELOPER_ONBOARDING.md`, and `docs/BACKEND_API_ROADMAP.md`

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
- `npm run lint` — Run ESLint v9 checks
- `npm run typecheck` — TypeScript strict type checking (`tsc -b --noEmit`)
- `npm test` — Run Vitest suite (`22` test files, `60` tests)
- `npm run build` — Production build to `dist/`
- `npm run preview` — Serve the production build locally

---

## Project Structure

```
src/
  types/        Entity definitions & filter/analytics contracts
  constants/    Categories (11), types, modes, statuses, poster specs
  utils/        Salted SHA-256 crypto, ID generators, formatters, validation, PDF builder, matching, skill extractor, CSV importer, search history, rate limiter
  data/         LocalStorage + IndexedDB blob store + cross-tab sync + realistic seed dataset
  services/     Modular auth, job, jobAlert, application, notification, profile, poster, analytics, audit, interview, offer, message, settings services
  context/      Reactive AppContext with live cross-tab `storage` synchronization
  components/   Reusable UI primitives, ErrorBoundary, CommandPalette, Pagination, layouts (Public/Admin/Seeker), shared modals & Poster Canvas
  pages/        public/, admin/, seeker/
  tests/        22 automated Vitest unit & end-to-end workflow test suites (60 tests)
docs/
  DEVELOPER_ONBOARDING.md
  BACKEND_API_ROADMAP.md
```

---

## Known Limitations (Local-First Scope)

- **Browser-scoped persistence**: Data lives in LocalStorage & IndexedDB on the current browser origin; clearing site data resets it (use Settings → Export JSON Backup to archive snapshots).
- **Simulated real-time & communications**: Notifications and direct messages synchronize immediately in-app and across open browser tabs via the `storage` event, but no external emails, SMS, or push notifications are dispatched.
- **Client-side auth & rate limiting**: Salted SHA-256 hashing, session TTL, and sign-in lockout are local guards for demo hygiene; production deployments must move authentication and persistence to a backend server using Argon2id/bcrypt and HTTP-only cookies.
- **Sample candidate resumes**: Seeded demo candidates serve valid dynamically constructed PDF resumes containing their profile fields; user-uploaded PDFs are persisted natively in IndexedDB.
- **External company logo CORS**: Uploaded logos render onto exported PNG posters reliably; remote logo URLs without CORS headers gracefully fall back to the styled company monogram badge so PNG export always succeeds.
- **GitHub Actions CI file**: Automated CI workflow push requires the GitHub `workflow` OAuth scope (`gh auth refresh -s workflow`); see `CONTRIBUTING.md` for details.

---

## Troubleshooting

- **Port 5173 already in use**: Vite automatically picks the next free port (e.g., `5174`) and prints it in the terminal.
- **Need a clean slate**: Sign in as Admin → **Settings** → **Reset Demo Data**.
- **QR code hidden on a poster**: Posters only render a QR code when the job's Application URL is a real, openable URL (not `localhost`, `127.0.0.1`, or placeholder domains like `.example`). Enter a live `https://` link (or reachable Wi-Fi LAN URL) in the job form or directly inside Poster Studio's Apply Link editor.
