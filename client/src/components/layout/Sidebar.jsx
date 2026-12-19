import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Primary navigation">
      <div className="sidebar-brand">
        <span className="brand-dot" aria-hidden="true" />
        <span>Vibe Match</span>
      </div>

      <nav className="sidebar-nav">
        <NavLink
          to="/"
          end
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          onClick={onClose}
        >
          Dashboard
        </NavLink>
        <NavLink
          to="/friends"
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          onClick={onClose}
        >
          Friends
        </NavLink>
        <NavLink
          to="/profile"
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          onClick={onClose}
        >
          Profile
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <div className="help-text" style={{ padding: '0 6px' }}>
          Signed in as <strong>{user?.name}</strong>
        </div>
        <button type="button" className="btn btn-secondary" onClick={logout}>
          Logout
        </button>
      </div>
    </aside>
  );
}
