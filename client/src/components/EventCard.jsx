import { Link } from 'react-router-dom';
import { ChevronRight, MapPin } from 'lucide-react';
import { AvatarStack, StatusPill } from './ui';

export default function EventCard({ event, index = 0 }) {
  const dateLabel = event.scheduledFor
    ? new Date(event.scheduledFor).toLocaleString(undefined, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'No date set';

  const participants = event.participants || [];
  const isDone = event.status === 'done';
  const hasCustomPlan = event.plan?.mode === 'custom' && Boolean(event.plan?.label);

  const winner =
    isDone && event.results?.candidates?.length
      ? event.results.candidates.find((c) => c.ref === event.results.winnerRef) ||
        event.results.candidates[0]
      : null;

  const longestMins =
    winner?.travelSeconds?.length > 0
      ? Math.max(1, Math.round(Math.max(...winner.travelSeconds) / 60))
      : null;

  const indexLabel = String(index + 1).padStart(2, '0');

  return (
    <Link to={`/app/events/${event._id}`} className="vm-event-index-row">
      <span className="vm-event-idx vm-tabular">{indexLabel}</span>

      <div className="vm-event-col-main">
        <div className="vm-event-row-title-line">
          <span className="vm-event-row-title vm-truncate">{event.title}</span>
          {hasCustomPlan && <span className="vm-plan-tag">{event.plan.label}</span>}
        </div>
        <span className="vm-event-row-sub vm-tabular">{dateLabel}</span>
      </div>

      <div className="vm-event-col-status">
        <StatusPill status={event.status} />
      </div>

      <div className="vm-event-col-venue">
        {winner ? (
          <div className="vm-event-venue-cell">
            <MapPin size={13} className="vm-winner-pin-icon" aria-hidden="true" />
            <span className="vm-event-winner-name vm-truncate">{winner.name}</span>
            {longestMins !== null && (
              <span className="vm-event-winner-time vm-tabular">· {longestMins} min</span>
            )}
          </div>
        ) : (
          <span className="vm-event-row-sub">No place selected yet</span>
        )}
      </div>

      <div className="vm-event-col-people">
        <AvatarStack participants={participants} maxVisible={4} />
        <span className="vm-event-people-count vm-tabular">{participants.length}</span>
      </div>

      <div className="vm-event-col-arrow" aria-hidden="true">
        <ChevronRight size={16} className="vm-event-open-icon" />
      </div>
    </Link>
  );
}
