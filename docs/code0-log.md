# Code0 Usage Log

All entries below record real sessions using the **Code0 VS Code Extension (`frigga.code0`)** during development and review of Vibe Match.

---

### Activity 1: Authentication & Security Flow Review
- **Category:** Understanding / Security Review
- **Files reviewed:** `server/src/controllers/authController.js`, `server/src/routes/authRoutes.js`, `server/src/middleware/auth.js`, `server/src/models/User.js`
- **Prompt given to Code0:** Explain step by step how registration, login, bcrypt password hashing, and the `requireAuth` JWT middleware work across `authController.js`, `authRoutes.js`, `auth.js`, and `User.js`, and review them for security gaps (such as `passwordHash` exposure, brute-force protection, token handling, or input validation).
- **What Code0 found:**
  - Confirmed `passwordHash` is well protected (`select: false`, `sanitizeUser`, and `toJSON` transform).
  - Flagged missing `algorithms: ['HS256']` restriction in `jwt.verify()`.
  - Flagged that a malformed signed `sub` claim could trigger a Mongoose `CastError` (`400`) instead of `401`.
  - Flagged missing max length on login passwords (registration allowed `128` characters, login only required non-empty).
  - Flagged possible email-enumeration timing difference when login skips `bcrypt.compare` for missing accounts.
  - Noted broader trade-offs: IP-based in-memory rate limiting, bcrypt's 72-byte input ceiling, and lack of JWT revocation/refresh rotation.
- **What I verified & fixed:**
  - Restricted `jwt.verify()` to `{ algorithms: ['HS256'] }` and validated `payload.sub` with `mongoose.Types.ObjectId.isValid()` in `server/src/middleware/auth.js`.
  - Added `.max(128)` to `loginSchema.body.password` in `server/src/validators/authValidator.js`.
  - Added a precomputed dummy hash (`DUMMY_PASSWORD_HASH`) and `bcrypt.compare()` on missing-email logins in `server/src/controllers/authController.js`.
  - Documented the remaining architectural trade-offs (token revocation, `localStorage`, bcrypt 72-byte limit) honestly in `docs/known-limitations.md`.
- **Screenshots:**
  - `docs/screenshots/code0/A-auth-security-review-1.png`
  - `docs/screenshots/code0/A-auth-security-review-2.png`

---

### Activity 2: Venue Search Pipeline & Edge-Case Audit
- **Category:** Understanding / Debugging
- **Files reviewed:** `server/src/services/searchService.js`, `server/src/services/centerService.js`, `server/src/services/overpassService.js`, `server/src/services/routingService.js`, `server/src/services/scoringService.js`
- **Prompt given to Code0:** Trace the end-to-end venue search pipeline starting from `runEventSearch()` across all five services. Explain the geometric median, Overpass fallback, OSRM travel-time matrix, and weighted scoring (`40%` interest / `30%` convenience / `30%` fairness). Flag edge cases like empty Overpass results, `NaN` travel times, or spread-out groups.
- **What Code0 found:**
  - Mapped the full pipeline: participant filtering → Weiszfeld geometric median (20 iterations, cosine-scaled) → `60 km` spread guard → adaptive Overpass radius (`1.5×`, `2×`, capped at `5 km`; `15 km` niche pass) → Nominatim fallback on Overpass errors → `25`-venue shortlist → OSRM `table` matrix → weighted scoring + tie-breakers.
  - Confirmed non-finite (`NaN`) OSRM cells are replaced with estimates, **but finite negative durations** were accepted unchecked.
  - Noted that an empty *successful* Overpass response does not trigger the Nominatim fallback, and that the local cosine geometric-median approximation loses accuracy across large regions / polar coordinates.
  - Noted that coverage is counted per participant (matching one interest counts the same as matching several).
- **What I verified & fixed:**
  - Tightened the cell check in `server/src/services/routingService.js` to require `seconds >= 0` alongside `Number.isFinite(seconds)`, falling back to `estimatePairSeconds()` for any negative value.
  - Documented the empty-Overpass behavior and geometric-median approximation caveats in `docs/known-limitations.md`.
- **Screenshots:**
  - `docs/screenshots/code0/B-search-pipeline-review-1.png`
  - `docs/screenshots/code0/B-search-pipeline-review-2.png`
  - `docs/screenshots/code0/B-search-pipeline-review-3.png`

---

### Activity 3: Frontend Map, Resize & Search Animation Review
- **Category:** Debugging / Refactoring
- **Files reviewed:** `client/src/pages/EventPage.jsx`, `client/src/components/MapView.jsx`, `client/src/hooks/useSearchAnimation.js`
- **Prompt given to Code0:** Review `EventPage.jsx`, `MapView.jsx`, and `useSearchAnimation.js` for React/Leaflet issues: timer cleanup on unmount, stale markers or routes on a second search, `ResizeObserver` / `invalidateSize` behavior when collapsing either sidebar, and unnecessary re-renders.
- **What Code0 found:**
  - **Stale results during repeat search:** `handleFindPlace()` cleared `selectedVenueRef` and reset the animation, but kept old `event.results` and `showResults` visible while the new request ran (and if the repeat request failed).
  - **Async unmount race:** `useSearchAnimation` cleans up timers on unmount, but if `EventPage` unmounts while `searchEventVenues()` is still pending, the resolved callback could still call `play()` and schedule new timers.
  - **Needless `ResizeObserver` teardown:** `MapViewportController`'s resize effect depended on `[map, points.length]`, recreating the observer/timer whenever participant count changed.
  - **Avoidable icon recreation:** Participant and center Leaflet `divIcon` instances were recreated on every render.
- **What I verified & fixed:**
  - Added a `mountedRef` guard in `client/src/pages/EventPage.jsx` so pending `searchEventVenues()` responses exit cleanly if the component unmounted.
  - Hid stale results (`setShowResults(false)`, `!searching && ...`, and `results={searching ? null : event.results}`) while a repeat search is in flight.
  - Changed `MapViewportController`'s resize effect dependency to `[map]` only and memoized `centerIcon` and `participantIcons` with `useMemo` in `client/src/components/MapView.jsx`.
- **Screenshots:**
  - `docs/screenshots/code0/C-map-animation-review-1.png`
  - `docs/screenshots/code0/C-map-animation-review-2.png`

---

### Activity 4: Authorization & Validation Audit (Participant Permissions & Avatars)
- **Category:** Security / API Review
- **Files reviewed:** `server/src/controllers/eventController.js`, `server/src/validators/eventValidator.js`, `server/src/controllers/userController.js`
- **Prompt given to Code0:** Audit `updateEvent`, `searchEventVenues`, and `updateMe` after allowing any event participant to change the event `plan` or run venue search, and syncing `avatar` across events. Check for authorization bypasses and confirm Zod validation covers `avatar` and `plan`.
- **What Code0 found:**
  - Confirmed **no authorization bypass or Zod-validation gap** across these flows.
  - Verified title/schedule updates and event deletion remain organizer-only, while non-participants cannot trigger venue search or read/modify events.
  - Verified Zod strictly validates `plan` (mode, label length, interest enum, max size, non-empty custom plan) and `avatar` (allowed enum IDs or empty string).
  - Noted one deliberate product nuance: `invited` (not-yet-confirmed) participants currently count as members and can run a search before confirming.
- **What I verified:** Re-ran the Jest integration suite (`server/tests/integration/events.test.js`, `search.test.js`, `auth.test.js`, `friends.test.js`) confirming non-organizer title/delete attempts still return `403` and non-participant access returns `403`. Left invited-member search documented as an intentional collaborative convenience (since only confirmed participants with coordinates are included in the search geometry).
- **Screenshot:**
  - `docs/screenshots/code0/D-authz-audit.png`
