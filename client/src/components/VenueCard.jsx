function formatMinutes(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds)) return '—';
  const mins = Math.max(1, Math.round(seconds / 60));
  return `${mins} min`;
}

export default function VenueCard({
  venue,
  rank,
  isWinner,
  isSelected,
  participants = [],
  onFocus,
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      className={`venue-card ${isWinner ? 'winner' : ''} ${isSelected ? 'selected' : ''}`}
      onClick={() => onFocus(venue.ref)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onFocus(venue.ref);
        }
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span className={`badge ${isWinner ? 'badge-success' : 'badge-primary'}`}>
              {isWinner ? '#1 Winner' : `#${rank}`}
            </span>
            {rank <= 5 && !isWinner && <span className="badge">Top 5</span>}
          </div>
          <h3 style={{ margin: '6px 0 2px', fontSize: '1rem' }}>{venue.name}</h3>
          <div className="help-text">
            {(venue.categories || []).map((c) => c.split('=')[1]?.replace(/_/g, ' ')).join(' · ')}
          </div>
        </div>

        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary)' }}>
            {venue.score}
          </div>
          <div className="help-text">score</div>
        </div>
      </div>

      {venue.reasons?.length > 0 && (
        <ul style={{ margin: '8px 0', paddingLeft: 18, fontSize: '0.84rem', color: 'var(--text)' }}>
          {venue.reasons.map((reason, idx) => (
            <li key={idx}>{reason}</li>
          ))}
        </ul>
      )}

      {venue.travelSeconds?.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
          {venue.travelSeconds.map((sec, idx) => (
            <span key={idx} className="badge">
              {participants[idx]?.name?.split(' ')[0] || `P${idx + 1}`}: {formatMinutes(sec)}
            </span>
          ))}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: 10,
          paddingTop: 8,
          borderTop: '1px solid var(--border)',
          fontSize: '0.8rem',
        }}
      >
        <span className="help-text">
          {venue.confidence}/4 OSM details available
        </span>
        {venue.osmUrl && (
          <a
            href={venue.osmUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            Open in OpenStreetMap ↗
          </a>
        )}
      </div>
    </div>
  );
}
