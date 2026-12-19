import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  List,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import {
  addParticipant,
  confirmParticipation,
  deleteEvent,
  getEvent,
  removeParticipant,
  searchEventVenues,
  updateEvent,
} from '../api/events';
import { listFriends } from '../api/friends';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSearchAnimation } from '../hooks/useSearchAnimation';
import AppLayout from '../components/layout/AppLayout';
import ParticipantList from '../components/ParticipantList';
import PlanAssistant from '../components/PlanAssistant';
import MapView from '../components/MapView';
import VenueCard from '../components/VenueCard';
import SearchOverlay from '../components/SearchOverlay';
import ErrorBanner from '../components/ErrorBanner';
import { Button, ErrorState, Modal, SkeletonRow } from '../components/ui';

export default function EventPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [event, setEvent] = useState(null);
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [searching, setSearching] = useState(false);
  const [selectedVenueRef, setSelectedVenueRef] = useState(null);
  const [showPanel, setShowPanel] = useState(true);
  const [showResults, setShowResults] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);
  const [actionError, setActionError] = useState(null);

  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const {
    state: animState,
    play: playAnimation,
    skip: skipAnimation,
    reset: resetAnimation,
  } = useSearchAnimation();

  const loadEventData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [evData, frData] = await Promise.all([
        getEvent(id),
        listFriends().catch(() => ({ friends: [] })),
      ]);
      setEvent(evData.event);
      setFriends(frData.friends || []);
    } catch (err) {
      setLoadError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEventData();
  }, [loadEventData]);

  if (loading) {
    return (
      <AppLayout breadcrumb="Events">
        <div className="vm-list-panel">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </div>
      </AppLayout>
    );
  }

  if (loadError || !event) {
    return (
      <AppLayout breadcrumb="Events">
        <ErrorState
          title="Could not open event"
          message={loadError?.message || "We couldn't find that event."}
          onRetry={loadEventData}
        />
        <div style={{ textAlign: 'center', marginTop: 'var(--space-4)' }}>
          <Link to="/app" className="vm-btn vm-btn-secondary vm-btn-md">
            Back to dashboard
          </Link>
        </div>
      </AppLayout>
    );
  }

  const isOrganizer = event.organizer.toString() === user._id.toString();

  const locatedConfirmed = (event.participants || []).filter(
    (p) => p.status === 'confirmed' && p.location?.coordinates?.length === 2
  );
  const hasCustomPlan =
    event.plan?.mode === 'custom' && (event.plan.interests || []).length > 0;
  const hasAnyInterests =
    hasCustomPlan || locatedConfirmed.some((p) => (p.interests || []).length > 0);
  const canSearch = locatedConfirmed.length >= 2 && hasAnyInterests;

  let searchDisabledReason = '';
  if (locatedConfirmed.length < 2) {
    searchDisabledReason = 'Add one more confirmed person with a location.';
  } else if (!hasAnyInterests) {
    searchDisabledReason = 'Pick a meetup plan above or add interests on confirmed people.';
  }

  async function runAction(fn) {
    setActionError(null);
    setBusy(true);
    try {
      const data = await fn();
      if (data?.event) setEvent(data.event);
    } catch (err) {
      setActionError(err);
      throw err;
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveTitle(e) {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    await runAction(() => updateEvent(event._id, { title: draftTitle.trim() }));
    setEditingTitle(false);
    showToast('Event updated');
  }

  async function handleFindPlace() {
    setActionError(null);
    setSearching(true);
    setShowResults(false);
    setSelectedVenueRef(null);
    resetAnimation();
    try {
      const data = await searchEventVenues(event._id);
      if (!mountedRef.current) return;
      setEvent(data.event);
      setShowResults(true);
      setMobileSheetExpanded(false);
      const candidates = data.results?.candidates || [];
      if (data.results?.winnerRef) {
        setSelectedVenueRef(data.results.winnerRef);
      }
      const confirmedCount = (data.event?.participants || []).filter(
        (p) => p.status === 'confirmed' && p.location?.coordinates?.length === 2
      ).length;
      playAnimation({
        participantCount: confirmedCount,
        candidates,
        winnerRef: data.results?.winnerRef,
      });
    } catch (err) {
      if (!mountedRef.current) return;
      setActionError(err);
    } finally {
      if (mountedRef.current) {
        setSearching(false);
      }
    }
  }

  async function confirmDeleteEvent() {
    setBusy(true);
    try {
      await deleteEvent(event._id);
      showToast('Event deleted');
      navigate('/app', { replace: true });
    } catch (err) {
      setActionError(err);
      setBusy(false);
      setDeleteConfirmOpen(false);
    }
  }

  const resultsReady =
    !searching &&
    Boolean(event.results?.computedAt) &&
    (animState.stage === 'idle' || animState.stage === 'done');

  const candidates = event.results?.candidates || [];
  const winner =
    candidates.find((c) => c.ref === event.results?.winnerRef) || candidates[0] || null;

  return (
    <AppLayout
      breadcrumb={
        <span>
          <Link to="/app" className="vm-crumb-link">
            Events
          </Link>{' '}
          / {event.title}
        </span>
      }
      fullBleed
    >
      <div className={`vm-event-workspace ${showPanel ? '' : 'is-panel-hidden'}`}>
        {showPanel && (
        <section className="vm-event-panel" aria-label="Event details and people">
          <div className="vm-event-panel-scroll">
            <div className="vm-event-head">
              {editingTitle ? (
                <form onSubmit={handleSaveTitle} className="vm-title-edit-form">
                  <label htmlFor="edit-event-title" className="sr-only">
                    Event title
                  </label>
                  <input
                    id="edit-event-title"
                    type="text"
                    className="vm-input vm-input-compact"
                    maxLength={80}
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    autoFocus
                  />
                  <button type="submit" className="vm-icon-btn" aria-label="Save title">
                    <Check size={16} />
                  </button>
                  <button
                    type="button"
                    className="vm-icon-btn"
                    onClick={() => setEditingTitle(false)}
                    aria-label="Cancel title edit"
                  >
                    <X size={16} />
                  </button>
                </form>
              ) : (
                <div className="vm-event-title-row">
                  <h1 className="vm-event-title">{event.title}</h1>
                  <div className="vm-event-title-actions">
                    {isOrganizer && (
                      <>
                        <button
                          type="button"
                          className="vm-icon-btn"
                          title="Edit event title"
                          aria-label="Edit event title"
                          onClick={() => {
                            setDraftTitle(event.title);
                            setEditingTitle(true);
                          }}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="vm-icon-btn vm-icon-danger"
                          title="Delete event"
                          aria-label="Delete event"
                          onClick={() => setDeleteConfirmOpen(true)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className="vm-icon-btn vm-event-panel-hide-btn"
                      title="Hide event panel"
                      aria-label="Hide event panel"
                      onClick={() => setShowPanel(false)}
                    >
                      <PanelLeftClose size={16} />
                    </button>
                  </div>
                </div>
              )}

              {event.scheduledFor && (
                <div className="vm-event-meta-line vm-tabular">
                  <Calendar size={13} aria-hidden="true" />
                  <span>
                    {new Date(event.scheduledFor).toLocaleString(undefined, {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              )}
            </div>

            <ErrorBanner error={actionError} onDismiss={() => setActionError(null)} />

            <div className="vm-panel-divider" />

            <PlanAssistant
              currentPlan={event.plan}
              busy={busy}
              onApplyPlan={(plan) => runAction(() => updateEvent(event._id, { plan }))}
            />

            <div className="vm-panel-divider" />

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
                  if (!isOrganizer) {
                    navigate('/app', { replace: true });
                  }
                  return res;
                })
              }
              onConfirmMe={(payload) =>
                runAction(() => confirmParticipation(event._id, payload))
              }
            />
          </div>

          <div className="vm-event-panel-sticky">
            {!canSearch && (
              <p className="vm-help" style={{ marginBottom: 'var(--space-2)' }}>
                {searchDisabledReason}
              </p>
            )}
            <Button
              variant="primary"
              size="lg"
              className="vm-btn-full"
              disabled={!canSearch || busy}
              loading={searching}
              onClick={handleFindPlace}
            >
              Find a place
            </Button>
          </div>
        </section>
        )}

        <section className="vm-event-map-pane" aria-label="Event map">
          {!showPanel && (
            <button
              type="button"
              className="vm-map-float-toggle is-left"
              onClick={() => setShowPanel(true)}
              aria-label="Show event panel"
            >
              <PanelLeftOpen size={15} aria-hidden="true" />
              <span>{event.title}</span>
              <span className="vm-float-count vm-tabular">
                {(event.participants || []).length}
              </span>
            </button>
          )}

          <SearchOverlay
            stage={animState.stage}
            caption={animState.caption}
            onSkip={() => skipAnimation(locatedConfirmed.length, candidates.length)}
          />

          <MapView
            participants={event.participants}
            results={searching ? null : event.results}
            selectedVenueRef={selectedVenueRef}
            onSelectVenue={setSelectedVenueRef}
            animationState={animState}
          />

          {resultsReady && showResults && (
            <aside
              className={`vm-results-panel ${mobileSheetExpanded ? 'is-expanded' : ''}`}
              aria-label="Ranked venues"
            >
              <div className="vm-sheet-handle" aria-hidden="true" />
              <div className="vm-results-header">
                <div>
                  <div className="vm-results-heading">
                    {candidates.length > 0 ? 'Top matches' : 'No venues found'}
                  </div>
                  <div className="vm-help vm-tabular">
                    {event.results.routingSource === 'estimated'
                      ? `${candidates.length} places · Estimated times`
                      : `${candidates.length} ranked places`}
                  </div>
                </div>

                <div className="vm-results-header-actions">
                  <button
                    type="button"
                    className="vm-icon-btn vm-mobile-sheet-toggle"
                    onClick={() => setMobileSheetExpanded((prev) => !prev)}
                    aria-label={mobileSheetExpanded ? 'Collapse results' : 'Expand results'}
                  >
                    {mobileSheetExpanded ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                  </button>
                  <button
                    type="button"
                    className="vm-icon-btn"
                    title="Hide results"
                    onClick={() => setShowResults(false)}
                    aria-label="Hide results"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {winner && !mobileSheetExpanded && (
                <button
                  type="button"
                  className="vm-mobile-collapsed-summary"
                  onClick={() => setMobileSheetExpanded(true)}
                >
                  <span>{winner.name}</span>
                  <span className="vm-tabular">{winner.score}</span>
                </button>
              )}

              <div className="vm-results-body">
                {candidates.length === 0 ? (
                  <p className="vm-help" style={{ margin: 0, padding: 'var(--space-4)' }}>
                    No venues matched those interests nearby. Try adding different interests and
                    search again.
                  </p>
                ) : (
                  candidates.map((venue, idx) => (
                    <VenueCard
                      key={venue.ref}
                      venue={venue}
                      rank={idx + 1}
                      isWinner={venue.ref === event.results.winnerRef}
                      isSelected={venue.ref === selectedVenueRef}
                      routingSource={event.results.routingSource}
                      participants={locatedConfirmed}
                      onFocus={setSelectedVenueRef}
                    />
                  ))
                )}
              </div>
            </aside>
          )}

          {resultsReady && !showResults && (
            <button
              type="button"
              className="vm-map-float-toggle is-right"
              onClick={() => setShowResults(true)}
            >
              <List size={15} aria-hidden="true" />
              <span>Matches</span>
              <span className="vm-float-count vm-tabular">{candidates.length}</span>
            </button>
          )}
        </section>
      </div>

      <Modal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Delete event"
      >
        <p style={{ marginTop: 0 }}>
          Delete <strong>{event.title}</strong>? All participant entries and saved results will be
          removed.
        </p>
        <div className="vm-modal-actions">
          <Button variant="secondary" onClick={() => setDeleteConfirmOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" loading={busy} onClick={confirmDeleteEvent}>
            Remove
          </Button>
        </div>
      </Modal>
    </AppLayout>
  );
}
