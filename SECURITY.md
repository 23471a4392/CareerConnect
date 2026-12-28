# Security Policy

## Scope & Architecture Notice
CareerConnect is currently a **local-first browser application** storing data in LocalStorage and IndexedDB:
- Passwords are stored strictly as multi-round salted SHA-256 hashes (never plain text).
- Public Admin registration is disabled; the initial Admin account is provisioned via local seed config.
- Role guards protect `/admin/*` and `/seeker/*` routes and every service mutation verifies the actor's role.
- Candidate notifications, applications, and direct messages are scoped strictly by user ID.
- Uploaded PDF resumes and images enforce MIME type and file size limits (`2 MB` PDF / `1.5 MB` image).
- Poster QR codes reject loopback (`localhost`, `127.0.0.1`) and placeholder (`.example`) URLs.

## Production Hardening Requirements
Before deploying CareerConnect with real user data:
1. Move authentication to a server-side API using Argon2id/bcrypt and HTTP-only `Secure` session cookies.
2. Enforce RBAC and row-level ownership checks on the backend database.
3. Add server-side rate limiting, CSRF protection, and malware scanning on PDF uploads.
4. Configure HTTPS everywhere and restrict CORS origins.

## Reporting Issues
Please open a private security advisory on GitHub or contact the repository owner directly rather than filing public issues with exploit details.
