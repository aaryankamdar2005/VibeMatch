import { ROUTE_COLORS } from '../constants/interests';

const ROUTES = [
  {
    id: 'a',
    initials: 'A',
    chip: 'Asha 18 min',
    color: ROUTE_COLORS[0],
    start: { x: 76, y: 78 },
    chipPos: { x: 96, y: 54 },
    path: 'M 76 78 C 165 78, 180 185, 290 218',
    delayClass: 'delay-1',
  },
  {
    id: 'r',
    initials: 'R',
    chip: 'Ravi 21 min',
    color: ROUTE_COLORS[1],
    start: { x: 472, y: 88 },
    chipPos: { x: 356, y: 58 },
    path: 'M 472 88 C 390 105, 368 188, 290 218',
    delayClass: 'delay-2',
  },
  {
    id: 'm',
    initials: 'M',
    chip: 'Meera 19 min',
    color: ROUTE_COLORS[2],
    start: { x: 84, y: 348 },
    chipPos: { x: 56, y: 382 },
    path: 'M 84 348 C 168 338, 208 260, 290 218',
    delayClass: 'delay-3',
  },
  {
    id: 'k',
    initials: 'K',
    chip: 'Kabir 20 min',
    color: ROUTE_COLORS[3],
    start: { x: 468, y: 342 },
    chipPos: { x: 360, y: 382 },
    path: 'M 468 342 C 390 326, 355 262, 290 218',
    delayClass: 'delay-4',
  },
];

export default function HeroRoutes() {
  return (
    <div className="vm-hero-graphic">
      <svg
        viewBox="0 0 560 440"
        className="vm-hero-svg"
        role="img"
        aria-label="Four routes from different starting points meeting at one place"
      >
        {/* Subtle transit-map street grid */}
        <g stroke="var(--border)" strokeWidth="1" opacity="0.6">
          <line x1="0" y1="88" x2="560" y2="88" />
          <line x1="0" y1="176" x2="560" y2="176" />
          <line x1="0" y1="264" x2="560" y2="264" />
          <line x1="0" y1="352" x2="560" y2="352" />
          <line x1="112" y1="0" x2="112" y2="440" />
          <line x1="224" y1="0" x2="224" y2="440" />
          <line x1="336" y1="0" x2="336" y2="440" />
          <line x1="448" y1="0" x2="448" y2="440" />
        </g>

        {/* Soft curved river band */}
        <path
          d="M -20 296 Q 170 250 285 280 T 580 232"
          fill="none"
          stroke="var(--primary-soft)"
          strokeWidth="26"
          strokeLinecap="round"
        />

        {/* Converging participant routes */}
        {ROUTES.map((route) => (
          <path
            key={route.id}
            d={route.path}
            fill="none"
            stroke={route.color}
            strokeWidth="4.5"
            strokeLinecap="round"
            pathLength="1"
            className={`vm-hero-path ${route.delayClass}`}
          />
        ))}

        {/* Starting point markers */}
        {ROUTES.map((route) => (
          <g key={`start-${route.id}`}>
            <circle
              cx={route.start.x}
              cy={route.start.y}
              r="18"
              fill={route.color}
              stroke="var(--surface)"
              strokeWidth="3"
            />
            <text
              x={route.start.x}
              y={route.start.y + 5}
              textAnchor="middle"
              fill="var(--surface)"
              className="vm-svg-initials"
            >
              {route.initials}
            </text>
          </g>
        ))}

        {/* Central marigold meeting point */}
        <g className="vm-hero-meet" transform="translate(290, 218)">
          <circle cx="0" cy="0" r="24" fill="var(--meet)" stroke="var(--ink)" strokeWidth="3" />
          <path
            d="M0 -9 L2.7 -2.8 L9.4 -2.2 L4.2 2.2 L5.8 8.8 L0 5.2 L-5.8 8.8 L-4.2 2.2 L-9.4 -2.2 L-2.7 -2.8 Z"
            fill="var(--meet-ink)"
          />
        </g>

        {/* Sample travel-time chips */}
        {ROUTES.map((route) => (
          <g key={`chip-${route.id}`} className="vm-hero-chip">
            <rect
              x={route.chipPos.x}
              y={route.chipPos.y}
              width="126"
              height="30"
              rx="15"
              fill="var(--surface)"
              stroke="var(--border)"
              strokeWidth="1.2"
            />
            <circle cx={route.chipPos.x + 15} cy={route.chipPos.y + 15} r="5" fill={route.color} />
            <text
              x={route.chipPos.x + 28}
              y={route.chipPos.y + 19}
              fill="var(--ink)"
              className="vm-svg-chip-text"
            >
              {route.chip}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
