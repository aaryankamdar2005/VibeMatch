import { Check, ExternalLink } from 'lucide-react';
import { getRouteColor } from '../constants/interests';

function formatMinutes(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds)) return '—';
  return Math.max(1, Math.round(seconds / 60));
}

export default function VenueCard({
  venue,
  rank,
  isWinner,
  isSelected,
  routingSource = 'osrm',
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
          <span className={`vm-result-rank vm-tabular ${isWinner ? 'is-winner' : ''}`}>
            {rank}
          </span>
          <div className="vm-result-main">
            <div className="vm-result-name-row">
              <span className="vm-result-name">{venue.name}</span>
              {isWinner && <span className="vm-top-pick-tag">Best</span>}
            </div>
            {venue.travelSeconds?.length > 0 && (
              <div className="vm-travel-line vm-tabular">
                {venue.travelSeconds.map((sec, idx) => (
                  <span key={idx} className="vm-travel-item">
                    <span
                      className="vm-route-dot"
                      style={{ backgroundColor: getRouteColor(idx) }}
                      aria-hidden="true"
                    />
                    {participants[idx]?.name?.split(' ')[0] || `P${idx + 1}`} {formatMinutes(sec)}
                    {idx === venue.travelSeconds.length - 1 ? ' min' : ''}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="vm-score-col">
          <span className={`vm-score-val vm-tabular ${isWinner ? 'is-winner' : ''}`}>
            {venue.score}
          </span>
          <span className="vm-score-label">score</span>
        </div>
      </div>

      {(isSelected || isWinner) && (
        <div className="vm-result-detail">
          <div className="vm-result-reason">{mainReason}</div>
          <div className="vm-result-footer">
            <div className="vm-result-badges">
              {venue.confidence > 0 && (
                <span className="vm-details-badge">
                  <Check size={12} aria-hidden="true" />
                  <span>Details available</span>
                </span>
              )}
              {routingSource === 'estimated' && (
                <span className="vm-estimated-note">Estimated</span>
              )}
            </div>

            {venue.osmUrl && (
              <a
                href={venue.osmUrl}
                target="_blank"
                rel="noreferrer"
                className="vm-osm-link"
                onClick={(e) => e.stopPropagation()}
              >
                <span>Open in OSM</span>
                <ExternalLink size={11} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
