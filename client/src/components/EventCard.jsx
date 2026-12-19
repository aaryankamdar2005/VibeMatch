import { Link } from 'react-router-dom';

const STATUS_BADGE = {
  draft: 'badge',
  searching: 'badge badge-warning',
  done: 'badge badge-success',
  failed: 'badge badge-warning',
};

export default function EventCard({ event }) {
  const dateLabel = event.scheduledFor
    ? new Date(event.scheduledFor).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Flexible date';

  const confirmedCount = (event.participants || []).filter(
    (p) => p.status === 'confirmed'
  ).length;

  return (
    <Link
      to={`/events/${event._id}`}
      className="card"
      style={{ display: 'flex', flexDirection: 'column', gap: 10, color: 'inherit', textDecoration: 'none' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <h3 style={{ margin: 0, fontSize: '1.08rem' }}>{event.title}</h3>
        <span className={STATUS_BADGE[event.status] || 'badge'}>{event.status}</span>
      </div>

      <div className="help-text">{dateLabel}</div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 6 }}>
        <span className="badge badge-primary">
          {event.participants?.length || 0} participants ({confirmedCount} confirmed)
        </span>
        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--primary)' }}>
          Open →
        </span>
      </div>
    </Link>
  );
}
