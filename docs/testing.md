# Testing Summary & Manual Checklist

## Automated Tests

### Backend (`server/`: `npm test`)
Executed via Jest + Supertest + `mongodb-memory-server` (external Nominatim/Overpass/OSRM calls mocked):
- **Suites:** `8 passed, 8 total`
- **Tests:** `26 passed, 26 total`
  - Unit: `geo.test.js`, `centerService.test.js`, `overpassService.test.js`, `scoringService.test.js`
  - Integration: `auth.test.js`, `friends.test.js`, `events.test.js`, `search.test.js`

### Frontend (`client/`: `npm test`, `npm run build`, `npm run lint`)
- **Vitest + React Testing Library:** `2 passed, 2 total`
  - `InterestPicker.test.jsx` (chip toggling & max-8 disable enforcement)
  - `useSearchAnimation.test.js` (reducer stage transitions through `done`)
- **Vite production build (`npm run build`):** Passed
- **Oxlint (`npm run lint`):** `0 errors` (`5` minor React Compiler/Fast-Refresh lint warnings)

---

## Manual End-to-End Checklist (Run with MongoDB Atlas configured)

Fill in **PASS / FAIL** and any bugs found when running the full app locally (`server` + `client`):

- [ ] Register two accounts (`Account A`, `Account B`) and verify `passwordHash` never appears in Network responses
- [ ] Set home address (via `AddressInput` autocomplete), interests, and budget on `Profile` for both accounts
- [ ] Add `Account B` as a friend from `Account A` -> confirm mutual friendship and verify `/api/friends` returns `addressText` only (no coordinates)
- [ ] Create an event as `Account A`, add `Account B` (friend) and 1 guest
- [ ] Verify while `Account B` is `invited`, their location is hidden on `Account A`'s event view
- [ ] Log in as `Account B`, confirm participation (with location override), and verify coordinates appear on the map
- [ ] Run **Find place to meet** with 2 and 4 participants -> watch the ~5.4s animated search and click **Skip** on a repeat run
- [ ] Cross-check the winning venue on OpenStreetMap (`Open in OpenStreetMap ↗`) to confirm it is genuinely central and matches group interests
- [ ] Verify too-spread-out group (`>60 km`) shows the `422` error banner cleanly
- [ ] Verify invalid/expired token redirects to `/login`
- [ ] Verify non-participant `Account C` receives `403` when accessing `Account A`'s event

## UI Redesign, Accessibility & Responsive Checklist (V2 Dark Mode)

- [ ] Text contrast >= 4.5:1 and interactive borders (`--border-input`) >= 3:1 on `--bg`, `--bg-raised`, and `--glass`
- [ ] Orange `--accent` used as text only for links on `--bg` / `--bg-raised` (not on `--surface-2` without checking contrast)
- [ ] Focus visible everywhere (`outline: var(--focus)` with `2px` offset), including over the dark Leaflet map
- [ ] Responsive check (no horizontal scroll, >= `44px` touch targets on mobile) at `360px`, `768px`, `1024px`, and `1440px`
- [ ] Keyboard-only tab navigation across Landing, Login, Dashboard, Friends, Profile, and EventPage (modals trap focus and restore on Escape)
- [ ] `prefers-reduced-motion` stops hero, search animation, shimmer, and pulsing dot immediately
- [ ] Map markers have accessible names and the participant list conveys equivalent information without relying on colour alone
- [ ] Lighthouse Accessibility >= 90 on Landing (`/`), Login (`/login`), Dashboard (`/app`), and EventPage (`/app/events/:id`):
  - Landing: `_pending_`
  - Login: `_pending_`
  - Dashboard: `_pending_`
  - EventPage: `_pending_`
