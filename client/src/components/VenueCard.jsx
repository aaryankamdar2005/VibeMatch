import { ExternalLink } from 'lucide-react';
import { getRouteColor } from '../constants/interests';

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
  const mainReason = venue.reasons?.[0] || 'Matches group preferences';

  return (
    <div
      role="button"
      tabIndex={0}
      className={`vm-result-row ${isWinner ? 'is-winner' : ''} ${isSelected ? 'is-selected' : ''}`}
      onClick={() => onFocus(venue.ref)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onFocus(venue.ref);
        }
      }}
    >
      <div className="vm-result-top">
        <div className="vm-result-title-group">
          <span className="vm-result-rank">#{rank}</span>
          <div>
            <div className="vm-result-name">{venue.name}</div>
            <div className="vm-help">{mainReason}</div>
          </div>
        </div>
        <span className="vm-score-badge" title={`Score ${venue.score} out of 100`}>
          {venue.score}
        </span>
      </div>

      {venue.travelSeconds?.length > 0 && (
        <div className="vm-travel-chips">
          {venue.travelSeconds.map((sec, idx) => (
            <span key={idx} className="vm-travel-chip">
              <span
                className="vm-route-dot"
                style={{ backgroundColor: getRouteColor(idx) }}
                aria-hidden="true"
              />
              {participants[idx]?.name?.split(' ')[0] || `P${idx + 1}`} {formatMinutes(sec)}
            </span>
          ))}
        </div>
      )}

      <div className="vm-result-footer">
        <span className="vm-help">
          {venue.confidence > 0 ? 'Details available' : 'Basic listing'}
        </span>
        {venue.osmUrl && (
          <a
            href={venue.osmUrl}
            target="_blank"
            rel="noreferrer"
            className="vm-osm-link"
            onClick={(e) => e.stopPropagation()}
          >
            <span>Open in OpenStreetMap</span>
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}
