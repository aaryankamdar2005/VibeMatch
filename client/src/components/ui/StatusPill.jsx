const STATUS_MAP = {
  draft: { label: 'Draft', tone: 'neutral' },
  searching: { label: 'Searching', tone: 'info' },
  done: { label: 'Place found', tone: 'success' },
  failed: { label: 'Search failed', tone: 'danger' },
  invited: { label: 'Invited', tone: 'warning' },
  confirmed: { label: 'Confirmed', tone: 'success' },
  guest: { label: 'Guest', tone: 'neutral' },
};

export default function StatusPill({ status }) {
  const entry = STATUS_MAP[status] || { label: status, tone: 'neutral' };
  return (
    <span className={`vm-pill vm-pill-${entry.tone} ${status === 'searching' ? 'is-pulsing' : ''}`}>
      <span className="vm-pill-dot" aria-hidden="true" />
      <span>{entry.label}</span>
    </span>
  );
}
