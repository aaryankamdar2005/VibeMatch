---
title: Vibe Match
emoji: 📍
colorFrom: gray
colorTo: red
sdk: docker
app_port: 7860
pinned: false
---

# Vibe Match (MERN)

**Vibe Match** is a full-stack meetup planning app built with the MERN stack. Create an event, invite friends or add guests without accounts, pick an activity, and click **Find a place** to discover real OpenStreetMap venues that are both **fairly close to everyone** (ranked using real OSRM driving times, not just straight-line distance) and **aligned with the group's interests or chosen activity**—complete with plain-English explanations and an animated Leaflet search visualization.

---

## 1. Features & Functionality

- **Authentication, Profiles & Avatars:** Register/login with JWT (`7`-day expiry, `HS256`-enforced verification) and `bcryptjs`, choose from **10 local Snapchat-style avatars** (powered by DiceBear `avataaars`, synced across events and map pins), set home neighborhood via debounced Nominatim autocomplete, pick up to 8 interests, and set preferred budget.
- **Mutual Friends & Privacy:** Add/remove friends by email (mutual updates on both accounts). Friends list exposes only `addressText`—exact coordinates stay hidden until a friend confirms participation on a shared event.
- **Event Management & Collaborative Planning:** Indexed **Events** dashboard with `All / Upcoming / Past` filtering, collapsible navigation and event sidebars, friend/guest management (up to 8 participants), a custom dark **Activity** dropdown (e.g. *Mystery rooms*, *Turf / cricket*, *Go-karting*, *Arcade & bowling*, *Coffee & board games*, or profile interests), and strict organizer-only controls for renaming/deleting events and removing others.
- **Travel-Time Aware Search Pipeline:** Computes the outlier-resistant geometric median (Weiszfeld's algorithm), enforces a `60 km` spread guard, queries OpenStreetMap venues via Overpass with adaptive radius expansion (plus bounded Nominatim fallback on Overpass errors), fetches real driving times via OSRM's `table` API (with a clearly flagged straight-line estimate fallback for failures or invalid/negative durations), and scores venues by interest coverage (`40%`), convenience (`30%`), and travel-time fairness (`30%`).
- **Animated Map Playback:** Plays back real results over ~5.4 seconds (dropping avatar markers, expanding search radius, sweeping dashed lines across candidates, dimming weaker options, and highlighting the winner) with a **Skip** button, `ResizeObserver` sidebar-resize handling, stale-result clearing on repeat searches, and `prefers-reduced-motion` support.

---

## 2. Technologies Used

- **Frontend:** React 19 (Vite), React Router, Leaflet + `react-leaflet`, DiceBear (`@dicebear/core`, `@dicebear/collection` `avataaars`), Lucide icons, Hanken Grotesk Variable (Fontsource), Vitest + React Testing Library
- **Backend:** Node.js, Express, Mongoose, Zod, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `morgan`
- **Database:** MongoDB Atlas (M0 free tier) / `mongodb-memory-server` for automated tests
- **External Free APIs:** OpenStreetMap Nominatim (geocoding & fallback POI search), Overpass API (venues), OSRM public table service (driving durations)
- **Testing:** Jest, Supertest, `mongodb-memory-server`, Vitest

---

## 3. Design

- **Concept (cinematic route map):** A dark canvas (`#0B0E13` background, `#10151D` raised surfaces, `#FF5A1F` accent) with rounded glassmorphic panels, distinct participant identity rings (`--p-1`..`--p-8`), and a single indexed **Events** container on the dashboard.
- **Landing Hero:** Balanced 2-column layout (value proposition + sample `Friday hangout` preview frame) layered over a live zoomed-in Mumbai OpenStreetMap backdrop with animated participant routes.
- **Design tokens & typography:** Centralized in `client/src/styles/tokens.css` with self-hosted **Hanken Grotesk Variable**, tabular numerals on scores/times, hairline borders, and custom dark dropdown/menu components (no native OS blue hover highlights).
- **Dark map technique:** OpenStreetMap tiles are darkened via CSS `.leaflet-tile-pane` filters while keeping Leaflet `divIcon` avatar markers, candidate dots, top-5 badges, and winner glow markers crisp and uninverted, with full OpenStreetMap attribution preserved.

---

## 4. Architecture

- **Single-container / decoupled MERN flow:** React + Vite client (`client/`) calls the Express REST API (`server/src/app.js`), which persists users, friendships, and events in **MongoDB Atlas** and proxies three free, key-free OpenStreetMap services (`geocodeService`, `overpassService`, `routingService`). In production Docker deployments (e.g., Hugging Face Spaces), Express serves the built `client/dist` bundle and `/api/*` from the same origin on port `7860`.

```mermaid
flowchart LR
  Client["React + Vite Client (Leaflet Map + DiceBear Avatars)"] -->|JSON + JWT| API["Express API (/api)"]
  API -->|Mongoose| DB[("MongoDB Atlas")]
  API -->|"GET /api/geocode (1 req/s queue + cache)"| Nominatim["Nominatim (OSM)"]
  API -->|"POST Overpass QL (10m cache)"| Overpass["Overpass API (OSM)"]
  API -->|"GET /table/v1/driving (10s timeout)"| OSRM["OSRM Public Server"]
```

### Search Pipeline (`POST /api/events/:id/search`)

```mermaid
flowchart TD
  A["Confirmed located participants (>= 2)"] --> B["Geometric Median (Weiszfeld, 20 iters)"]
  B --> C{"Spread <= 60 km?"}
  C -- No --> D["422: Group too spread out"]
  C -- Yes --> E["Adaptive radius: 1.5–5 km (15 km niche)"]
  E --> F["Overpass API venue query (Nominatim fallback on error)"]
  F --> G["Shortlist 25 closest venues"]
  G --> H["OSRM driving time matrix (estimated fallback if unavailable/negative)"]
  H --> I["Score: 40% interest · 30% convenience · 30% fairness"]
  I --> J["Save results & animate on Leaflet map"]
```

- **Security & privacy boundaries:**
  - `bcryptjs` password hashing + `7`-day JWT (`HS256`-enforced verification, `ObjectId` validation on `sub`, `select: false` and `toJSON` strip `passwordHash`).
  - Zod request validation on every route; event title/schedule/delete remain organizer-only while participants can update the activity plan or run searches.
  - Friend lists expose only `addressText` (never coordinates); invited participants' coordinates remain hidden until they confirm.
- See [docs/architecture.md](docs/architecture.md) for additional notes.

---

## 5. Setup & Installation

1. **Clone the repository**
   ```bash
   git clone <your-public-repo-url>
   cd vibe-match
   ```
2. **Install backend dependencies**
   ```bash
   cd server
   npm install
   ```
3. **Install frontend dependencies**
   ```bash
   cd ../client
   npm install
   ```
4. **Configure environment variables**
   - Copy `server/.env.example` to `server/.env` and fill in your `MONGO_URI` and `JWT_SECRET`:
     - `PORT` (`5000`)
     - `NODE_ENV` (`development`)
     - `MONGO_URI` (MongoDB Atlas connection string)
     - `JWT_SECRET` (random secret, 16+ characters)
     - `JWT_EXPIRES_IN` (`7d`)
     - `CLIENT_ORIGIN` (`http://localhost:5173`)
     - `NOMINATIM_USER_AGENT` (descriptive app identifier)
     - `OVERPASS_URL` (`https://overpass-api.de/api/interpreter`)
     - `OSRM_BASE_URL` (`https://router.project-osrm.org`)
     - `SEED_CITY` (`bengaluru`, `mumbai`, `delhi`, `hyderabad`, `pune`, `chennai`, `london`, `newyork`, `sanfrancisco`, or `tokyo`)
   - Copy `client/.env.example` to `client/.env`:
     - `VITE_API_BASE_URL=http://localhost:5000/api`

---

## 6. How to Run

### Start the backend API
```bash
cd server
npm run dev
```

### Start the frontend dev server
```bash
cd client
npm run dev
```

### Seed demo data (development only)
```bash
cd server
npm run seed
```
Creates demo users (`demo1@example.com` onward, password `DemoPass123!`) with random unique avatars and a sample event (`<City> Weekend Hangout`). Refuses to run when `NODE_ENV=production`.

### Deploy on Hugging Face Spaces (Docker)
This repository ships with a multi-stage [Dockerfile](Dockerfile) and [.dockerignore](.dockerignore) ready for a **Docker Space** on port `7860` (serving both `/api/*` and the built React client from one origin).

1. Create a new **Space** on Hugging Face and select **Docker** as the SDK.
2. Push this repository to the Space remote (or connect/mirror it).
3. In **Space Settings → Variables and secrets**, add:
   - **Secrets:**
     - `MONGO_URI` — your MongoDB Atlas connection string
     - `JWT_SECRET` — random secret (`16+` characters)
   - **Variables (optional overrides):**
     - `CLIENT_ORIGIN` — your Space URL (e.g. `https://<user>-<space>.hf.space`)
     - `NOMINATIM_USER_AGENT` — descriptive app identifier (e.g. `VibeMatchApp/1.0 (you@example.com)`)
     - `OVERPASS_URL` — defaults to `https://overpass-api.de/api/interpreter`
     - `OSRM_BASE_URL` — defaults to `https://router.project-osrm.org`
4. The Space builds `client/dist` with `VITE_API_BASE_URL=/api`, starts Express on `0.0.0.0:7860`, and exposes `/api/health` for health checks.

### Run automated tests
```bash
# Backend unit + integration tests (9 suites, 31 tests)
cd server
npm test

# Frontend unit tests (3 files, 4 tests), build, and lint
cd client
npm test
npm run build
npm run lint
```

---

## 7. Screenshots & Demo


![Landing page](docs/screenshots/landing-hero.jpg)

### Dashboard
![Dashboard events index](docs/screenshots/dashboard-events.jpg)

### Event Workspace (Avatars, Dark Activity Dropdown & Ranked Results)
![Event workspace with ranked results](docs/screenshots/event-workspace.jpg)

- **Short demo video link:** `<add URL if recorded>`

---

## 8. AI Development Experience (Code0)

I used the **Code0 VS Code Extension (`frigga.code0`)** across **4 real review, debugging, and audit tasks**, then independently verified findings, implemented concrete fixes, and re-ran automated tests (full notes & screenshots in [docs/code0-log.md](docs/code0-log.md)):

1. **Authentication & Security Review** (`authController.js`, `authRoutes.js`, `auth.js`, `User.js`)
   - *How it helped:* Confirmed `passwordHash` protections and flagged missing `HS256` algorithm enforcement, malformed `sub` `CastError` handling, missing login max password length, and possible missing-email timing difference.
   - *Verified & outcome:* Added `algorithms: ['HS256']` and `ObjectId.isValid()` check in `auth.js`, `.max(128)` on `loginSchema`, and dummy `bcrypt.compare()` on unknown emails; documented revocation/`localStorage`/72-byte trade-offs in `docs/known-limitations.md`.
   - *Evidence:* `docs/screenshots/code0/A-auth-security-review-1.png`, `A-auth-security-review-2.png`
2. **Venue Search Pipeline & Edge-Case Audit** (`searchService.js`, `centerService.js`, `overpassService.js`, `routingService.js`, `scoringService.js`)
   - *How it helped:* Traced the full Weiszfeld → Overpass/Nominatim → OSRM → weighted scoring pipeline and spotted that finite *negative* OSRM durations bypassed the `NaN` fallback, plus documented empty-Overpass and local-cosine approximation caveats.
   - *Verified & outcome:* Updated `routingService.js` to require `seconds >= 0` (falling back to estimates otherwise) and recorded remaining caveats in `docs/known-limitations.md`.
   - *Evidence:* `docs/screenshots/code0/B-search-pipeline-review-1.png`..`3.png`
3. **Frontend Map, Resize & Animation Review** (`EventPage.jsx`, `MapView.jsx`, `useSearchAnimation.js`)
   - *How it helped:* Caught stale results/routes remaining visible during repeat searches, an async unmount race where a pending search could call `play()` after unmount, needless `ResizeObserver` teardown (`[map, points.length]`), and unmemoized Leaflet icons.
   - *Verified & outcome:* Added `mountedRef` guard and hid stale results while searching in `EventPage.jsx`; narrowed the resize observer dependency to `[map]` and memoized participant/center icons in `MapView.jsx`.
   - *Evidence:* `docs/screenshots/code0/C-map-animation-review-1.png`, `C-map-animation-review-2.png`
4. **Authorization & Validation Audit** (`eventController.js`, `eventValidator.js`, `userController.js`)
   - *How it helped:* Verified no authorization bypass or Zod-validation gap existed after allowing any event participant to change the activity plan or trigger venue search and syncing avatars across events. Noted that `invited` members can search before confirming.
   - *Verified & outcome:* Re-ran Jest integration tests (`events.test.js`, `search.test.js`, `auth.test.js`, `friends.test.js`) confirming `403` enforcement for non-organizers on title/delete and non-participants on all event endpoints.
   - *Evidence:* `docs/screenshots/code0/D-authz-audit.png`

---

## 9. AI Tool Disclosure

- **Antigravity (AI coding assistant):** Used for phased project scaffolding, iterative UI/feature implementation, and test setup under step-by-step developer review.
- **Code0 VS Code Extension (`frigga.code0`):** Used for architecture tracing, security/authorization audits, React/Leaflet debugging reviews, and edge-case analysis (documented in [docs/code0-log.md](docs/code0-log.md)).

---

## 10. Known Limitations

See [docs/known-limitations.md](docs/known-limitations.md) for the full list of API, data-quality, security, and scope limitations.
