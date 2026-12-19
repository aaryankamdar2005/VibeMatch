import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import { PARTICIPANT_COLORS } from '../constants/interests';

function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || '?'
  );
}

function createParticipantIcon(name, color) {
  return L.divIcon({
    className: '',
    html: `<div class="participant-marker-badge" style="background:${color}">${getInitials(name)}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function createVenueIcon(rank, isWinner, isDimmed) {
  const cls = ['venue-pin', isWinner ? 'winner' : '', isDimmed ? 'dimmed' : '']
    .filter(Boolean)
    .join(' ');
  return L.divIcon({
    className: '',
    html: `<div class="${cls}">${isWinner ? '★' : rank}</div>`,
    iconSize: isWinner ? [32, 32] : [24, 24],
    iconAnchor: isWinner ? [16, 16] : [12, 12],
  });
}

function MapViewportController({ points, focusedVenue }) {
  const map = useMap();

  useEffect(() => {
    if (focusedVenue) {
      map.flyTo([focusedVenue.lat, focusedVenue.lng], 15, { duration: 0.6 });
      return;
    }

    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 13);
    } else if (points.length >= 2) {
      const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    }
  }, [map, points, focusedVenue]);

  return null;
}

export default function MapView({
  participants = [],
  results = null,
  selectedVenueRef = null,
  onSelectVenue = null,
  animationState = null,
}) {
  const locatedParticipants = useMemo(
    () =>
      participants
        .map((p, idx) => {
          if (p.status !== 'confirmed' || !p.location?.coordinates?.length) return null;
          const [lng, lat] = p.location.coordinates;
          return {
            id: p._id,
            name: p.name,
            addressText: p.addressText,
            lat,
            lng,
            color: PARTICIPANT_COLORS[idx % PARTICIPANT_COLORS.length],
          };
        })
        .filter(Boolean),
    [participants]
  );

  const candidates = useMemo(() => results?.candidates || [], [results]);
  const winnerRef = results?.winnerRef;

  const isAnimating = Boolean(animationState && animationState.stage !== 'idle' && animationState.stage !== 'done');
  const visibleParticipants = isAnimating
    ? locatedParticipants.slice(0, animationState.visibleParticipants)
    : locatedParticipants;

  const visibleCandidates = useMemo(() => {
    if (!results) return [];
    if (!isAnimating) return candidates;
    if (animationState.stage === 'participants' || animationState.stage === 'center') return [];
    return candidates;
  }, [results, isAnimating, animationState, candidates]);

  const focusedVenue = useMemo(
    () => candidates.find((c) => c.ref === selectedVenueRef) || null,
    [candidates, selectedVenueRef]
  );

  const fitPoints = useMemo(() => {
    const pts = locatedParticipants.map((p) => ({ lat: p.lat, lng: p.lng }));
    if (results?.candidates?.length && (!isAnimating || animationState?.stage === 'done')) {
      results.candidates.slice(0, 5).forEach((c) => pts.push({ lat: c.lat, lng: c.lng }));
    }
    return pts;
  }, [locatedParticipants, results, isAnimating, animationState]);

  // Default fallback view (Bengaluru) when no participant has coordinates yet
  const defaultCenter = locatedParticipants[0]
    ? [locatedParticipants[0].lat, locatedParticipants[0].lng]
    : [12.9716, 77.5946];

  const showRadiusCircle =
    results?.center &&
    (!isAnimating || animationState.stage !== 'participants');

  const activeRadius = isAnimating && animationState.stage === 'center'
    ? Math.round((results?.radiusMeters || 1500) * animationState.radiusProgress)
    : results?.radiusMeters || 0;

  return (
    <MapContainer
      center={defaultCenter}
      zoom={12}
      style={{ width: '100%', height: '100%', minHeight: 460 }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <MapViewportController points={fitPoints} focusedVenue={focusedVenue} />

      {showRadiusCircle && activeRadius > 0 && (
        <Circle
          center={[results.center.lat, results.center.lng]}
          radius={activeRadius}
          pathOptions={{ color: '#4f46e5', fillColor: '#4f46e5', fillOpacity: 0.08, weight: 1.5 }}
        />
      )}

      {visibleParticipants.map((p) => (
        <Marker
          key={p.id}
          position={[p.lat, p.lng]}
          icon={createParticipantIcon(p.name, p.color)}
        >
          <Popup>
            <strong>{p.name}</strong>
            <div>{p.addressText}</div>
          </Popup>
        </Marker>
      ))}

      {/* Sweeping lines during animation or final lines to the winning venue */}
      {results &&
        (!isAnimating || animationState.stage === 'sweep' || animationState.stage === 'done') &&
        locatedParticipants.map((p) => {
          const targetList =
            isAnimating && animationState.stage === 'sweep'
              ? candidates.slice(0, animationState.sweepCount)
              : candidates.filter((c) => c.ref === winnerRef);

          return targetList.map((venue) => (
            <Polyline
              key={`${p.id}-${venue.ref}`}
              positions={[
                [p.lat, p.lng],
                [venue.lat, venue.lng],
              ]}
              pathOptions={{
                color: p.color,
                weight: venue.ref === winnerRef ? 3 : 1.5,
                opacity: venue.ref === winnerRef ? 0.85 : 0.45,
                className: isAnimating ? 'animated-sweep-line' : '',
              }}
            />
          ));
        })}

      {visibleCandidates.map((venue, idx) => {
        const isWinner = venue.ref === winnerRef;
        const isDimmed =
          isAnimating && animationState.dimmedRefs?.includes(venue.ref);

        return (
          <Marker
            key={venue.ref}
            position={[venue.lat, venue.lng]}
            icon={createVenueIcon(idx + 1, isWinner, isDimmed)}
            eventHandlers={
              onSelectVenue
                ? {
                    click: () => onSelectVenue(venue.ref),
                  }
                : undefined
            }
          >
            <Popup>
              <strong>{venue.name}</strong>
              <div>Score: {venue.score}/100</div>
              <div>
                <a href={venue.osmUrl} target="_blank" rel="noreferrer">
                  Open in OpenStreetMap
                </a>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
