import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, PanelLeftOpen, UserRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Avatar, RoutesMark } from '../ui';

export default function Topbar({ breadcrumb, sidebarHidden = false, onToggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  function handleLogout() {
    setMenuOpen(false);
    logout();
    navigate('/', { replace: true });
  }

  return (
    <header className="vm-topbar">
      <div className="vm-topbar-left">
        {sidebarHidden && onToggleSidebar && (
          <button
            type="button"
            className="vm-icon-btn vm-topbar-sidebar-toggle"
            onClick={onToggleSidebar}
            title="Show navigation sidebar"
            aria-label="Show navigation sidebar"
          >
            <PanelLeftOpen size={17} aria-hidden="true" />
          </button>
        )}
        <Link to="/app" className="vm-topbar-mobile-brand" aria-label="Vibe Match dashboard">
          <RoutesMark size={24} />
          <span className="vm-wordmark">Vibe Match</span>
        </Link>
        {sidebarHidden && (
          <Link to="/app" className="vm-topbar-desktop-brand" aria-label="Vibe Match dashboard">
            <RoutesMark size={22} />
          </Link>
        )}
        <div className="vm-breadcrumb" aria-label="Breadcrumb">
          <span className="vm-breadcrumb-current">{breadcrumb}</span>
        </div>
      </div>

      <div className="vm-topbar-right" ref={menuRef}>
        <button
          type="button"
          className="vm-avatar-menu-btn"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <Avatar name={user?.name || ''} avatar={user?.avatar} colorIndex={0} size="sm" />
          <ChevronDown size={15} aria-hidden="true" />
        </button>

        {menuOpen && (
          <div className="vm-dropdown-menu" role="menu">
            <div className="vm-dropdown-header">
              <div className="vm-user-name">{user?.name}</div>
              <div className="vm-user-email">{user?.email}</div>
            </div>
            <Link
              to="/app/profile"
              className="vm-dropdown-item"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
            >
              <UserRound size={15} aria-hidden="true" />
              <span>Profile</span>
            </Link>
            <button
              type="button"
              className="vm-dropdown-item vm-dropdown-danger"
              role="menuitem"
              onClick={handleLogout}
            >
              <LogOut size={15} aria-hidden="true" />
              <span>Log out</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
