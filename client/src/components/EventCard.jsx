import { Link } from 'react-router-dom';
import { AvatarStack, StatusPill } from './ui';

export default function EventCard({ event }) {
  const dateLabel = event.scheduledFor
    ? new Date(event.scheduledFor).toLocaleString(undefined, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'No date yet';

  const winner =
    event.status === 'done' && event.results?.candidates?.length
      ? event.results.candidates.find((c) => c.ref === event.results.winnerRef) ||
        event.results.candidates[0]
      : null;

  const longestMins =
    winner?.travelSeconds?.length > 0
      ? Math.max(1, Math.round(Math.max(...winner.travelSeconds) / 60))
      : null;

  return (
    <Link to={`/app/events/${event._id}`} className="vm-card vm-event-card">
      <div className="vm-event-card-top">
        <h3 className="vm-event-card-title">{event.title}</h3>
        <StatusPill status={event.status} />
      </div>

      <div className="vm-help">{dateLabel}</div>

      {winner && (
        <div className="vm-event-winner-line">
          <span className="vm-meet-dot" aria-hidden="true" />
          <span>
            {winner.name}
            {longestMins !== null ? ` · ${longestMins} min longest trip` : ''}
          </span>
        </div>
      )}

      <div className="vm-event-card-bottom">
        <AvatarStack participants={event.participants || []} />
        <span className="vm-help">{(event.participants || []).length} people</span>
      </div>
    </Link>
  );
}
