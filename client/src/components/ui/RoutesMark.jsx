/**
 * Minimal brand mark: three thin lines converging on an orange meeting dot.
 */
export default function RoutesMark({ size = 28, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={`vm-routes-mark ${className}`.trim()}
      aria-hidden="true"
    >
      <path
        d="M4 8 C12 8, 14 16, 21 16"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M4 24 C12 24, 14 16, 21 16"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M16 4 C16 10, 18 14, 21 16"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="23" cy="16" r="3" fill="var(--accent)" />
    </svg>
  );
}
