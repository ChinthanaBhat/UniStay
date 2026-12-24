# UniStay

Verified student housing marketplace built with the MERN stack for college students 
## Implemented Features

- **Role-based authentication (`student`, `host`, `admin`):** JWT stored in an `httpOnly` cookie, domain-verified student registration (`ALLOWED_STUDENT_EMAIL_DOMAINS`), manual host verification, plus an `/account` page (`PATCH /api/auth/preferences` & `PATCH /api/auth/password`) for student housing preferences and password changes.
- **Host property management:** Create, edit, and delete PG/hostel/flat listings with up to 8 Cloudinary images, room type, occupancy, gender preference, mess availability, standardized amenity chips, semester availability, and geospatial `[longitude, latitude]` coordinates. Hosts can preview pending/rejected listings and upload an ID image for manual admin review without storing ID numbers. Listings can only be approved for hosts with `verified` status.
- **Student browse, filters, scoring & maps:** City -> Area -> College selector + India-wide OpenStreetMap fallback backed by a MongoDB TTL `GeoCache` (plus in-memory fallback), interactive Leaflet map with straight-line radius control, text search (`q`) and sorting (`nearest`, `rent_asc`, `rent_desc`, `newest`), rule-based **Trust Score** (`/100`) and personalized **Match Score** (`%`), on-demand **OSRM** road distance & travel time estimate on listing detail pages, and **Other places nearby (OpenStreetMap)**.
- **Wishlist, inquiries & reporting:** Save/unsave listings, send inquiries to hosts with expected move-in date, track replies in **My inquiries** and **Host inbox** (with 15-second auto-refresh polling), and report misleading/unsafe listings (`POST /api/listings/:propertyId/report`).
- **Verified student reviews:** Verified students can post one rating and comment per active listing on the detail page.
- **Roommate Finder:** Verified students can post roommate requests (location, college, budget, gender preference, mess, sleep/study habits), filter posts, and send/accept/decline connect requests (with 15-second polling on the Requests tab).
- **AI Housing Assistant (`/assistant`):** Floating robot launcher leading to a full-page Gemini-powered assistant (`POST /api/assistant/query`) with MongoDB-persisted chat history, natural-language filter extraction, India-wide place lookup, and general student housing Q&A.
- **Admin dashboard (`/admin`):** Analytics summary cards, listing moderation (enforcing verified-host check and owner/admin preview), host verification table, user account activation/deactivation, and a **Reports** moderation tab.

## Architecture & Technical Notes

- **Backend (`unistay-backend`):** Node.js, Express 4, MongoDB Atlas + Mongoose (MVC), Joi validation, Helmet, CORS, rate limiting, `express-mongo-sanitize`, Multer + Cloudinary.
- **Frontend (`unistay-frontend`):** Vite, React 19, Tailwind CSS, React Router, Axios, Leaflet + `react-leaflet` 5, `lucide-react`.
- **External services:** Uses the free-tier Gemini API (key kept server-side only) instead of OpenAI GPT-3.5, and Leaflet + OpenStreetMap / Overpass instead of Mapbox.

## Local Setup

1. **Backend:**
   ```bash
   cd unistay-backend
   npm install
   cp .env.example .env
   # Fill in MongoDB Atlas URI, JWT_SECRET, Cloudinary, and GEMINI_API_KEY
   npm run seed:campuses   # Optional: seed initial campuses if needed
   npm run dev
   ```
2. **Frontend:**
   ```bash
   cd unistay-frontend
   npm install
   cp .env.example .env
   npm run dev
   ```
3. **Automated checks:**
   - Backend tests: `cd unistay-backend && npm test`
   - Frontend build: `cd unistay-frontend && npm run build`

