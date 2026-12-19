import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  addParticipant,
  confirmParticipation,
  deleteEvent,
  getEvent,
  removeParticipant,
} from '../api/events';
import { listFriends } from '../api/friends';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../components/layout/AppLayout';
import ParticipantList from '../components/ParticipantList';
import MapView from '../components/MapView';
import ErrorBanner from '../components/ErrorBanner';
import Loader from '../components/Loader';

export default function EventPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [event, setEvent] = useState(null);
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([getEvent(id), listFriends().catch(() => ({ friends: [] }))])
      .then(([evData, frData]) => {
        if (!cancelled) {
          setEvent(evData.event);
          setFriends(frData.friends || []);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <AppLayout title="Event">
        <Loader label="Loading event..." />
      </AppLayout>
    );
  }

  if (!event) {
    return (
      <AppLayout title="Event">
        <ErrorBanner error={error || 'Event could not be loaded.'} />
        <Link to="/" className="btn btn-secondary">
          ← Back to Dashboard
        </Link>
      </AppLayout>
    );
  }

  const isOrganizer = event.organizer.toString() === user._id.toString();

  const locatedConfirmed = (event.participants || []).filter(
    (p) => p.status === 'confirmed' && p.location?.coordinates?.length === 2
  );
  const hasAnyInterests = locatedConfirmed.some((p) => (p.interests || []).length > 0);
  const canSearch = locatedConfirmed.length >= 2 && hasAnyInterests;

  let searchDisabledReason = '';
  if (locatedConfirmed.length < 2) {
    searchDisabledReason = 'Need at least 2 confirmed participants with locations to search.';
  } else if (!hasAnyInterests) {
    searchDisabledReason = 'Select at least one interest on confirmed participants first.';
  }

  async function runAction(fn) {
    setError(null);
    setBusy(true);
    try {
      const data = await fn();
      if (data?.event) setEvent(data.event);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this event?')) return;
    setBusy(true);
    try {
      await deleteEvent(event._id);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <AppLayout title={event.title} fullBleed>
      <div className="event-workspace">
        <section className="event-panel" aria-label="Event details and participants">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <div>
              <Link to="/" className="help-text">
                ← All events
              </Link>
              <h1 style={{ margin: '4px 0', fontSize: '1.3rem' }}>{event.title}</h1>
              {event.scheduledFor && (
                <div className="help-text">
                  {new Date(event.scheduledFor).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </div>
              )}
            </div>
            {isOrganizer && (
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={handleDelete}
                disabled={busy}
              >
                Delete
              </button>
            )}
          </div>

          <ErrorBanner error={error} onDismiss={() => setError(null)} />

          {isOrganizer && (
            <div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={!canSearch || busy}
              >
                Find place to meet
              </button>
              {!canSearch && (
                <p className="help-text" style={{ marginBottom: 0 }}>
                  {searchDisabledReason}
                </p>
              )}
            </div>
          )}

          <ParticipantList
            event={event}
            currentUserId={user._id}
            friends={friends}
            isOrganizer={isOrganizer}
            busy={busy}
            onAddFriend={(userId) => runAction(() => addParticipant(event._id, { userId }))}
            onAddGuest={(guest) => runAction(() => addParticipant(event._id, guest))}
            onRemoveParticipant={(pid) =>
              runAction(async () => {
                const res = await removeParticipant(event._id, pid);
                if (event.organizer.toString() !== user._id.toString()) {
                  navigate('/', { replace: true });
                }
                return res;
              })
            }
            onConfirmMe={(payload) => runAction(() => confirmParticipation(event._id, payload))}
          />
        </section>

        <section className="event-map-pane" aria-label="Event map">
          <MapView participants={event.participants} results={event.results} />
        </section>
      </div>
    </AppLayout>
  );
}
