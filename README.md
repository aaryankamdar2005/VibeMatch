# Vibe Match v2 (MERN)

**Vibe Match** is a full-stack meetup planning dashboard built with the MERN stack. Create an event, invite friends or add guests without accounts, and click **Find place to meet** to discover real OpenStreetMap venues that are both **close to everyone** (ranked using real OSRM driving times, not just straight-line distance) and **aligned with the entire group's interests**—complete with plain-English explanations and an animated Leaflet search visualization.

---

## 1. Features & Functionality

- **Authentication & Profiles:** Register/login with JWT (`7`-day expiry) and `bcryptjs`, set home neighborhood via debounced Nominatim autocomplete (`AddressInput`), pick up to 8 interests (`InterestPicker`), and set preferred budget.
- **Mutual Friends & Privacy:** Add/remove friends by email (mutual updates on both accounts). Friends list exposes only `addressText`—coordinates stay hidden until a friend confirms participation on a shared event.
- **Event & Participant Management:** Create events, invite friends, add guests (name + address + interests, no account required), override your own starting location/interests per event, and enforce a 8-participant cap and strict organizer/participant authorization.
- **Travel-Time Aware Search Pipeline:** Computes the outlier-resistant geometric median (Weiszfeld's algorithm), queries OpenStreetMap venues via Overpass with adaptive radius expansion, fetches real driving times via OSRM's `table` API (with a clearly flagged straight-line fallback), and scores venues by interest coverage (`40%`), convenience (`30%`), and travel-time fairness (`30%`).
- **Animated Map Playback:** Plays back real results over ~5.4 seconds (dropping participant markers, expanding search radius, sweeping dashed lines across candidates, dimming weaker options, and highlighting the winner) with a **Skip** button and `prefers-reduced-motion` support.

---

## 2. Technologies Used

- **Frontend:** React 19 (Vite), React Router, Leaflet + `react-leaflet`, plain CSS, Vitest + React Testing Library
- **Backend:** Node.js, Express, Mongoose, Zod, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `morgan`
- **Database:** MongoDB Atlas (M0 free tier) / `mongodb-memory-server` for automated tests
- **External Free APIs:** OpenStreetMap Nominatim (geocoding), Overpass API (venues), OSRM public table service (driving durations)
- **Testing:** Jest, Supertest, `mongodb-memory-server`, Vitest

---

## 3. Design

- **Concept (cinematic route map):** A night-first dark canvas (`#0B0E13` background, `#10151D` raised surfaces, `#FF5A1F` signal-orange accent) where routes from up to 8 participants (`--p-1`..`--p-8`) converge onto a glowing meeting point.
- **Design tokens & typography:** Centralized in `client/src/styles/tokens.css` with self-hosted **Hanken Grotesk Variable** (`@fontsource-variable/hanken-grotesk`), tabular numerals on scores and travel minutes, `6px`/`8px`/`10px`/`999px` radii, hairline borders, and `--glass` / `--shadow-float` reserved for floating layers (landing results card, modals, dropdowns, workspace results drawer).
- **Dark map technique & markers:** OpenStreetMap tiles are darkened via a non-intrusive CSS `.leaflet-tile-pane` filter (`invert(100%) hue-rotate(180deg) brightness(0.62) contrast(1.15) saturate(0.35)`) while keeping Leaflet `divIcon` participant rings, candidate dots, top-5 badges, winner glow markers, and `.vm-map-vignette` crisp and uninverted, with full OpenStreetMap attribution preserved in the Leaflet attribution control.
- **Accessibility & responsiveness:** Dark-mode contrast >= 4.5:1 for text and >= 3:1 (`--border-input`) for interactive borders, visible `--focus` ring with 2px offset, accessible `aria-label` names on map markers paired with the participant list, `prefers-reduced-motion` support across hero/search/shimmer animations, and responsive layouts down to `360px` with a bottom mobile tab bar and event results sheet.

---

## 4. Architecture

- **Flow:** React client (`client/`) → Express REST API (`server/src/app.js`) → MongoDB Atlas + external OSM/OSRM proxies (`geocodeService`, `overpassService`, `routingService`).
- See [docs/architecture.md](docs/architecture.md) for the full Mermaid diagram and 9-step search pipeline breakdown.

---

## 4. Setup & Installation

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

## 5. How to Run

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
Creates 4 mutually connected demo users (`demo1@example.com` through `demo4@example.com`, password `DemoPass123!`) and one sample event (`Weekend Coffee & Catchup`). Refuses to run when `NODE_ENV=production`.

### Run automated tests
```bash
# Backend unit + integration tests (8 suites, 26 tests)
cd server
npm test

# Frontend unit tests (2 files, 2 tests)
cd client
npm test
```

---

## 7. Screenshots & Demo

> **[PLACEHOLDER — ADD LIVE APP SCREENSHOTS & DEMO VIDEO LINK AFTER RUNNING LOCALLY]**
> - Landing page (desktop + mobile)
> - Dashboard (with events and empty state)
> - Event page with search animation mid-run
> - Event page with ranked results
> - Short demo video link: `<URL>`

---

## 7. AI Development Experience (Code0)

> **[PLACEHOLDER — TO BE FILLED IN BY THE DEVELOPER ONLY]**
> Summarise 3–5 real Code0 activities from [docs/code0-log.md](docs/code0-log.md), describing the task, how Code0 helped, what you verified independently, and the final outcome.

---

## 8. AI Tool Disclosure

- **Antigravity (AI coding assistant):** Used for phased project scaffolding, boilerplate generation, and test suite setup under strict phase-by-phase checkpoints.
- **Code0 VS Code Extension (`frigga.code0`):** Used at developer checkpoints for code understanding, security/authorization review, refactoring, and test review (documented in [docs/code0-log.md](docs/code0-log.md)).

---

## 9. Known Limitations

See [docs/known-limitations.md](docs/known-limitations.md) for the full list of API, data-quality, security, and scope limitations.
