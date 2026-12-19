import { useMemo, useState } from 'react';
import { MoreVertical, Plus, UserPlus, Users } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import AddressInput from './AddressInput';
import InterestPicker from './InterestPicker';
import ErrorBanner from './ErrorBanner';
import { Avatar, Button, Input, Modal, StatusPill } from './ui';

export default function ParticipantList({
  event,
  currentUserId,
  friends,
  isOrganizer,
  onAddFriend,
  onAddGuest,
  onRemoveParticipant,
  onConfirmMe,
  busy,
}) {
  const { showToast } = useToast();
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [friendModalOpen, setFriendModalOpen] = useState(false);
  const [guestModalOpen, setGuestModalOpen] = useState(false);
  const [overrideModalOpen, setOverrideModalOpen] = useState(false);
  const [openRowMenuId, setOpenRowMenuId] = useState(null);

  const [friendFilter, setFriendFilter] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestPlace, setGuestPlace] = useState(null);
  const [guestInterests, setGuestInterests] = useState(['coffee']);
  const [overridePlace, setOverridePlace] = useState(null);
  const [overrideInterests, setOverrideInterests] = useState([]);
  const [modalError, setModalError] = useState('');

  const participants = useMemo(() => event.participants || [], [event.participants]);
  const atCap = participants.length >= 8;

  const participantUserIds = useMemo(
    () => new Set(participants.filter((p) => p.user).map((p) => p.user.toString())),
    [participants]
  );

  const availableFriends = useMemo(() => {
    const q = friendFilter.trim().toLowerCase();
    return friends
      .filter((f) => !participantUserIds.has(f._id))
      .filter(
        (f) => !q || f.name.toLowerCase().includes(q) || f.email.toLowerCase().includes(q)
      );
  }, [friends, participantUserIds, friendFilter]);

  const myParticipant = participants.find(
    (p) => p.user && p.user.toString() === currentUserId
  );

  async function handlePickFriend(friendId) {
    setModalError('');
    try {
      await onAddFriend(friendId);
      setFriendModalOpen(false);
      setFriendFilter('');
      showToast('Friend added to event');
    } catch (err) {
      setModalError(err.message || 'Could not add friend.');
    }
  }

  async function handleGuestSubmit(e) {
    e.preventDefault();
    setModalError('');
    if (!guestName.trim()) {
      setModalError('Enter a guest name.');
      return;
    }
    if (!guestPlace) {
      setModalError('Select a suggested address for the guest.');
      return;
    }
    try {
      await onAddGuest({
        name: guestName.trim(),
        addressText: guestPlace.addressText,
        location: guestPlace.location,
        interests: guestInterests,
      });
      setGuestName('');
      setGuestPlace(null);
      setGuestInterests(['coffee']);
      setGuestModalOpen(false);
      showToast('Guest added');
    } catch (err) {
      setModalError(err.message || 'Could not add guest.');
    }
  }

  async function handleOverrideSubmit(e) {
    e.preventDefault();
    setModalError('');
    const payload = { interests: overrideInterests };
    if (overridePlace) {
      payload.addressText = overridePlace.addressText;
      payload.location = overridePlace.location;
    }
    try {
      await onConfirmMe(payload);
      setOverrideModalOpen(false);
      setOverridePlace(null);
      showToast('Location updated');
    } catch (err) {
      setModalError(err.message || 'Could not update your details.');
    }
  }

  function openOverrideForMe() {
    setModalError('');
    setOverrideInterests(myParticipant?.interests || []);
    setOverridePlace(
      myParticipant?.location?.coordinates?.length === 2
        ? { addressText: myParticipant.addressText, location: myParticipant.location }
        : null
    );
    setOpenRowMenuId(null);
    setOverrideModalOpen(true);
  }

  return (
    <div className="vm-people-section">
      <div className="vm-people-header">
        <h2 className="vm-people-title">People ({participants.length})</h2>

        {isOrganizer && (
          <div className="vm-add-menu-wrap">
            <Button
              variant="secondary"
              size="md"
              icon={<Plus size={15} />}
              disabled={atCap}
              onClick={() => setAddMenuOpen((prev) => !prev)}
            >
              Add
            </Button>

            {addMenuOpen && (
              <div className="vm-dropdown-menu" role="menu">
                <button
                  type="button"
                  className="vm-dropdown-item"
                  role="menuitem"
                  onClick={() => {
                    setAddMenuOpen(false);
                    setModalError('');
                    setFriendModalOpen(true);
                  }}
                >
                  <Users size={15} aria-hidden="true" />
                  <span>Add friend</span>
                </button>
                <button
                  type="button"
                  className="vm-dropdown-item"
                  role="menuitem"
                  onClick={() => {
                    setAddMenuOpen(false);
                    setModalError('');
                    setGuestModalOpen(true);
                  }}
                >
                  <UserPlus size={15} aria-hidden="true" />
                  <span>Add guest</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {atCap && <p className="vm-help">Event is full (8 of 8 people).</p>}

      {myParticipant && myParticipant.status === 'invited' && (
        <div className="vm-confirm-callout">
          <p className="vm-help" style={{ margin: 0, color: 'var(--ink)' }}>
            Confirm your spot so your starting location is included.
          </p>
          <div className="vm-confirm-actions">
            <Button
              variant="primary"
              size="md"
              loading={busy}
              onClick={async () => {
                await onConfirmMe({});
                showToast('Participation confirmed');
              }}
            >
              Confirm with saved home
            </Button>
            <Button variant="secondary" size="md" onClick={openOverrideForMe}>
              Use another location
            </Button>
          </div>
        </div>
      )}

      <ul className="vm-people-list">
        {participants.map((p, idx) => {
          const isMe = p.user && p.user.toString() === currentUserId;
          const isOrgEntry = p.user && p.user.toString() === event.organizer.toString();
          const hasLocation = Boolean(p.location?.coordinates?.length === 2);
          const canActOnRow = isMe || (isOrganizer && !isOrgEntry);

          return (
            <li key={p._id} className="vm-person-row">
              <div className="vm-person-left">
                <Avatar name={p.name} avatar={p.avatar} colorIndex={idx} size="md" />
                <div className="vm-person-meta">
                  <div className="vm-person-name-row">
                    <span className="vm-person-name">
                      {p.name}
                      {isMe ? ' (You)' : ''}
                    </span>
                    {isOrgEntry ? (
                      <span className="vm-org-tag">organiser</span>
                    ) : !p.user ? (
                      <StatusPill status="guest" />
                    ) : (
                      <StatusPill status={p.status} />
                    )}
                  </div>
                  <div className="vm-help vm-truncate">
                    {p.status === 'invited'
                      ? 'Location hidden until confirmed'
                      : hasLocation
                        ? p.addressText || 'Location set'
                        : 'No location set'}
                  </div>
                </div>
              </div>

              {canActOnRow && (
                <div className="vm-row-menu-wrap">
                  <button
                    type="button"
                    className="vm-icon-btn"
                    aria-label={`Actions for ${p.name}`}
                    aria-expanded={openRowMenuId === p._id}
                    onClick={() =>
                      setOpenRowMenuId((prev) => (prev === p._id ? null : p._id))
                    }
                  >
                    <MoreVertical size={16} aria-hidden="true" />
                  </button>

                  {openRowMenuId === p._id && (
                    <div className="vm-dropdown-menu" role="menu">
                      {isMe && (
                        <button
                          type="button"
                          className="vm-dropdown-item"
                          role="menuitem"
                          onClick={openOverrideForMe}
                        >
                          Override my location
                        </button>
                      )}
                      {!isOrgEntry && (isOrganizer || isMe) && (
                        <button
                          type="button"
                          className="vm-dropdown-item vm-dropdown-danger"
                          role="menuitem"
                          onClick={async () => {
                            setOpenRowMenuId(null);
                            await onRemoveParticipant(p._id);
                            showToast(isMe ? 'Left event' : 'Participant removed');
                          }}
                        >
                          {isMe ? 'Leave event' : 'Remove'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Add Friend Modal */}
      <Modal
        isOpen={friendModalOpen}
        onClose={() => setFriendModalOpen(false)}
        title="Add friend"
      >
        <ErrorBanner error={modalError} onDismiss={() => setModalError('')} />
        <Input
          id="filter-friends-input"
          label="Search your friends"
          type="text"
          placeholder="Type a name or email..."
          value={friendFilter}
          onChange={(e) => setFriendFilter(e.target.value)}
        />
        {availableFriends.length === 0 ? (
          <p className="vm-help">
            {friends.length === 0
              ? 'You have not added any friends yet. Add friends in the Friends tab or add a guest.'
              : 'No matching friends left to add.'}
          </p>
        ) : (
          <ul className="vm-friend-pick-list">
            {availableFriends.map((f, idx) => (
              <li key={f._id} className="vm-friend-pick-row">
                <div className="vm-row-left">
                  <Avatar name={f.name} colorIndex={idx} size="sm" />
                  <div>
                    <div className="vm-row-title">{f.name}</div>
                    <div className="vm-help">{f.email}</div>
                  </div>
                </div>
                <Button
                  variant="primary"
                  size="md"
                  loading={busy}
                  onClick={() => handlePickFriend(f._id)}
                >
                  Add
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Modal>

      {/* Add Guest Modal */}
      <Modal
        isOpen={guestModalOpen}
        onClose={() => setGuestModalOpen(false)}
        title="Add guest"
      >
        <ErrorBanner error={modalError} onDismiss={() => setModalError('')} />
        <form onSubmit={handleGuestSubmit}>
          <Input
            id="guest-name-input"
            label="Guest name"
            type="text"
            maxLength={40}
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            required
          />
          <AddressInput
            id="guest-address-input"
            label="Guest starting address"
            onSelect={setGuestPlace}
            required
          />
          <InterestPicker
            selected={guestInterests}
            onChange={setGuestInterests}
            label="Guest interests"
          />
          <div className="vm-modal-actions">
            <Button variant="secondary" onClick={() => setGuestModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={busy}>
              Add guest
            </Button>
          </div>
        </form>
      </Modal>

      {/* Override My Location / Interests Modal */}
      <Modal
        isOpen={overrideModalOpen}
        onClose={() => setOverrideModalOpen(false)}
        title="Update your starting point"
      >
        <ErrorBanner error={modalError} onDismiss={() => setModalError('')} />
        <form onSubmit={handleOverrideSubmit}>
          <AddressInput
            id="override-address-input"
            label="Starting location for this event"
            initialAddress={myParticipant?.addressText || ''}
            initialLocation={myParticipant?.location || null}
            onSelect={setOverridePlace}
          />
          <InterestPicker
            selected={overrideInterests}
            onChange={setOverrideInterests}
            label="Interests for this event"
          />
          <div className="vm-modal-actions">
            <Button variant="secondary" onClick={() => setOverrideModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={busy}>
              Save changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
