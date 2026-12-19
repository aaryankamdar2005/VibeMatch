import { useState } from 'react';
import { updateProfile } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { BUDGET_OPTIONS } from '../constants/interests';
import AppLayout from '../components/layout/AppLayout';
import AddressInput from '../components/AddressInput';
import InterestPicker from '../components/InterestPicker';
import ErrorBanner from '../components/ErrorBanner';

export default function Profile() {
  const { user, updateUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [home, setHome] = useState(
    user?.home?.location?.coordinates?.length === 2 ? user.home : null
  );
  const [interests, setInterests] = useState(user?.interests || []);
  const [budget, setBudget] = useState(user?.budget || 'medium');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [savedMsg, setSavedMsg] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSavedMsg('');

    if (!name.trim()) {
      setError('Name cannot be empty.');
      return;
    }

    const payload = {
      name: name.trim(),
      interests,
      budget,
    };

    if (home && home.location && home.addressText) {
      payload.home = home;
    }

    setSaving(true);
    try {
      const data = await updateProfile(payload);
      updateUser(data.user);
      setSavedMsg('Profile saved.');
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppLayout title="Profile">
      <div className="page-header">
        <h1>Your Profile</h1>
      </div>

      <div className="card" style={{ maxWidth: 680 }}>
        <ErrorBanner error={error} onDismiss={() => setError(null)} />
        {savedMsg && <div className="success-banner">{savedMsg}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="profile-name">Display name</label>
            <input
              id="profile-name"
              type="text"
              className="input"
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <AddressInput
            id="profile-home"
            label="Home neighborhood / starting address"
            initialAddress={user?.home?.addressText || ''}
            initialLocation={user?.home?.location || null}
            onSelect={(picked) => setHome(picked)}
          />

          <InterestPicker
            selected={interests}
            onChange={setInterests}
            label="Your meetup interests"
          />

          <div className="form-field">
            <label htmlFor="profile-budget">Preferred budget</label>
            <select
              id="profile-budget"
              className="input"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            >
              {BUDGET_OPTIONS.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      </div>
    </AppLayout>
  );
}
