import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="auth-page">
      <div className="card auth-card" style={{ textAlign: 'center' }}>
        <h1>Page not found</h1>
        <p className="help-text">The page you are looking for does not exist.</p>
        <Link to="/" className="btn btn-primary" style={{ marginTop: 12 }}>
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
