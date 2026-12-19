import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutGrid, Users, UserRound, LogOut, PanelLeftClose } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Avatar, RoutesMark } from '../ui';

const NAV_ITEMS = [
  { to: '/app', label: 'Dashboard', icon: LayoutGrid, end: true },
  { to: '/app/friends', label: 'Friends', icon: Users, end: false },
  { to: '/app/profile', label: 'Profile', icon: UserRound, end: false },
];

export default function Sidebar({ onHide }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <aside className="vm-sidebar" aria-label="Primary navigation">
      <div className="vm-sidebar-top">
        <NavLink to="/" className="vm-sidebar-brand">
          <RoutesMark size={26} />
          <span className="vm-wordmark">Vibe Match</span>
        </NavLink>
        {onHide && (
          <button
            type="button"
            className="vm-icon-btn vm-sidebar-collapse-btn"
            onClick={onHide}
            title="Hide navigation sidebar"
            aria-label="Hide navigation sidebar"
          >
            <PanelLeftClose size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      <nav className="vm-sidebar-nav">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={label}
            className={({ isActive }) => `vm-nav-link ${isActive ? 'is-active' : ''}`}
          >
            <Icon size={18} aria-hidden="true" />
            <span className="vm-nav-label">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="vm-sidebar-footer">
        <div className="vm-user-chip">
          <Avatar name={user?.name || ''} avatar={user?.avatar} colorIndex={0} size="sm" />
          <div className="vm-user-meta">
            <div className="vm-user-name">{user?.name}</div>
            <div className="vm-user-email">{user?.email}</div>
          </div>
        </div>
        <button
          type="button"
          className="vm-sidebar-logout"
          onClick={handleLogout}
          title="Log out"
        >
          <LogOut size={16} aria-hidden="true" />
          <span className="vm-nav-label">Log out</span>
        </button>
      </div>
    </aside>
  );
}
