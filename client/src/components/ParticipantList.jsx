import { useState } from 'react';
import { PARTICIPANT_COLORS } from '../constants/interests';
import AddressInput from './AddressInput';
import InterestPicker from './InterestPicker';

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || '?';
}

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
  const [selectedFriendId, setSelectedFriendId] = useState('');
  const [showGuestForm, setShowGuestForm] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestPlace, setGuestPlace] = useState(null);
  const [guestInterests, setGuestInterests] = useState(['coffee']);
  const [localError, setLocalError] = useState('');

  const [showOverride, setShowOverride] = useState(false);
  const [overridePlace, setOverridePlace] = useState(null);
  const [overrideInterests, setOverrideInterests] = useState(null);

  const participants = event.participants || [];
  const atCap = participants.length >= 8;

  const participantUserIds = new Set(
    participants.filter((p) => p.user).map((p) => p.user.toString())
  );
  const availableFriends = friends.filter((f) => !participantUserIds.has(f._id));
  const myParticipant = participants.find(
    (p) => p.user && p.user.toString() === currentUserId
  );

  async function handleFriendSubmit(e) {
    e.preventDefault();
    if (!selectedFriendId) return;
    setLocalError('');
    await onAddFriend(selectedFriendId);
    setSelectedFriendId('');
  }

  async function handleGuestSubmit(e) {
    e.preventDefault();
    setLocalError('');
    if (!guestName.trim()) {
      setLocalError('Guest name is required.');
      return;
    }
    if (!guestPlace) {
      setLocalError('Please pick a suggested address for the guest.');
      return;
    }
    await onAddGuest({
      name: guestName.trim(),
      addressText: guestPlace.addressText,
      location: guestPlace.location,
      interests: guestInterests,
    });
    setGuestName('');
    setGuestPlace(null);
    setGuestInterests(['coffee']);
    setShowGuestForm(false);
  }

  async function handleConfirmSubmit(e) {
    e.preventDefault();
    setLocalError('');
    const payload = {};
    if (overridePlace) {
      payload.addressText = overridePlace.addressText;
      payload.location = overridePlace.location;
    }
    if (overrideInterests) {
      payload.interests = overrideInterests;
    }
    await onConfirmMe(payload);
    setShowOverride(false);
    setOverridePlace(null);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem' }}>
          Participants ({participants.length}/8)
        </h2>
      </div>

      {localError && <div className="error-banner">{localError}</div>}

      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {participants.map((p, idx) => {
          const color = PARTICIPANT_COLORS[idx % PARTICIPANT_COLORS.length];
          const isMe = p.user && p.user.toString() === currentUserId;
          const isOrgEntry = p.user && p.user.toString() === event.organizer.toString();
          const hasLocation = Boolean(p.location?.coordinates?.length === 2);

          return (
            <li
              key={p._id}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '10px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    className="participant-marker-badge"
                    style={{ background: color, width: 26, height: 26, fontSize: '0.72rem' }}
                    aria-hidden="true"
                  >
                    {getInitials(p.name)}
                  </span>
                  <span style={{ fontWeight: 600 }}>
                    {p.name}
                    {isMe ? ' (You)' : ''}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {!p.user && <span className="badge">guest</span>}
                  <span className={`badge ${p.status === 'confirmed' ? 'badge-success' : 'badge-warning'}`}>
                    {p.status}
                  </span>
                  {!isOrgEntry && (isOrganizer || isMe) && (
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => onRemoveParticipant(p._id)}
                      disabled={busy}
                    >
                      {isMe ? 'Leave' : 'Remove'}
                    </button>
                  )}
                </div>
              </div>

              <div className="help-text">
                {p.status === 'invited'
                  ? 'Location hidden until confirmed'
                  : hasLocation
                    ? p.addressText || 'Location set'
                    : 'No location set yet'}
              </div>

              {p.interests?.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {p.interests.map((interest) => (
                    <span key={interest} className="badge">
                      {interest.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {myParticipant && (
        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          {myParticipant.status === 'invited' && !showOverride && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onConfirmMe({})}
                disabled={busy}
              >
                Confirm with saved home
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setOverrideInterests(myParticipant.interests || []);
                  setShowOverride(true);
                }}
              >
                Confirm with custom location
              </button>
            </div>
          )}

          {myParticipant.status === 'confirmed' && !showOverride && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setOverrideInterests(myParticipant.interests || []);
                setShowOverride(true);
              }}
            >
              Override my location / interests for this event
            </button>
          )}

          {showOverride && (
            <form onSubmit={handleConfirmSubmit} className="card" style={{ padding: 12, marginTop: 8 }}>
              <AddressInput
                id="override-address"
                label="My starting location for this event"
                initialAddress={myParticipant.addressText || ''}
                initialLocation={myParticipant.location || null}
                onSelect={setOverridePlace}
              />
              <InterestPicker
                selected={overrideInterests || []}
                onChange={setOverrideInterests}
                label="My interests for this event"
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                  Save & Confirm
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowOverride(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {isOrganizer && (
        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {atCap && (
            <div className="help-text">Maximum of 8 participants reached.</div>
          )}

          <form onSubmit={handleFriendSubmit} style={{ display: 'flex', gap: 8 }}>
            <label htmlFor="add-friend-select" className="sr-only">
              Add a friend
            </label>
            <select
              id="add-friend-select"
              className="input"
              value={selectedFriendId}
              onChange={(e) => setSelectedFriendId(e.target.value)}
              disabled={atCap || availableFriends.length === 0}
            >
              <option value="">
                {availableFriends.length === 0 ? 'No more friends to add' : 'Select a friend...'}
              </option>
              {availableFriends.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.name} ({f.email})
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="btn btn-secondary btn-sm"
              disabled={atCap || !selectedFriendId || busy}
            >
              Add
            </button>
          </form>

          <div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={atCap}
              onClick={() => setShowGuestForm((prev) => !prev)}
            >
              {showGuestForm ? 'Close guest form' : '+ Add guest (no account needed)'}
            </button>
          </div>

          {showGuestForm && (
            <form onSubmit={handleGuestSubmit} className="card" style={{ padding: 12 }}>
              <div className="form-field">
                <label htmlFor="guest-name">Guest name</label>
                <input
                  id="guest-name"
                  type="text"
                  className="input"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  maxLength={40}
                  required
                />
              </div>

              <AddressInput
                id="guest-address"
                label="Guest starting address"
                onSelect={setGuestPlace}
                required
              />

              <InterestPicker
                selected={guestInterests}
                onChange={setGuestInterests}
                label="Guest interests"
              />

              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                Add guest
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
