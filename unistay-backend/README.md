# UniStay Backend

Express + MongoDB Atlas REST API for UniStay (student housing marketplace).

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and fill in:
   - `MONGODB_URI` (MongoDB Atlas connection string)
   - `JWT_SECRET` (long random string)
   - `CLIENT_ORIGIN` (frontend URL, e.g. `http://localhost:5173` or comma-separated production + local URLs)
   - `ALLOWED_STUDENT_EMAIL_DOMAINS` (comma-separated college domains)
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `GEMINI_API_KEY` (Google AI Studio key for `/api/assistant`)
   - `GEOCODER_CONTACT` (contact email sent in OpenStreetMap Nominatim/Overpass `User-Agent`)
3. `npm run dev` (or `npm start` in production)
4. Visit `http://localhost:5000/api/health` -> `{ "success": true, "status": "ok" }`

## Mounted Routes

- `/api/auth` — Register, login, logout, current user (`/me`)
- `/api/listings` — Browse, nearby geospatial search (`2dsphere`), host CRUD + Cloudinary upload, verified student reviews
- `/api/host` — Host profile & ID document image upload
- `/api/admin` — Analytics counts, listing moderation, host verification, user management
- `/api/wishlist` — Save/remove/list student wishlist properties
- `/api/inquiries` — Student booking inquiries & host inbox replies
- `/api/roommates` — Roommate posts & connect requests
- `/api/assistant` — Gemini housing search & Q&A with saved chat history
- `/api/campuses` & `/api/places` — Campus directory, India-wide Nominatim search, Overpass nearby places

## Tests

```bash
npm test
```
