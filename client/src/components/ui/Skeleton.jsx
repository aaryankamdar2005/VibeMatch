export function Skeleton({ className = '' }) {
  return <div className={`vm-skeleton ${className}`.trim()} aria-hidden="true" />;
}

export function SkeletonCard() {
  return (
    <div className="vm-card vm-skeleton-card" aria-hidden="true">
      <div className="vm-skeleton-row">
        <Skeleton className="vm-sk-title" />
        <Skeleton className="vm-sk-pill" />
      </div>
      <Skeleton className="vm-sk-line" />
      <div className="vm-skeleton-row">
        <Skeleton className="vm-sk-avatars" />
        <Skeleton className="vm-sk-short" />
      </div>
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="vm-list-row vm-skeleton-row" aria-hidden="true">
      <Skeleton className="vm-sk-circle" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <Skeleton className="vm-sk-line" />
        <Skeleton className="vm-sk-short" />
      </div>
    </div>
  );
}
