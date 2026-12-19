import { NavLink } from 'react-router-dom';
import { LayoutGrid, Users, UserRound } from 'lucide-react';

const TABS = [
  { to: '/app', label: 'Dashboard', icon: LayoutGrid, end: true },
  { to: '/app/friends', label: 'Friends', icon: Users, end: false },
  { to: '/app/profile', label: 'Profile', icon: UserRound, end: false },
];

export default function MobileTabBar() {
  return (
    <nav className="vm-mobile-tabs" aria-label="Mobile navigation">
      {TABS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `vm-mobile-tab ${isActive ? 'is-active' : ''}`}
        >
          <Icon size={20} aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
