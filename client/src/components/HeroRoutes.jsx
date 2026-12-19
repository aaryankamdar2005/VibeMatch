const SAMPLE_ROUTES = [
  {
    id: 'asha',
    name: 'Asha',
    time: '18m',
    color: 'var(--p-1)',
    start: { x: 118, y: 78 },
    label: { x: 118, y: 54 },
    path: 'M 118 78 C 190 78, 250 132, 326 172',
    delayClass: 'delay-1',
  },
  {
    id: 'ravi',
    name: 'Ravi',
    time: '21m',
    color: 'var(--p-2)',
    start: { x: 522, y: 88 },
    label: { x: 522, y: 64 },
    path: 'M 522 88 C 446 92, 396 134, 326 172',
    delayClass: 'delay-2',
  },
  {
    id: 'meera',
    name: 'Meera',
    time: '19m',
    color: 'var(--p-3)',
    start: { x: 486, y: 268 },
    label: { x: 486, y: 298 },
    path: 'M 486 268 C 424 252, 382 210, 326 172',
    delayClass: 'delay-3',
  },
  {
    id: 'kabir',
    name: 'Kabir',
    time: '20m',
    color: 'var(--p-4)',
    start: { x: 146, y: 258 },
    label: { x: 146, y: 288 },
    path: 'M 146 258 C 216 244, 268 206, 326 172',
    delayClass: 'delay-4',
  },
];

const CITY_BLOCKS = [
  { x: 46, y: 36, w: 68, h: 40 },
  { x: 132, y: 28, w: 86, h: 48 },
  { x: 238, y: 34, w: 64, h: 42 },
  { x: 328, y: 26, w: 96, h: 44 },
  { x: 444, y: 36, w: 72, h: 42 },
  { x: 536, y: 28, w: 62, h: 52 },
  { x: 36, y: 102, w: 78, h: 54 },
  { x: 136, y: 98, w: 74, h: 58 },
  { x: 236, y: 96, w: 76, h: 48 },
  { x: 334, y: 92, w: 88, h: 52 },
  { x: 448, y: 104, w: 76, h: 48 },
  { x: 542, y: 106, w: 62, h: 56 },
  { x: 48, y: 184, w: 76, h: 52 },
  { x: 146, y: 180, w: 80, h: 58 },
  { x: 252, y: 184, w: 68, h: 54 },
  { x: 342, y: 188, w: 82, h: 50 },
  { x: 446, y: 178, w: 74, h: 56 },
  { x: 538, y: 184, w: 66, h: 52 },
  { x: 52, y: 258, w: 84, h: 48 },
  { x: 162, y: 260, w: 72, h: 44 },
  { x: 260, y: 258, w: 92, h: 48 },
  { x: 374, y: 254, w: 82, h: 52 },
  { x: 480, y: 258, w: 88, h: 46 },
];

export default function HeroRoutes({ staticMode = false, showLabels = true, className = '' }) {
  return (
    <svg
      viewBox="0 0 640 340"
      preserveAspectRatio="xMidYMid slice"
      className={`vm-hero-map-svg ${staticMode ? 'is-static' : ''} ${className}`.trim()}
      role="img"
      aria-label="Four sample participant routes converging on a fair central meeting point"
    >
      {/* Subtle architectural city-block silhouettes */}
      <g fill="var(--surface-2)" fillOpacity="0.45" stroke="var(--map-line)" strokeWidth="1">
        {CITY_BLOCKS.map((b, i) => (
          <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx="4" />
        ))}
      </g>

      {/* Delicate arterial grid & search radius rings */}
      <g stroke="var(--border)" strokeOpacity="0.45" strokeWidth="1" fill="none">
        <path d="M 0 172 L 640 172" strokeDasharray="3 5" />
        <path d="M 326 0 L 326 340" strokeDasharray="3 5" />
      </g>
      <g stroke="var(--accent-line)" strokeOpacity="0.22" strokeWidth="1" fill="none">
        <circle cx="326" cy="172" r="56" />
        <circle cx="326" cy="172" r="108" strokeDasharray="4 6" />
      </g>

      {/* Clean participant route curves in distinct identity colors */}
      {SAMPLE_ROUTES.map((route) => (
        <g key={route.id}>
          <path
            d={route.path}
            fill="none"
            stroke={route.color}
            strokeOpacity="0.18"
            strokeWidth="6"
            strokeLinecap="round"
            pathLength="1"
            className={`vm-hero-route-path ${route.delayClass}`}
          />
          <path
            d={route.path}
            fill="none"
            stroke={route.color}
            strokeWidth="2"
            strokeLinecap="round"
            pathLength="1"
            className={`vm-hero-route-path ${route.delayClass}`}
          />
        </g>
      ))}

      {/* Start nodes + cleanly placed pill labels */}
      {SAMPLE_ROUTES.map((route) => (
        <g key={`node-${route.id}`}>
          <circle cx={route.start.x} cy={route.start.y} r="10" fill="var(--bg)" stroke={route.color} strokeWidth="2" />
          <circle cx={route.start.x} cy={route.start.y} r="3.5" fill={route.color} />
          {showLabels && (
            <g transform={`translate(${route.label.x}, ${route.label.y})`}>
              <rect
                x="-40"
                y="-11"
                width="80"
                height="20"
                rx="10"
                fill="var(--bg-raised)"
                stroke="var(--border)"
                strokeWidth="1"
              />
              <text
                x="0"
                y="3"
                textAnchor="middle"
                className="vm-hero-label"
              >
                <tspan fill="var(--text)" fontWeight="600">
                  {route.name}
                </tspan>
                <tspan dx="4" fill="var(--text-subtle)">
                  {route.time}
                </tspan>
              </text>
            </g>
          )}
        </g>
      ))}

      {/* Central meeting point pin */}
      <g className="vm-hero-meet-point">
        <circle cx="326" cy="172" r="24" fill="var(--accent)" fillOpacity="0.16" />
        <circle
          cx="326"
          cy="172"
          r="13"
          fill="none"
          stroke="var(--accent-line)"
          strokeWidth="1.5"
          className="vm-hero-meet-ring"
        />
        <circle cx="326" cy="172" r="6" fill="var(--accent)" />
        {showLabels && (
          <g transform="translate(326, 138)">
            <rect
              x="-52"
              y="-12"
              width="104"
              height="22"
              rx="6"
              fill="var(--glass)"
              stroke="var(--accent-line)"
              strokeWidth="1"
            />
            <text
              x="0"
              y="3"
              textAnchor="middle"
              className="vm-hero-label"
              fill="var(--text)"
              fontWeight="700"
            >
              Brew &amp; Board · 86
            </text>
          </g>
        )}
      </g>
    </svg>
  );
}
