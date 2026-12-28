# Backend API Integration Roadmap

CareerConnect currently runs offline in the browser with modular service boundaries in `src/services/`. Replacing `mutateDatabase` / `ensureDatabase` with HTTP API calls leaves UI components largely unchanged.

## Suggested REST Endpoints

| Domain | Endpoints |
| :--- | :--- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/password` |
| Profile | `GET /api/me/profile`, `PUT /api/me/profile`, `POST /api/me/resume` |
| Jobs | `GET /api/jobs`, `GET /api/jobs/:id`, `POST /api/jobs`, `PUT /api/jobs/:id`, `POST /api/jobs/:id/clone`, `DELETE /api/jobs/:id` |
| Applications | `POST /api/applications`, `GET /api/applications`, `PATCH /api/applications/:id/status`, `POST /api/applications/:id/remarks`, `DELETE /api/applications/:id` |
| Interviews | `GET /api/interviews`, `POST /api/interviews`, `PATCH /api/interviews/:id` |
| Offers | `GET /api/offers`, `POST /api/offers`, `POST /api/offers/:id/send`, `POST /api/offers/:id/respond` |
| Messages | `GET /api/messages?with=:userId`, `POST /api/messages`, `POST /api/messages/read` |
| Notifications | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `POST /api/notifications/read-all`, `DELETE /api/notifications/:id` |
| Audit & Analytics | `GET /api/admin/audit-logs`, `GET /api/admin/analytics`, `GET /api/admin/exports/:entity.csv` |
