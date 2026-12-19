# Testing Summary & Manual Checklist

## Automated Tests

### Backend (`server/`: `npm test`)
Executed via Jest + Supertest + `mongodb-memory-server` (external Nominatim/Overpass/OSRM calls mocked):
- **Suites:** `9 passed, 9 total`
- **Tests:** `31 passed, 31 total`
  - Unit: `geo.test.js`, `centerService.test.js`, `overpassService.test.js`, `scoringService.test.js`, `planAssistantService.test.js`
  - Integration: `auth.test.js`, `friends.test.js`, `events.test.js`, `search.test.js`

### Frontend (`client/`: `npm test`, `npm run build`, `npm run lint`)
- **Vitest + React Testing Library:** `3 passed, 3 total` (`4 passed, 4 total` tests)
  - `InterestPicker.test.jsx` (chip toggling & max-8 disable enforcement)
  - `useSearchAnimation.test.js` (reducer stage transitions through `done`)
  - `UiComponents.test.jsx` (shared UI component behavior including `ErrorState` retry)
- **Vite production build (`npm run build`):** Passed (`2722` modules transformed; emits Vite's informational `> 500 kB` chunk warning due to `@dicebear/collection`)
- **Oxlint (`npm run lint`):** `0 errors` (`10` minor React Compiler / Fast-Refresh lint warnings across `54` files)

---

## Code0 Audit Fixes Re-Verified
- `requireAuth` restricts `jwt.verify()` to `HS256` and checks `mongoose.Types.ObjectId.isValid(payload.sub)` before querying MongoDB (`401` on malformed `sub`).
- `login` runs `bcrypt.compare` against a dummy hash when an email isn't found and enforces a `128`-character max length in `authValidator.js`.
- `routingService.js` replaces negative finite OSRM duration cells (not just `NaN`/`Infinity`) with straight-line estimates.
- `EventPage.jsx` guards async search continuation with `mountedRef` and hides stale results while a repeat search is in flight.
- `MapView.jsx` keeps `ResizeObserver` tied solely to `[map]` and memoizes participant/center `divIcon` instances.

---

## Manual End-to-End Checklist (Run with MongoDB Atlas configured)

- [ ] Register two accounts (`Account A`, `Account B`), pick avatars, and verify `passwordHash` never appears in Network responses
- [ ] Set home address (via `AddressInput` autocomplete), interests, and budget on `Profile` for both accounts
- [ ] Add `Account B` as a friend from `Account A` -> confirm mutual friendship and verify `/api/friends` returns `addressText` only (no coordinates)
- [ ] Create an event as `Account A`, add `Account B` (friend) and 1 guest
- [ ] Verify while `Account B` is `invited`, their location is hidden on `Account A`'s event view
- [ ] Log in as `Account B`, confirm participation (with location override), and verify coordinates and avatars appear on the map
- [ ] Switch activity via the custom dark dropdown and run **Find a place** -> watch the animated search and click **Skip** on a repeat run
- [ ] Collapse/expand both the navigation sidebar and event workspace panel and confirm Leaflet resizes cleanly
- [ ] Cross-check the winning venue on OpenStreetMap (`Open in OSM`) to confirm it is central and matches the selected activity/interests
- [ ] Verify too-spread-out group (`>60 km`) shows the `422` error banner cleanly
- [ ] Verify non-participant `Account C` receives `403` when accessing `Account A`'s event

## UI, Accessibility & Responsive Checklist

- [ ] Responsive check (no horizontal scroll, >= `44px` touch targets on mobile) at `360px`, `768px`, `1024px`, and `1440px`
- [ ] Keyboard-only tab navigation across Landing, Login, Dashboard, Friends, Profile, and EventPage (modals trap focus and restore on Escape)
- [ ] `prefers-reduced-motion` stops hero, search animation, shimmer, and pulsing dot immediately
- [ ] Lighthouse Accessibility >= 90 on Landing (`/`), Login (`/login`), Dashboard (`/app`), and EventPage (`/app/events/:id`):
  - Landing: `_pending_`
  - Login: `_pending_`
  - Dashboard: `_pending_`
  - EventPage: `_pending_`
