import { useMemo, useState } from 'react';
import { updateProfile } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BUDGET_OPTIONS } from '../constants/interests';
import AppLayout from '../components/layout/AppLayout';
import AddressInput from '../components/AddressInput';
import AvatarPicker from '../components/AvatarPicker';
import InterestPicker from '../components/InterestPicker';
import ErrorBanner from '../components/ErrorBanner';
import { Button, Input } from '../components/ui';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  const initialName = user?.name || '';
  const initialAvatar = user?.avatar || '';
  const initialHome =
    user?.home?.location?.coordinates?.length === 2 ? user.home : null;
  const initialInterests = useMemo(() => user?.interests || [], [user?.interests]);
  const initialBudget = user?.budget || 'medium';

  const [name, setName] = useState(initialName);
  const [avatar, setAvatar] = useState(initialAvatar);
  const [home, setHome] = useState(initialHome);
  const [interests, setInterests] = useState(initialInterests);
  const [budget, setBudget] = useState(initialBudget);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const isDirty = useMemo(() => {
    const nameChanged = name.trim() !== initialName.trim();
    const avatarChanged = avatar !== initialAvatar;
    const budgetChanged = budget !== initialBudget;
    const interestsChanged =
      [...interests].sort().join(',') !== [...initialInterests].sort().join(',');
    const homeChanged =
      (home?.addressText || '') !== (initialHome?.addressText || '') ||
      JSON.stringify(home?.location?.coordinates || null) !==
        JSON.stringify(initialHome?.location?.coordinates || null);

    return nameChanged || avatarChanged || budgetChanged || interestsChanged || homeChanged;
  }, [name, avatar, budget, interests, home, initialName, initialAvatar, initialBudget, initialInterests, initialHome]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Display name cannot be empty.');
      return;
    }

    const payload = {
      name: name.trim(),
      avatar,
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
      showToast('Profile saved');
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppLayout breadcrumb="Profile">
      <div className="vm-page-header">
        <h1 className="vm-page-title">Profile</h1>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <form onSubmit={handleSubmit} className="vm-profile-form">
        <section className="vm-profile-section">
          <div className="vm-profile-aside">
            <h2>About you</h2>
            <p className="vm-help">Your name appears on events and friend lists.</p>
          </div>
          <div className="vm-card">
            <Input
              id="profile-name"
              label="Display name"
              type="text"
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <AvatarPicker value={avatar} onChange={setAvatar} label="Avatar" />
          </div>
        </section>

        <section className="vm-profile-section">
          <div className="vm-profile-aside">
            <h2>Home location</h2>
            <p className="vm-help">
              Used as your starting point when you confirm an event. Never shared in your friends
              list.
            </p>
          </div>
          <div className="vm-card">
            <AddressInput
              id="profile-home"
              label="Home neighborhood or street"
              initialAddress={user?.home?.addressText || ''}
              initialLocation={user?.home?.location || null}
              onSelect={(picked) => setHome(picked)}
            />
          </div>
        </section>

        <section className="vm-profile-section">
          <div className="vm-profile-aside">
            <h2>Interests</h2>
            <p className="vm-help">
              Venues are scored higher when they match what you and your friends pick here.
            </p>
          </div>
          <div className="vm-card">
            <InterestPicker
              selected={interests}
              onChange={setInterests}
              label="Meetup interests"
            />
          </div>
        </section>

        <section className="vm-profile-section">
          <div className="vm-profile-aside">
            <h2>Budget</h2>
            <p className="vm-help">Used as a light tie-breaker when OpenStreetMap lists venue type.</p>
          </div>
          <div className="vm-card">
            <div className="vm-field" style={{ marginBottom: 0 }}>
              <span className="vm-label">Preferred budget</span>
              <div className="vm-segmented" role="radiogroup" aria-label="Preferred budget">
                {BUDGET_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={budget === option.value}
                    className={`vm-seg-btn ${budget === option.value ? 'is-active' : ''}`}
                    onClick={() => setBudget(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {isDirty && (
          <div className="vm-sticky-save-bar">
            <span className="vm-help">You have unsaved profile changes.</span>
            <Button type="submit" variant="primary" loading={saving}>
              Save changes
            </Button>
          </div>
        )}
      </form>
    </AppLayout>
  );
}
