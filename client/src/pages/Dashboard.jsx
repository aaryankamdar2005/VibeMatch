import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createEvent, listEvents } from '../api/events';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../components/layout/AppLayout';
import EventCard from '../components/EventCard';
import ErrorBanner from '../components/ErrorBanner';
import Loader from '../components/Loader';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [scheduledFor, setScheduledFor] = useState('');
  const [creating, setCreating] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await listEvents();
      setEvents(data.events || []);
    } catch (err) {
      setLoadError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const missingProfileSetup =
    !user?.home?.location?.coordinates?.length || !(user?.interests?.length > 0);

  async function handleCreate(e) {
    e.preventDefault();
    setActionError(null);
    if (!title.trim()) {
      setActionError('Please enter an event title.');
      return;
    }

    setCreating(true);
    try {
      const payload = {
        title: title.trim(),
        scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : null,
      };
      const data = await createEvent(payload);
      setShowModal(false);
      setTitle('');
      setScheduledFor('');
      navigate(`/events/${data.event._id}`);
    } catch (err) {
      setActionError(err);
    } finally {
      setCreating(false);
    }
  }

  return (
    <AppLayout title="Dashboard">
      <div className="page-header">
        <h1>My Events</h1>
        <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Create event
        </button>
      </div>

      {missingProfileSetup && (
        <div className="card" style={{ marginBottom: 20, borderColor: 'var(--primary)', background: 'var(--primary-soft)' }}>
          <strong>Complete your profile</strong> for better meetup recommendations: set your home
          neighborhood and interests in <Link to="/profile">Profile</Link>.
        </div>
      )}

      <ErrorBanner error={actionError} onDismiss={() => setActionError(null)} />

      {loading ? (
        <Loader label="Loading your events..." />
      ) : loadError ? (
        <div className="card" role="alert">
          <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>Could not load your events</h2>
          <p className="help-text" style={{ marginTop: 4 }}>
            {loadError.message}
          </p>
          <button type="button" className="btn btn-primary" onClick={loadEvents}>
            Retry
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="card">
          <p className="help-text" style={{ marginTop: 0 }}>
            You do not have any events yet. Create one to invite friends or guests and find a fair meetup spot!
          </p>
          <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}>
            Create your first event
          </button>
        </div>
      ) : (
        <div className="grid-cards">
          {events.map((ev) => (
            <EventCard key={ev._id} event={ev} />
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="create-event-title">
          <div className="card modal-card">
            <h2 id="create-event-title" style={{ marginTop: 0 }}>
              Create Event
            </h2>
            <form onSubmit={handleCreate}>
              <div className="form-field">
                <label htmlFor="event-title-input">Title</label>
                <input
                  id="event-title-input"
                  type="text"
                  className="input"
                  placeholder="Saturday Coffee & Catchup"
                  maxLength={80}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="event-date-input">Date & time (optional)</label>
                <input
                  id="event-date-input"
                  type="datetime-local"
                  className="input"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
