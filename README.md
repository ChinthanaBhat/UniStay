# UniStay backend — Phase 1

Auth (student + host), property CRUD with image upload, and geospatial "nearby campus" search.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and fill in:
   - `MONGODB_URI` — from your MongoDB Atlas free cluster
   - `JWT_SECRET` — any long random string
   - `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` — from your Cloudinary dashboard
   - `ALLOWED_STUDENT_EMAIL_DOMAINS` — your institution's email domain(s), comma-separated
3. `npm run dev` (or `npm start` for production mode)
4. Visit `http://localhost:5000/api/health` — should return `{ success: true, status: "ok" }`

## What's implemented

- **Auth**: register (student auto-verified by email domain, host starts unverified), login, logout, get current user. JWT stored in an httpOnly cookie, never localStorage.
- **Security**: Helmet headers, CORS locked to `CLIENT_ORIGIN`, rate limiting (tighter on auth routes), NoSQL injection sanitization, Joi validation on every input, centralized error handling that never leaks stack traces in production.
- **Listings**: host-only creation with image upload (Cloudinary, 5MB/file limit, JPEG/PNG/WEBP only), geospatial "nearby" search using a MongoDB `2dsphere` index, with haversine distance attached for display.
- **Data model**: `User`, `HostProfile` (verification status, ID document reference — never the ID number itself), `Property` (geo-indexed).

## What's intentionally not here yet (later phases)

- Roommate matching, reviews, admin moderation endpoints, recommendation/trust scoring services — these are Phase 2/3 per the project timeline.
- Frontend — this is the API only.

## Verifying it works

```bash
npm audit --production   # should report 0 vulnerabilities
npm run dev               # then in another terminal:
curl http://localhost:5000/api/health
```

To test registration and login once your `.env` is filled in:

```bash
curl -c cookies.txt -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Student","email":"test@bit.edu.in","password":"testpass123","role":"student"}'

curl -b cookies.txt http://localhost:5000/api/auth/me
```
