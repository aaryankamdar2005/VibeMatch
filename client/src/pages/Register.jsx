import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button, Input, RoutesMark } from '../components/ui';
import AvatarPicker from '../components/AvatarPicker';
import ErrorBanner from '../components/ErrorBanner';
import HeroRoutes from '../components/HeroRoutes';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (user) {
    return <Navigate to="/app" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Enter your name.';
    if (!email.trim()) nextErrors.email = 'Enter a valid email address.';
    if (password.length < 8) nextErrors.password = 'Password must be at least 8 characters.';
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password, avatar });
      navigate('/app/profile', { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="vm-auth-layout">
      <main className="vm-auth-main">
        <div className="vm-auth-form-wrap">
          <Link to="/" className="vm-auth-brand">
            <RoutesMark size={26} />
            <span className="vm-wordmark">Vibe Match</span>
          </Link>

          <h1 className="vm-auth-title">Create account</h1>
          <p className="vm-help" style={{ marginBottom: 'var(--space-5)' }}>
            Add your home area and interests right after signing up.
          </p>

          <ErrorBanner error={error} onDismiss={() => setError(null)} />

          <form onSubmit={handleSubmit} noValidate>
            <Input
              id="register-name"
              label="Name"
              type="text"
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={fieldErrors.name}
              autoComplete="name"
              required
            />

            <AvatarPicker value={avatar} onChange={setAvatar} label="Pick an avatar" />

            <Input
              id="register-email"
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              autoComplete="email"
              required
            />

            <Input
              id="register-password"
              label="Password"
              type={showPassword ? 'text' : 'password'}
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              helper="At least 8 characters."
              error={fieldErrors.password}
              autoComplete="new-password"
              required
              rightSlot={
                <button
                  type="button"
                  className="vm-input-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              }
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="vm-btn-full"
            >
              Create account
            </Button>
          </form>

          <p className="vm-auth-switch">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </div>
      </main>

      <aside className="vm-auth-map-panel" aria-hidden="true">
        <HeroRoutes staticMode showLabels={false} className="vm-auth-map-bg" />
        <div className="vm-auth-map-scrim" />
        <p className="vm-auth-brand-copy">
          Plan meetups people don&apos;t dread travelling to.
        </p>
      </aside>
    </div>
  );
}
