# Known Limitations

> Documented honestly as features were built, audited with Code0, and verified.

1. **Crowdsourced OpenStreetMap data:** Venues from Overpass may be closed, moved, or missing metadata. OSM has very sparse price tags, so budget matching is only a small documented tie-break heuristic (`+1` to `+2` points). Every result displays a `0–4` OSM metadata confidence score and an **Open in OpenStreetMap** link so users can verify details directly.
2. **OSRM public demo server:** The public OSRM instance supports driving profiles only and enforces shared rate/availability limits. When OSRM fails, times out, or returns a non-finite/negative duration cell, travel durations fall back to `haversine * 1.4 / 30 km/h` and are explicitly flagged in the UI as **Estimated times**.
3. **Public Nominatim & Overpass limits:** Nominatim enforces max 1 request/second and Overpass can return `502`/`504` under heavy load. Overpass uses retries and falls back to Nominatim bounded tag search when an Overpass request fails; however, a *valid empty* Overpass response does not trigger Nominatim fallback, so niche activities in sparse areas can legitimately finish with zero venues.
4. **Geometric median approximation & coverage model:** The Weiszfeld solver uses a local cosine-scaled lat/lng approximation (accurate for city-scale groups inside the `60 km` spread guard, not polar or cross-antimeridian spans). Interest coverage is counted per participant (matching one interest counts the same as matching several); travel time and fairness break ties.
5. **JWT storage in `localStorage`:** Auth tokens are stored in `localStorage` for simplicity across dev/hosted origins, which is exposed to XSS compared to `httpOnly; Secure; SameSite` cookies.
6. **No token revocation or refresh rotation:** JWTs expire after `7` days and remain valid until expiry if a user logs out or changes their password.
7. **Rate limiting scope:** Auth rate limiting (`20` requests per `15` minutes) is IP-based and in-memory per server process rather than account-locked or distributed across instances.
8. **Bcrypt 72-byte input ceiling:** Passwords up to `128` characters are accepted by validation, though `bcryptjs` effectively evaluates up to the first 72 UTF-8 bytes.
9. **Invited participants & venue search:** Any event member (including `invited` users who have not confirmed yet) can update the activity plan or trigger a venue search; only `confirmed` participants with coordinates are included in the search geometry.
10. **Instant mutual friends & static locations:** Adding a friend by exact email adds both sides immediately without a pending approval step. Participant locations are saved or explicitly overridden per event (no live GPS or WebSocket sync).
11. **Free-tier hosting cold starts:** If deployed on Render/Vercel free tiers, the first API request after inactivity may experience a cold-start delay.
12. **Client bundle size:** Bundling `@dicebear/collection` (`avataaars`) raises the single-chunk Vite production bundle past the `500 kB` advisory threshold; dynamic code-splitting or switching to the standalone style package would reduce bundle and `node_modules` size.
