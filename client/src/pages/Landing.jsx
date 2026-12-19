import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Eye, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROUTE_COLORS } from '../constants/interests';
import { Button, RoutesMark } from '../components/ui';
import HeroRoutes from '../components/HeroRoutes';

export default function Landing() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="vm-landing">
      <a href="#landing-main" className="vm-skip-link">
        Skip to content
      </a>

      <header className={`vm-landing-nav ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="vm-landing-container vm-landing-nav-inner">
          <Link to="/" className="vm-landing-brand">
            <RoutesMark size={30} />
            <span className="vm-wordmark">Vibe Match</span>
          </Link>

          <nav className="vm-landing-links" aria-label="Landing navigation">
            <a href="#how-it-works" className="vm-landing-link">
              How it works
            </a>
            {user ? (
              <Link to="/app" className="vm-btn vm-btn-primary vm-btn-md">
                Open dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="vm-landing-link">
                  Log in
                </Link>
                <Link to="/register" className="vm-btn vm-btn-primary vm-btn-md">
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main id="landing-main">
        {/* Hero */}
        <section className="vm-landing-section vm-hero-section">
          <div className="vm-landing-container vm-hero-grid">
            <div className="vm-hero-copy">
              <h1 className="vm-hero-title">Meet where it&apos;s fair for everyone.</h1>
              <p className="vm-hero-sub">
                Add your friends and Vibe Match finds places that are close to all of you and match
                what you all like.
              </p>
              <div className="vm-hero-actions">
                <Link
                  to={user ? '/app' : '/register'}
                  className="vm-btn vm-btn-primary vm-btn-lg"
                >
                  {user ? 'Open dashboard' : 'Create free account'}
                </Link>
                <a href="#how-it-works" className="vm-btn vm-btn-secondary vm-btn-lg">
                  See how it works
                </a>
              </div>
              <p className="vm-help" style={{ marginTop: 'var(--space-3)' }}>
                Free to use. No card needed.
              </p>
            </div>

            <HeroRoutes />
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="vm-landing-section vm-landing-surface">
          <div className="vm-landing-container">
            <h2 className="vm-section-heading">How it works</h2>
            <ol className="vm-steps-track">
              <li className="vm-step-item">
                <span className="vm-step-num" style={{ backgroundColor: ROUTE_COLORS[0] }}>
                  1
                </span>
                <h3>Add the people</h3>
                <p>
                  Pick friends from your list or add a guest with just a name and address. Everyone
                  starts from their saved location.
                </p>
              </li>
              <li className="vm-step-item">
                <span className="vm-step-num" style={{ backgroundColor: ROUTE_COLORS[1] }}>
                  2
                </span>
                <h3>Find a place</h3>
                <p>
                  One click. Vibe Match checks real travel times and what each person likes, then
                  compares the options.
                </p>
              </li>
              <li className="vm-step-item">
                <span className="vm-step-num" style={{ backgroundColor: 'var(--meet)', color: 'var(--meet-ink)' }}>
                  3
                </span>
                <h3>Pick together</h3>
                <p>
                  See the best match on the map with the reasons behind it, plus a few alternatives.
                </p>
              </li>
            </ol>
          </div>
        </section>

        {/* Why it's fair + Product preview */}
        <section className="vm-landing-section">
          <div className="vm-landing-container vm-fair-grid">
            <div>
              <h2 className="vm-section-heading">No one gets the long trip.</h2>
              <ul className="vm-fair-list">
                <li>
                  <Clock size={20} className="vm-fair-icon" aria-hidden="true" />
                  <div>
                    <strong>Travel time, not straight-line distance.</strong> We compare how long
                    each person actually takes to get there.
                  </div>
                </li>
                <li>
                  <Sparkles size={20} className="vm-fair-icon" aria-hidden="true" />
                  <div>
                    <strong>Everyone&apos;s interests count.</strong> A place scores higher when it
                    fits more of the group, not just the organiser.
                  </div>
                </li>
                <li>
                  <Eye size={20} className="vm-fair-icon" aria-hidden="true" />
                  <div>
                    <strong>You can see why.</strong> Every result lists the reasons, so you&apos;re
                    not trusting a black box.
                  </div>
                </li>
              </ul>
            </div>

            <div className="vm-preview-frame" aria-label="Sample preview of the event results view">
              <div className="vm-preview-label">Sample preview</div>
              <div className="vm-preview-map">
                <svg viewBox="0 0 360 190" className="vm-preview-svg" aria-hidden="true">
                  <path d="M56 42 C120 45, 130 92, 184 96" stroke={ROUTE_COLORS[0]} strokeWidth="3" fill="none" strokeDasharray="5 5" />
                  <path d="M300 46 C248 56, 232 90, 184 96" stroke={ROUTE_COLORS[1]} strokeWidth="3" fill="none" strokeDasharray="5 5" />
                  <path d="M72 156 C125 148, 150 112, 184 96" stroke={ROUTE_COLORS[2]} strokeWidth="3" fill="none" strokeDasharray="5 5" />
                  <circle cx="56" cy="42" r="12" fill={ROUTE_COLORS[0]} stroke="var(--surface)" strokeWidth="2" />
                  <circle cx="300" cy="46" r="12" fill={ROUTE_COLORS[1]} stroke="var(--surface)" strokeWidth="2" />
                  <circle cx="72" cy="156" r="12" fill={ROUTE_COLORS[2]} stroke="var(--surface)" strokeWidth="2" />
                  <circle cx="184" cy="96" r="14" fill="var(--meet)" stroke="var(--ink)" strokeWidth="2" />
                </svg>
              </div>
              <div className="vm-preview-result">
                <div className="vm-preview-row-top">
                  <div>
                    <div className="vm-preview-title">Brew &amp; Board</div>
                    <div className="vm-help">22 min for everyone</div>
                  </div>
                  <span className="vm-score-badge">86</span>
                </div>
                <div className="vm-preview-chips">
                  <span className="vm-travel-chip">
                    <span className="vm-route-dot" style={{ backgroundColor: ROUTE_COLORS[0] }} />
                    Asha 20 min
                  </span>
                  <span className="vm-travel-chip">
                    <span className="vm-route-dot" style={{ backgroundColor: ROUTE_COLORS[1] }} />
                    Ravi 22 min
                  </span>
                  <span className="vm-travel-chip">
                    <span className="vm-route-dot" style={{ backgroundColor: ROUTE_COLORS[2] }} />
                    Meera 19 min
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Open data note */}
        <section className="vm-landing-section vm-landing-surface">
          <div className="vm-landing-container vm-open-data">
            <h2 className="vm-section-heading">Built on open map data.</h2>
            <p className="vm-open-data-copy">
              Places come from OpenStreetMap, which is community-maintained. Some places may be
              closed or out of date, so every result links back to the map so you can check before
              you go.
            </p>
          </div>
        </section>

        {/* Final CTA */}
        <section className="vm-cta-band">
          <div className="vm-landing-container vm-cta-inner">
            <h2>Plan your next meetup.</h2>
            <Link to={user ? '/app' : '/register'}>
              <Button variant="secondary" size="lg" className="vm-cta-btn">
                {user ? 'Open dashboard' : 'Create free account'}
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <footer className="vm-landing-footer">
        <div className="vm-landing-container vm-footer-inner">
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="vm-footer-link"
          >
            GitHub
          </a>
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
            className="vm-footer-link"
          >
            Map data © OpenStreetMap contributors
          </a>
        </div>
      </footer>
    </div>
  );
}
