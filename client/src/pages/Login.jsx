import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button, Input, RoutesMark } from '../components/ui';
import ErrorBanner from '../components/ErrorBanner';
import HeroRoutes from '../components/HeroRoutes';

const DEMO_EMAIL = 'mumbai1@example.com';
const DEMO_PASSWORD = 'DemoPass123!';

export default function Login() {
  const { user, login, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/app';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (user) {
    return <Navigate to={redirectTo} replace />;
  }

  const displayedError = error || sessionNotice || null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    clearSessionNotice();

    const nextErrors = {};
    if (!email.trim()) nextErrors.email = 'Enter your email address.';
    if (!password) nextErrors.password = 'Enter your password.';
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin() {
    setError(null);
    clearSessionNotice();
    setFieldErrors({});
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setSubmitting(true);
    try {
      await login({ email: DEMO_EMAIL, password: DEMO_PASSWORD });
      navigate(redirectTo, { replace: true });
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

          <h1 className="vm-auth-title">Log in</h1>
          <p className="vm-help" style={{ marginBottom: 'var(--space-5)' }}>
            Pick up your meetup plans where you left off.
          </p>

          <ErrorBanner
            error={displayedError}
            onDismiss={() => {
              setError(null);
              clearSessionNotice();
            }}
          />

          <form onSubmit={handleSubmit} noValidate>
            <Input
              id="login-email"
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              autoComplete="email"
              required
            />

            <Input
              id="login-password"
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
              autoComplete="current-password"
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
              Log in
            </Button>
          </form>

          <div className="vm-demo-box" aria-label="Demo account login">
            <div className="vm-demo-box-head">
              <span className="vm-demo-title">Explore with demo data</span>
              <span className="vm-demo-city">Mumbai</span>
            </div>
            <p className="vm-demo-creds vm-tabular">
              <code>{DEMO_EMAIL}</code> · <code>{DEMO_PASSWORD}</code>
            </p>
            <Button
              type="button"
              variant="secondary"
              size="md"
              className="vm-btn-full"
              icon={<Sparkles size={15} />}
              disabled={submitting}
              onClick={handleDemoLogin}
            >
              Sign in as Riyan Demo
            </Button>
          </div>

          <p className="vm-auth-switch">
            New here? <Link to="/register">Create an account</Link>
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
