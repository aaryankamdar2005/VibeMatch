import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Plus } from 'lucide-react';
import { createEvent, listEvents } from '../api/events';
import { listFriends } from '../api/friends';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AppLayout from '../components/layout/AppLayout';
import EventCard from '../components/EventCard';
import ErrorBanner from '../components/ErrorBanner';
import { Button, EmptyState, ErrorState, Input, Modal, SkeletonRow } from '../components/ui';

export default function Dashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [friendCount, setFriendCount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [filter, setFilter] = useState('all');

  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [scheduledFor, setScheduledFor] = useState('');
  const [createError, setCreateError] = useState(null);
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [evData, frData] = await Promise.all([
        listEvents(),
        listFriends().catch(() => ({ friends: [] })),
      ]);
      setEvents(evData.events || []);
      setFriendCount((frData.friends || []).length);
    } catch (err) {
      setLoadError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const hasHome = Boolean(user?.home?.location?.coordinates?.length === 2);
  const hasFriend = friendCount !== null ? friendCount > 0 : false;
  const hasEvent = events.length > 0;
  const showChecklist = !loading && !loadError && (!hasHome || !hasFriend || !hasEvent);

  const [mountTime] = useState(() => Date.now());
  const upcomingEvents = events.filter(
    (ev) => !ev.scheduledFor || new Date(ev.scheduledFor).getTime() >= mountTime
  );
  const pastEvents = events.filter(
    (ev) => ev.scheduledFor && new Date(ev.scheduledFor).getTime() < mountTime
  );

  const visibleEvents =
    filter === 'upcoming'
      ? upcomingEvents
      : filter === 'past'
        ? pastEvents
        : [...upcomingEvents, ...pastEvents];

  async function handleCreate(e) {
    e.preventDefault();
    setCreateError(null);
    if (!title.trim()) {
      setCreateError('Enter an event title.');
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
      showToast('Event created');
      navigate(`/app/events/${data.event._id}`);
    } catch (err) {
      setCreateError(err);
    } finally {
      setCreating(false);
    }
  }

  return (
    <AppLayout breadcrumb="Dashboard">
      <div className="vm-page-header">
        <div>
          <h1 className="vm-page-title">Your events</h1>
          <p className="vm-help" style={{ marginTop: 'var(--space-1)' }}>
            Open an event to manage participants or find a fair meeting spot.
          </p>
        </div>
        <Button
          variant="primary"
          icon={<Plus size={16} />}
          onClick={() => {
            setCreateError(null);
            setShowModal(true);
          }}
        >
          Create event
        </Button>
      </div>

      {showChecklist && (
        <section className="vm-card vm-checklist" aria-label="Getting started checklist">
          <h2 className="vm-checklist-title">Get ready for your first meetup</h2>
          <ol className="vm-checklist-list">
            <li className={hasHome ? 'is-done' : ''}>
              <span className="vm-check-badge" aria-hidden="true">
                {hasHome ? <Check size={13} /> : '1'}
              </span>
              <Link to="/app/profile">Set your home address</Link>
            </li>
            <li className={hasFriend ? 'is-done' : ''}>
              <span className="vm-check-badge" aria-hidden="true">
                {hasFriend ? <Check size={13} /> : '2'}
              </span>
              <Link to="/app/friends">Add a friend</Link>
            </li>
            <li className={hasEvent ? 'is-done' : ''}>
              <span className="vm-check-badge" aria-hidden="true">
                {hasEvent ? <Check size={13} /> : '3'}
              </span>
              <button
                type="button"
                className="vm-link-btn"
                onClick={() => setShowModal(true)}
              >
                Create your first event
              </button>
            </li>
          </ol>
        </section>
      )}

      {loading ? (
        <div className="vm-events-index">
          <div className="vm-events-index-body" style={{ padding: 'var(--space-4)' }}>
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </div>
        </div>
      ) : loadError ? (
        <ErrorState
          title="Could not load your events"
          message={loadError.message}
          onRetry={loadData}
        />
      ) : events.length === 0 ? (
        <EmptyState
          title="No events yet"
          description="Create an event, add friends, and find a place that works for everyone."
          action={
            <Button variant="primary" icon={<Plus size={16} />} onClick={() => setShowModal(true)}>
              Create event
            </Button>
          }
        />
      ) : (
        <section className="vm-events-index" aria-label="Events list">
          <div className="vm-events-index-header">
            <div className="vm-events-index-title-group">
              <h2 className="vm-events-index-heading">Events</h2>
              <span className="vm-events-count-pill vm-tabular">{visibleEvents.length}</span>
            </div>

            <div className="vm-index-tabs" role="tablist" aria-label="Filter events">
              {[
                { key: 'all', label: 'All', count: events.length },
                { key: 'upcoming', label: 'Upcoming', count: upcomingEvents.length },
                { key: 'past', label: 'Past', count: pastEvents.length },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.key}
                  className={`vm-index-tab ${filter === tab.key ? 'is-active' : ''}`}
                  onClick={() => setFilter(tab.key)}
                >
                  <span>{tab.label}</span>
                  <span className="vm-index-tab-count vm-tabular">{tab.count}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="vm-events-index-cols" aria-hidden="true">
            <span>#</span>
            <span>Event</span>
            <span>Status</span>
            <span>Meeting place</span>
            <span>People</span>
            <span />
          </div>

          {visibleEvents.length === 0 ? (
            <div className="vm-events-index-empty">
              No {filter} events yet.
            </div>
          ) : (
            <div className="vm-events-index-list">
              {visibleEvents.map((ev, idx) => (
                <EventCard key={ev._id} event={ev} index={idx} />
              ))}
            </div>
          )}
        </section>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Create event"
      >
        <ErrorBanner error={createError} onDismiss={() => setCreateError(null)} />
        <form onSubmit={handleCreate}>
          <Input
            id="event-title-input"
            label="Title"
            type="text"
            placeholder="Friday dinner"
            maxLength={80}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <Input
            id="event-date-input"
            label="Date and time (optional)"
            type="datetime-local"
            value={scheduledFor}
            onChange={(e) => setScheduledFor(e.target.value)}
          />

          <div className="vm-modal-actions">
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={creating}>
              Create event
            </Button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}
