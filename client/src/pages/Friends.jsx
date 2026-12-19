import { useEffect, useState } from 'react';
import { addFriend, listFriends, removeFriend } from '../api/friends';
import AppLayout from '../components/layout/AppLayout';
import ErrorBanner from '../components/ErrorBanner';
import Loader from '../components/Loader';

export default function Friends() {
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    listFriends()
      .then((data) => {
        if (!cancelled) setFriends(data.friends || []);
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
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError('Enter your friend’s email address.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await addFriend(email.trim());
      setFriends((prev) => [...prev, data.friend]);
      setEmail('');
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemove(friendId) {
    setError(null);
    try {
      await removeFriend(friendId);
      setFriends((prev) => prev.filter((f) => f._id !== friendId));
    } catch (err) {
      setError(err);
    }
  }

  return (
    <AppLayout title="Friends">
      <div className="page-header">
        <h1>Friends</h1>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <div className="card" style={{ maxWidth: 640, marginBottom: 20 }}>
        <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Add a friend by email</h2>
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <label htmlFor="friend-email" className="sr-only">
            Friend email
          </label>
          <input
            id="friend-email"
            type="email"
            className="input"
            style={{ flex: '1 1 240px' }}
            placeholder="friend@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Adding...' : 'Add friend'}
          </button>
        </form>
        <p className="help-text" style={{ marginBottom: 0 }}>
          Friendships are mutual. Exact coordinates stay private until a shared event is confirmed.
        </p>
      </div>

      {loading ? (
        <Loader label="Loading friends..." />
      ) : friends.length === 0 ? (
        <div className="card">
          <p className="help-text" style={{ margin: 0 }}>
            No friends yet. Add someone by email above, or invite guests directly on an event page.
          </p>
        </div>
      ) : (
        <div className="grid-cards">
          {friends.map((friend) => (
            <div key={friend._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontWeight: 700 }}>{friend.name}</div>
              <div className="help-text">{friend.email}</div>
              <div className="help-text">
                {friend.addressText ? `Area: ${friend.addressText}` : 'No saved home area yet'}
              </div>
              <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => handleRemove(friend._id)}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
