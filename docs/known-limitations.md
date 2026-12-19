# Known Limitations

> Documented honestly as features were built and verified.

1. **Crowdsourced OpenStreetMap data:** Venues from Overpass may be closed, moved, or missing metadata. OSM has very sparse price tags, so budget matching is only a small documented tie-break heuristic (`+1` to `+2` points). Every result displays a `0–4` OSM metadata confidence score and an **Open in OpenStreetMap** link so users can verify details directly.
2. **OSRM public demo server:** The public OSRM instance supports driving profiles only and enforces shared rate/availability limits. When OSRM fails or times out, travel durations fall back to `haversine * 1.4 / 30 km/h` and are explicitly flagged in the UI as **Estimated travel times**.
3. **Public Nominatim & Overpass limits:** Nominatim enforces max 1 request/second and Overpass can return `502`/`504` under heavy load. Overpass uses a `12`s timeout and falls back to Nominatim bounded tag search (`[key=value]`, up to `5` tags, throttled at 1 req/sec) when Overpass is down; if both fail, search returns `502`.
4. **JWT storage in `localStorage`:** Auth tokens are stored in `localStorage` for simplicity across dev/hosted origins, which is exposed to XSS compared to `httpOnly; Secure; SameSite` cookies.
5. **No token revocation or refresh rotation:** JWTs expire after `7` days and remain valid until expiry if a user logs out or changes their password.
6. **Bcrypt 72-byte input ceiling:** Passwords up to `128` characters are accepted by validation, though `bcryptjs` effectively evaluates up to the first 72 UTF-8 bytes.
7. **Instant mutual friends:** Adding a friend by exact email adds both sides immediately without a pending friend-request/approval workflow.
8. **Static locations & manual refresh:** Participant locations are saved or explicitly overridden per event (no live GPS tracking), and changes made by other participants appear on page reload rather than over WebSockets/SSE.
9. **Free-tier hosting cold starts:** If deployed on Render/Vercel free tiers, the first API request after inactivity may experience a cold-start delay.
10. **Live Atlas E2E UI pass pending MongoDB URI:** Automated Jest (`26` tests) and Vitest (`2` tests) suites pass against `mongodb-memory-server` and mocked external APIs; the manual browser checklist in `docs/testing.md` should be executed once `MONGO_URI` is configured in `server/.env`.
