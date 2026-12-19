import { useCallback, useEffect, useState } from 'react';
import { Trash2, UserPlus } from 'lucide-react';
import { addFriend, listFriends, removeFriend } from '../api/friends';
import { useToast } from '../context/ToastContext';
import AppLayout from '../components/layout/AppLayout';
import ErrorBanner from '../components/ErrorBanner';
import {
  Avatar,
  Button,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  SkeletonRow,
} from '../components/ui';

export default function Friends() {
  const { showToast } = useToast();

  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const loadFriends = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await listFriends();
      setFriends(data.friends || []);
    } catch (err) {
      setLoadError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFriends();
  }, [loadFriends]);

  async function handleAdd(e) {
    e.preventDefault();
    setFormError(null);
    if (!email.trim()) {
      setFormError("Enter your friend's email address.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await addFriend(email.trim());
      setFriends((prev) => [...prev, data.friend]);
      setEmail('');
      showToast('Friend added');
    } catch (err) {
      if (err.status === 404) {
        setFormError('No account with that email. Check the spelling or ask them to sign up.');
      } else {
        setFormError(err);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmRemove() {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await removeFriend(removeTarget._id);
      setFriends((prev) => prev.filter((f) => f._id !== removeTarget._id));
      setRemoveTarget(null);
      showToast('Friend removed');
    } catch (err) {
      setFormError(err);
      setRemoveTarget(null);
    } finally {
      setRemoving(false);
    }
  }

  return (
    <AppLayout breadcrumb="Friends">
      <div className="vm-page-header">
        <h1 className="vm-page-title">Friends</h1>
      </div>

      <section className="vm-card vm-friends-add-card" aria-label="Add a friend">
        <ErrorBanner error={formError} onDismiss={() => setFormError(null)} />
        <form onSubmit={handleAdd} className="vm-inline-form">
          <div style={{ flex: '1 1 260px' }}>
            <Input
              id="friend-email"
              label="Add a friend by email"
              type="email"
              placeholder="friend@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              helper="Friendships are mutual. Exact coordinates stay private until an event is confirmed."
              required
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            icon={<UserPlus size={16} />}
            loading={submitting}
            className="vm-inline-submit"
          >
            Add friend
          </Button>
        </form>
      </section>

      {loading ? (
        <div className="vm-list-panel">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </div>
      ) : loadError ? (
        <ErrorState
          title="Could not load friends"
          message={loadError.message}
          onRetry={loadFriends}
        />
      ) : friends.length === 0 ? (
        <EmptyState
          title="No friends yet"
          description="Add someone by email above, or add guests directly inside an event."
        />
      ) : (
        <ul className="vm-list-panel" aria-label="Your friends">
          {friends.map((friend, idx) => (
            <li key={friend._id} className="vm-list-row">
              <div className="vm-row-left">
                <Avatar name={friend.name} avatar={friend.avatar} colorIndex={idx} />
                <div className="vm-row-meta">
                  <div className="vm-row-title">{friend.name}</div>
                  <div className="vm-help">
                    {friend.email}
                    {friend.addressText ? ` · ${friend.addressText}` : ' · No saved home area'}
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                icon={<Trash2 size={15} />}
                onClick={() => setRemoveTarget(friend)}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      <Modal
        isOpen={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        title="Remove friend"
      >
        <p style={{ marginTop: 0 }}>
          Remove <strong>{removeTarget?.name}</strong> from your friends list? This removes the
          connection for both of you.
        </p>
        <div className="vm-modal-actions">
          <Button variant="secondary" onClick={() => setRemoveTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" loading={removing} onClick={confirmRemove}>
            Remove
          </Button>
        </div>
      </Modal>
    </AppLayout>
  );
}
