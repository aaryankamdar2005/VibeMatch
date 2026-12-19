import { Fragment, useEffect, useMemo } from 'react';
import L from 'leaflet';
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import { getAvatarSvgString } from '../constants/avatars';
import { getRouteColor } from '../constants/interests';
import { getInitials } from './ui';

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createParticipantIcon(name, color, avatar = '') {
  const artwork = avatar ? getAvatarSvgString(avatar, 30) : null;
  const inner = artwork || escapeHtml(getInitials(name));
  const cls = artwork ? 'vm-map-participant has-artwork' : 'vm-map-participant';
  return L.divIcon({
    className: '',
    html: `<div class="${cls}" style="border-color:${color}" aria-label="${escapeHtml(name)}">${inner}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

function createCandidateIcon(rank, name, isWinner, isTopFive, isSelected, isDimmed) {
  if (isWinner) {
    return L.divIcon({
      className: '',
      html: `
        <div class="vm-map-winner-wrap" aria-label="Winner: ${escapeHtml(name)}">
          <span class="vm-map-winner-glow"></span>
          <span class="vm-map-winner-ring"></span>
          <span class="vm-map-winner-dot"></span>
          <span class="vm-map-winner-chip">${escapeHtml(name)}</span>
        </div>
      `,
      iconSize: [56, 56],
      iconAnchor: [28, 28],
    });
  }

  if (isTopFive && !isDimmed) {
    const cls = ['vm-map-rank-dot', isSelected ? 'is-selected' : ''].filter(Boolean).join(' ');
    return L.divIcon({
      className: '',
      html: `<div class="${cls}" aria-label="#${rank} ${escapeHtml(name)}">${rank}</div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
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
    html: `<div class="${cls}" aria-label="#${rank} ${escapeHtml(name)}"></div>`,
    iconSize: [8, 8],
    iconAnchor: [4, 4],
  });
}

function createCenterIcon() {
  return L.divIcon({
    className: '',
    html: '<div class="vm-map-center-ring" aria-hidden="true"></div>',
    iconSize: [10, 10],
    iconAnchor: [5, 5],
  });
}

function MapViewportController({ points, focusedVenue }) {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const timer = setTimeout(() => map.invalidateSize(), 150);

    let observer;
    if (typeof ResizeObserver !== 'undefined' && container) {
      observer = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      observer.observe(container);
    }

    return () => {
      clearTimeout(timer);
      if (observer) observer.disconnect();
    };
  }, [map]);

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
            avatar: p.avatar || '',
            addressText: p.addressText,
            lat,
            lng,
            color: getRouteColor(idx),
          };
        })
        .filter(Boolean),
    [participants]
  );

  const centerIcon = useMemo(() => createCenterIcon(), []);

  const participantIcons = useMemo(
    () =>
      locatedParticipants.reduce((acc, p) => {
        acc[p.id] = createParticipantIcon(p.name, p.color, p.avatar);
        return acc;
      }, {}),
    [locatedParticipants]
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
    : [19.0596, 72.8305];

  const showCenter = Boolean(
    results?.center && (!isAnimating || animationState.stage !== 'participants')
  );

  const activeRadius =
    isAnimating && animationState.stage === 'center'
      ? Math.round((results?.radiusMeters || 1500) * animationState.radiusProgress)
      : results?.radiusMeters || 0;

  const activeRouteTargetRef = selectedVenueRef || winnerRef;

  return (
    <div className="vm-map-host">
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
                color: 'var(--border-input)',
                fillColor: 'var(--text)',
                fillOpacity: 0.03,
                weight: 1,
              }}
            />
            <Marker
              position={[results.center.lat, results.center.lng]}
              icon={centerIcon}
              interactive={false}
            />
          </>
        )}

        {visibleParticipants.map((p) => (
          <Marker
            key={p.id}
            position={[p.lat, p.lng]}
            icon={participantIcons[p.id]}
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

            return targetList.map((venue) => {
              const isActiveLine = !isAnimating && venue.ref === activeRouteTargetRef;
              const lineColor = isActiveLine ? 'var(--accent)' : p.color;

              return (
                <Fragment key={`${p.id}-${venue.ref}`}>
                  <Polyline
                    positions={[
                      [p.lat, p.lng],
                      [venue.lat, venue.lng],
                    ]}
                    pathOptions={{
                      color: lineColor,
                      weight: 10,
                      lineCap: 'round',
                      opacity: isActiveLine ? 0.14 : 0.12,
                      interactive: false,
                    }}
                  />
                  <Polyline
                    positions={[
                      [p.lat, p.lng],
                      [venue.lat, venue.lng],
                    ]}
                    pathOptions={{
                      color: lineColor,
                      weight: isActiveLine ? 2.5 : 2,
                      lineCap: 'round',
                      opacity: isActiveLine ? 0.95 : 0.75,
                      className: isAnimating ? 'vm-sweep-line' : '',
                    }}
                  />
                </Fragment>
              );
            });
          })}

        {visibleCandidates.map((venue, idx) => {
          const isWinner = venue.ref === winnerRef;
          const isTopFive = idx < 5 && (!isAnimating || animationState.stage === 'done');
          const isSelected = venue.ref === selectedVenueRef;
          const isDimmed =
            isAnimating && animationState.dimmedRefs?.includes(venue.ref);

          return (
            <Marker
              key={venue.ref}
              position={[venue.lat, venue.lng]}
              icon={createCandidateIcon(idx + 1, venue.name, isWinner, isTopFive, isSelected, isDimmed)}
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
      <div className="vm-map-vignette" aria-hidden="true" />
    </div>
  );
}
