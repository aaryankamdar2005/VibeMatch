import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import { getRouteColor } from '../constants/interests';
import { getInitials } from './ui';

function createParticipantIcon(name, color) {
  const initials = getInitials(name);
  return L.divIcon({
    className: '',
    html: `<div class="vm-map-participant" style="background:${color}" aria-label="${name}">${initials}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

function createCandidateIcon(rank, name, isWinner, isSelected, isDimmed) {
  if (isWinner) {
    return L.divIcon({
      className: '',
      html: `<div class="vm-map-winner" aria-label="Winner: ${name}">★</div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    });
  }

  const cls = [
    'vm-map-candidate',
    isSelected ? 'is-selected' : '',
    isDimmed ? 'is-dimmed' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return L.divIcon({
    className: '',
    html: `<div class="${cls}" aria-label="#${rank} ${name}"></div>`,
    iconSize: isSelected ? [16, 16] : [10, 10],
    iconAnchor: isSelected ? [8, 8] : [5, 5],
  });
}

function createCenterIcon() {
  return L.divIcon({
    className: '',
    html: '<div class="vm-map-center-ring" aria-hidden="true"></div>',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

function MapViewportController({ points, focusedVenue }) {
  const map = useMap();

  useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 150);
    return () => clearTimeout(timer);
  }, [map, points.length]);

  useEffect(() => {
    if (focusedVenue) {
      map.flyTo([focusedVenue.lat, focusedVenue.lng], 15, { duration: 0.6 });
      return;
    }

    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 13);
    } else if (points.length >= 2) {
      const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
      map.fitBounds(bounds, { padding: [56, 56], maxZoom: 14 });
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
            color: getRouteColor(idx),
          };
        })
        .filter(Boolean),
    [participants]
  );

  const candidates = useMemo(() => results?.candidates || [], [results]);
  const winnerRef = results?.winnerRef;

  const isAnimating = Boolean(
    animationState && animationState.stage !== 'idle' && animationState.stage !== 'done'
  );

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

  const defaultCenter = locatedParticipants[0]
    ? [locatedParticipants[0].lat, locatedParticipants[0].lng]
    : [12.9716, 77.5946];

  const showCenter = Boolean(
    results?.center && (!isAnimating || animationState.stage !== 'participants')
  );

  const activeRadius =
    isAnimating && animationState.stage === 'center'
      ? Math.round((results?.radiusMeters || 1500) * animationState.radiusProgress)
      : results?.radiusMeters || 0;

  const activeRouteTargetRef = selectedVenueRef || winnerRef;

  return (
    <MapContainer
      center={defaultCenter}
      zoom={12}
      style={{ width: '100%', height: '100%', minHeight: '100%' }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <MapViewportController points={fitPoints} focusedVenue={focusedVenue} />

      {showCenter && activeRadius > 0 && (
        <>
          <Circle
            center={[results.center.lat, results.center.lng]}
            radius={activeRadius}
            pathOptions={{
              color: '#0B7A7C',
              fillColor: '#0B7A7C',
              fillOpacity: 0.06,
              weight: 1.5,
            }}
          />
          <Marker
            position={[results.center.lat, results.center.lng]}
            icon={createCenterIcon()}
            interactive={false}
          />
        </>
      )}

      {visibleParticipants.map((p) => (
        <Marker
          key={p.id}
          position={[p.lat, p.lng]}
          icon={createParticipantIcon(p.name, p.color)}
          title={p.name}
          alt={p.name}
        >
          <Popup>
            <strong>{p.name}</strong>
            <div>{p.addressText}</div>
          </Popup>
        </Marker>
      ))}

      {results &&
        (!isAnimating || animationState.stage === 'sweep' || animationState.stage === 'done') &&
        locatedParticipants.map((p) => {
          const targetList =
            isAnimating && animationState.stage === 'sweep'
              ? candidates.slice(0, animationState.sweepCount)
              : candidates.filter((c) => c.ref === activeRouteTargetRef);

          return targetList.map((venue) => (
            <Polyline
              key={`${p.id}-${venue.ref}`}
              positions={[
                [p.lat, p.lng],
                [venue.lat, venue.lng],
              ]}
              pathOptions={{
                color: p.color,
                weight: venue.ref === activeRouteTargetRef ? 3 : 2,
                lineCap: 'round',
                opacity: venue.ref === activeRouteTargetRef ? 0.88 : 0.42,
                className: isAnimating ? 'vm-sweep-line' : '',
              }}
            />
          ));
        })}

      {visibleCandidates.map((venue, idx) => {
        const isWinner = venue.ref === winnerRef;
        const isSelected = venue.ref === selectedVenueRef;
        const isDimmed =
          isAnimating && animationState.dimmedRefs?.includes(venue.ref);

        return (
          <Marker
            key={venue.ref}
            position={[venue.lat, venue.lng]}
            icon={createCandidateIcon(idx + 1, venue.name, isWinner, isSelected, isDimmed)}
            title={venue.name}
            alt={venue.name}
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
              {venue.reasons?.[0] && <div>{venue.reasons[0]}</div>}
              {venue.osmUrl && (
                <div>
                  <a href={venue.osmUrl} target="_blank" rel="noreferrer">
                    Open in OpenStreetMap
                  </a>
                </div>
              )}
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
