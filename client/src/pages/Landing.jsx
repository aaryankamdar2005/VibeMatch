import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Compass, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { RoutesMark } from '../components/ui';
import HeroRoutes from '../components/HeroRoutes';
import HeroMapBackdrop from '../components/HeroMapBackdrop';

const SAMPLE_TOP_MATCHES = [
  {
    rank: 1,
    name: 'Brew & Board',
    meta: 'Coffee & board games · 19 min max',
    score: 86,
  },
  {
    rank: 2,
    name: 'Kart Arena',
    meta: 'Go-karting · 21 min max',
    score: 79,
  },
  {
    rank: 3,
    name: 'Lakeside Courts',
    meta: 'Turf & sports · 24 min max',
    score: 74,
  },
];

export default function Landing() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 12);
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
        <div className="vm-landing-nav-inner">
          <Link to="/" className="vm-landing-brand">
            <RoutesMark size={24} />
            <span className="vm-wordmark">Vibe Match</span>
          </Link>

          <nav className="vm-landing-links" aria-label="Landing navigation">
            <a href="#how-it-works" className="vm-landing-link">
              How it works
            </a>
            {user ? (
              <Link to="/app" className="vm-btn vm-btn-secondary vm-btn-md">
                Open dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="vm-landing-link">
                  Log in
                </Link>
                <Link to="/register" className="vm-btn vm-btn-secondary vm-btn-md">
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main id="landing-main">
        {/* Earlier 2-Column Hero with Full-Bleed Animated Map Behind It */}
        <section className="vm-hero vm-hero-with-map">
          <HeroMapBackdrop />

          <div className="vm-hero-grid vm-hero-foreground">
            <div className="vm-hero-text">
              <div className="vm-hero-eyebrow vm-hero-glass-pill">
                <span className="vm-meet-dot" aria-hidden="true" />
                <span>Fair meetup planning on OpenStreetMap</span>
              </div>
              <h1 className="vm-hero-h1">Meet where it&apos;s fair for everyone.</h1>
              <p className="vm-hero-sub">
                Add your friends and Vibe Match finds real places that cut down everyone&apos;s
                travel time and fit what the whole group wants to do.
              </p>
              <div className="vm-hero-actions">
                <Link
                  to={user ? '/app' : '/register'}
                  className="vm-btn vm-btn-primary vm-btn-lg"
                >
                  <span>{user ? 'Open dashboard' : 'Create free account'}</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <a href="#how-it-works" className="vm-hero-text-link">
                  See how it works
                </a>
              </div>

              <div className="vm-hero-points">
                <div className="vm-hero-point">
                  <Clock size={14} aria-hidden="true" />
                  <span>Real driving times</span>
                </div>
                <div className="vm-hero-point">
                  <Users size={14} aria-hidden="true" />
                  <span>Up to 8 people</span>
                </div>
                <div className="vm-hero-point">
                  <Compass size={14} aria-hidden="true" />
                  <span>Transparent scores</span>
                </div>
              </div>
            </div>

            <div className="vm-hero-frame" aria-label="Sample meetup preview">
              <div className="vm-hero-frame-bar">
                <div className="vm-hero-frame-title">
                  <span className="vm-frame-dot" aria-hidden="true" />
                  <span>Friday hangout</span>
                  <span className="vm-frame-meta">· 4 people</span>
                </div>
                <span className="vm-sample-pill">Sample</span>
              </div>

              <div className="vm-hero-frame-map">
                <HeroRoutes />
              </div>

              <div className="vm-hero-frame-results">
                {SAMPLE_TOP_MATCHES.map((row, idx) => (
                  <div
                    key={row.rank}
                    className={`vm-sample-row ${idx === 0 ? 'is-top' : ''}`}
                  >
                    <div className="vm-sample-row-left">
                      <span className={`vm-sample-rank ${idx === 0 ? 'is-top' : ''}`}>
                        {row.rank}
                      </span>
                      <div className="vm-sample-text">
                        <div className="vm-sample-name">{row.name}</div>
                        <div className="vm-sample-reason">{row.meta}</div>
                      </div>
                    </div>
                    <div className="vm-sample-score-col">
                      <span className={`vm-sample-score ${idx === 0 ? 'is-top' : ''}`}>
                        {row.score}
                      </span>
                      <span className="vm-sample-score-label">score</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="vm-hero-attrib-row vm-hero-foreground">
            <span className="vm-hero-attribution">
              Map data © OpenStreetMap contributors
            </span>
          </div>
        </section>

        {/* Quiet Sections Below */}
        <section id="how-it-works" className="vm-landing-band">
          <div className="vm-landing-inner">
            <h2 className="vm-section-h2">How it works</h2>
            <ol className="vm-steps-hairline">
              <li className="vm-step-cell">
                <span className="vm-step-num">01</span>
                <h3>Add the people</h3>
                <p>
                  Pick friends from your list or add a guest with just a name and address.
                </p>
              </li>
              <li className="vm-step-cell">
                <span className="vm-step-num">02</span>
                <h3>Find a place</h3>
                <p>
                  One click. Vibe Match checks real travel times and what each person likes.
                </p>
              </li>
              <li className="vm-step-cell">
                <span className="vm-step-num">03</span>
                <h3>Pick together</h3>
                <p>
                  See the best match on the map with the reasons behind it.
                </p>
              </li>
            </ol>
          </div>
        </section>

        <section className="vm-landing-band">
          <div className="vm-landing-inner vm-fair-split">
            <div>
              <h2 className="vm-section-h2">No one gets the long trip.</h2>
              <ul className="vm-fair-points">
                <li>
                  <strong>Travel time, not straight-line distance.</strong> We compare how long
                  each person actually takes to get there.
                </li>
                <li>
                  <strong>Everyone&apos;s interests count.</strong> A place scores higher when it
                  fits more of the group, not just the organiser.
                </li>
                <li>
                  <strong>You can see why.</strong> Every result lists the reasons, so you&apos;re
                  not trusting a black box.
                </li>
              </ul>
            </div>

            <div className="vm-workspace-sample" aria-label="Sample event breakdown">
              <div className="vm-workspace-sample-head">
                <span>Friday dinner</span>
                <span className="vm-sample-pill">Sample</span>
              </div>
              <div className="vm-workspace-sample-rows">
                <div className="vm-ws-row">
                  <span className="vm-sample-ring vm-ring-1">AD</span>
                  <span className="vm-ws-name">Asha</span>
                  <span className="vm-ws-bar">
                    <span style={{ width: '68%', background: 'var(--p-1)' }} />
                  </span>
                  <span className="vm-ws-time vm-tabular">18 min</span>
                </div>
                <div className="vm-ws-row">
                  <span className="vm-sample-ring vm-ring-2">RD</span>
                  <span className="vm-ws-name">Ravi</span>
                  <span className="vm-ws-bar">
                    <span style={{ width: '80%', background: 'var(--p-2)' }} />
                  </span>
                  <span className="vm-ws-time vm-tabular">21 min</span>
                </div>
                <div className="vm-ws-row">
                  <span className="vm-sample-ring vm-ring-3">MD</span>
                  <span className="vm-ws-name">Meera</span>
                  <span className="vm-ws-bar">
                    <span style={{ width: '72%', background: 'var(--p-3)' }} />
                  </span>
                  <span className="vm-ws-time vm-tabular">19 min</span>
                </div>
              </div>
              <div className="vm-workspace-sample-foot">
                <span className="vm-meet-dot" aria-hidden="true" />
                <span>Brew &amp; Board · 3 min spread across group</span>
              </div>
            </div>
          </div>
        </section>

        <section className="vm-landing-band">
          <div className="vm-landing-inner">
            <h2 className="vm-section-h2">Built on open map data.</h2>
            <p className="vm-open-copy">
              Places come from OpenStreetMap, which is community-maintained. Some places may be
              closed or out of date, so every result links back to the map so you can check before
              you go.
            </p>
          </div>
        </section>

        <section className="vm-landing-band">
          <div className="vm-landing-inner">
            <div className="vm-cta-band">
              <h2 className="vm-section-h2" style={{ marginBottom: 0 }}>
                Plan your next meetup.
              </h2>
              <Link
                to={user ? '/app' : '/register'}
                className="vm-btn vm-btn-primary vm-btn-lg"
              >
                {user ? 'Open dashboard' : 'Create free account'}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="vm-landing-footer">
        <div className="vm-landing-inner vm-footer-inner">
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
