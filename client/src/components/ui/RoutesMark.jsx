import { ROUTE_COLORS } from '../../constants/interests';

/**
 * Transit-map brand mark: three converging bezier paths meeting at a marigold point.
 */
export default function RoutesMark({
  size = 32,
  animated = false,
  colors = [ROUTE_COLORS[0], ROUTE_COLORS[1], ROUTE_COLORS[2]],
  meetColor = 'var(--meet)',
  className = '',
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={`vm-routes-mark ${animated ? 'is-animated' : ''} ${className}`.trim()}
      aria-hidden="true"
    >
      <path
        d="M6 12 C18 12, 20 24, 28 24"
        stroke={colors[0] || ROUTE_COLORS[0]}
        strokeWidth="3.2"
        strokeLinecap="round"
        className="vm-mark-path vm-mark-p1"
      />
      <path
        d="M6 36 C18 36, 20 24, 28 24"
        stroke={colors[1] || ROUTE_COLORS[1]}
        strokeWidth="3.2"
        strokeLinecap="round"
        className="vm-mark-path vm-mark-p2"
      />
      <path
        d="M24 6 C24 14, 26 20, 28 24"
        stroke={colors[2] || ROUTE_COLORS[2]}
        strokeWidth="3.2"
        strokeLinecap="round"
        className="vm-mark-path vm-mark-p3"
      />
      <circle
        cx="31"
        cy="24"
        r="6.5"
        fill={meetColor}
        stroke="var(--ink)"
        strokeWidth="2.2"
      />
    </svg>
  );
}
