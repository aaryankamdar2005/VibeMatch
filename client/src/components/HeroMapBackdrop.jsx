import { Fragment, useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { Circle, MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';

const HERO_USERS = [
  { id: 'asha', name: 'Asha', initials: 'AS', pos: [19.0655, 72.8380], color: 'var(--p-1)' },
  { id: 'ravi', name: 'Ravi', initials: 'RV', pos: [19.0715, 72.8780], color: 'var(--p-2)' },
  { id: 'meera', name: 'Meera', initials: 'MR', pos: [19.0355, 72.8520], color: 'var(--p-3)' },
  { id: 'kabir', name: 'Kabir', initials: 'KB', pos: [19.0435, 72.8365], color: 'var(--p-4)' },
  { id: 'neha', name: 'Neha', initials: 'NH', pos: [19.0805, 72.8485], color: 'var(--p-5)' },
];

const HERO_CANDIDATES = [
  {
    id: 'west',
    name: 'Checking Bandra Cafe…',
    pos: [19.0595, 72.8365],
    radius: 1050,
    isWinner: false,
    caption: 'Checking travel fairness…',
  },
  {
    id: 'east',
    name: 'Checking BKC Square…',
    pos: [19.0655, 72.8665],
    radius: 1200,
    isWinner: false,
    caption: 'Balancing driving times…',
  },
  {
    id: 'south',
    name: 'Checking Dadar Club…',
    pos: [19.0445, 72.8475],
    radius: 1100,
    isWinner: false,
    caption: 'Scoring group interests…',
  },
  {
    id: 'winner',
    name: 'Brew & Board',
    pos: [19.0575, 72.8535],
    radius: 950,
    isWinner: true,
    caption: 'Best match found · Brew & Board · 18 min avg',
  },
];

function createHeroUserIcon(user) {
  return L.divIcon({
    className: '',
    html: `
      <div class="vm-hero-user-pin" style="--pin-color:${user.color}">
        <span class="vm-hero-user-pulse"></span>
        <span class="vm-hero-user-avatar">${user.initials}</span>
        <span class="vm-hero-user-name">${user.name}</span>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

function createHeroTargetIcon(candidate) {
  if (candidate.isWinner) {
    return L.divIcon({
      className: '',
      html: `
        <div class="vm-hero-target-winner">
          <span class="vm-hero-target-halo"></span>
          <span class="vm-hero-target-ring"></span>
          <span class="vm-hero-target-dot"></span>
          <span class="vm-hero-target-chip">${candidate.name} · 86</span>
        </div>
      `,
      iconSize: [52, 52],
      iconAnchor: [26, 26],
    });
  }

  return L.divIcon({
    className: '',
    html: `
      <div class="vm-hero-target-probe">
        <span class="vm-hero-target-probe-ring"></span>
        <span class="vm-hero-target-probe-dot"></span>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function HeroMapFitter() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const fit = () => {
      map.invalidateSize({ animate: false });
      map.setView([19.058, 72.855], 14, { animate: false });
    };
    fit();
    const timer = setTimeout(fit, 120);

    let observer;
    if (typeof ResizeObserver !== 'undefined' && container) {
      observer = new ResizeObserver(() => map.invalidateSize({ animate: false }));
      observer.observe(container);
    }

    window.addEventListener('resize', fit);
    return () => {
      clearTimeout(timer);
      if (observer) observer.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [map]);

  return null;
}

export default function HeroMapBackdrop({ onStageChange }) {
  const [stepIndex, setStepIndex] = useState(HERO_CANDIDATES.length - 1);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      setStepIndex(HERO_CANDIDATES.length - 1);
      return undefined;
    }

    setStepIndex(0);
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % HERO_CANDIDATES.length);
    }, 2600);

    return () => clearInterval(timer);
  }, []);

  const activeCandidate = HERO_CANDIDATES[stepIndex];

  useEffect(() => {
    if (onStageChange) onStageChange(activeCandidate);
  }, [activeCandidate, onStageChange]);

  const userIcons = useMemo(
    () =>
      HERO_USERS.reduce((acc, u) => {
        acc[u.id] = createHeroUserIcon(u);
        return acc;
      }, {}),
    []
  );

  const targetIcon = useMemo(
    () => createHeroTargetIcon(activeCandidate),
    [activeCandidate]
  );

  return (
    <div className="vm-hero-map-bg" aria-hidden="true">
      <MapContainer
        center={[19.058, 72.855]}
        zoom={14}
        minZoom={13}
        zoomControl={false}
        attributionControl={false}
        dragging={false}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        touchZoom={false}
        keyboard={false}
        boxZoom={false}
        className="vm-hero-leaflet"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={18}
          keepBuffer={4}
        />
        <HeroMapFitter />

        <Circle
          center={activeCandidate.pos}
          radius={activeCandidate.radius}
          pathOptions={{
            color: activeCandidate.isWinner ? 'var(--accent)' : 'var(--border-input)',
            fillColor: activeCandidate.isWinner ? 'var(--accent)' : 'var(--info)',
            fillOpacity: activeCandidate.isWinner ? 0.08 : 0.04,
            weight: 1.5,
            dashArray: activeCandidate.isWinner ? undefined : '6 6',
          }}
        />

        {HERO_USERS.map((user) => {
          const stroke = activeCandidate.isWinner ? 'var(--accent)' : user.color;
          return (
            <Fragment key={`${user.id}-${activeCandidate.id}`}>
              <Polyline
                positions={[user.pos, activeCandidate.pos]}
                pathOptions={{
                  color: stroke,
                  weight: 10,
                  opacity: activeCandidate.isWinner ? 0.16 : 0.12,
                  lineCap: 'round',
                }}
              />
              <Polyline
                positions={[user.pos, activeCandidate.pos]}
                pathOptions={{
                  color: stroke,
                  weight: 2.5,
                  opacity: activeCandidate.isWinner ? 0.92 : 0.78,
                  lineCap: 'round',
                  className: activeCandidate.isWinner ? 'vm-hero-line-locked' : 'vm-hero-line-moving',
                }}
              />
            </Fragment>
          );
        })}

        {HERO_CANDIDATES.map((cand) =>
          cand.id === activeCandidate.id ? null : (
            <Marker
              key={`idle-${cand.id}`}
              position={cand.pos}
              icon={L.divIcon({
                className: '',
                html: '<span class="vm-hero-idle-dot"></span>',
                iconSize: [8, 8],
                iconAnchor: [4, 4],
              })}
              interactive={false}
            />
          )
        )}

        {HERO_USERS.map((user) => (
          <Marker
            key={user.id}
            position={user.pos}
            icon={userIcons[user.id]}
            interactive={false}
          />
        ))}

        <Marker
          position={activeCandidate.pos}
          icon={targetIcon}
          interactive={false}
        />
      </MapContainer>

      <div className="vm-hero-map-scrim" />
    </div>
  );
}
