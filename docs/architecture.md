# Vibe Match Architecture

## System Overview

```mermaid
flowchart LR
  Client["React + Vite Client (Leaflet Map)"] -->|JSON + JWT| API["Express API (/api)"]
  API -->|Mongoose| DB[("MongoDB Atlas")]
  API -->|"/api/geocode (1 req/s queue + cache)"| Nominatim["Nominatim (OSM)"]
  API -->|"POST Overpass QL (10m cache)"| Overpass["Overpass API (OSM)"]
  API -->|"GET /table/v1/driving (10s timeout)"| OSRM["OSRM Public Server"]
```

## Search Pipeline (`POST /api/events/:id/search`)

1. **Collect located confirmed participants:** Filter `event.participants` to `status === 'confirmed'` with valid `[lng, lat]` coordinates. Require at least `2` participants (`422` otherwise) and at least `1` combined interest (`422` otherwise).
2. **Geometric median (`centerService.js`):** Compute the group's center using Weiszfeld's algorithm (`20` iterations starting from the arithmetic centroid), which resists being pulled off-center by a single far-away outlier.
3. **Spread guard:** Reject with `422` if any participant is farther than `MAX_SPREAD_KM` (`60` km) from the center.
4. **Adaptive radius:** Start at `clamp(0.35 * maxDistanceFromCenter, 1500, 5000)` meters.
5. **Venue search (`overpassService.js`):** Query Overpass for the union of all participants' interest tags (`nwr["tag"]["name"](around:radius,lat,lng)`). Deduplicate by `${type}/${id}` and expand radius (`1.5x`, `2x` up to `5000` m) if fewer than `8` venues are found. Results are cached for `10` minutes.
6. **Shortlist:** Keep the `25` venues with the smallest total straight-line distance to all participants.
7. **Travel times (`routingService.js`):** Query OSRM's driving `table` API (`lng,lat` order). If OSRM fails or times out (`10`s), fall back to `haversine * 1.4 / 30 km/h` and mark `routingSource: 'estimated'`.
8. **Scoring (`scoringService.js`):**
   - `coverage` (`0.40`): fraction of participants with at least one matched interest (venues with `coverage === 0` are excluded).
   - `convenience` (`0.30`): `1 - clamp(maxTravelSeconds / 3600, 0, 1)`.
   - `fairness` (`0.30`): `1 - (maxTravel - minTravel) / maxTravel` (`1` when `maxTravel === 0`).
   - Deterministic tie-breakers (`coverage`, `maxTravel`, `confidence`, `ref`) plus plain-English `reasons[]` and OpenStreetMap metadata `confidence` (`0–4`).
9. **Persist & animate:** Save all ranked candidates and `winnerRef` in `event.results`, then play back the 5-stage animated map sequence on the frontend (`useSearchAnimation.js`).

## Security & Privacy Boundaries

- **Authentication:** `bcryptjs` password hashing + `7`-day JWT (`select: false` and `toJSON` strip `passwordHash`).
- **Authorization:** Every `/api/events/:id*` route enforces organizer or participant membership; mutations (`PATCH`, `DELETE`, adding participants, running `/search`) are restricted to the organizer.
- **Privacy:** Friend lists only expose `addressText` (never coordinates). Invited participants' saved home coordinates remain hidden in event payloads until they confirm participation.
