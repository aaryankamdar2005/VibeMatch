import { useState } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

export default function AppLayout({ title, fullBleed = false, children }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="app-shell">
      <Sidebar isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="main-area">
        <Topbar title={title} onToggleMenu={() => setMenuOpen((prev) => !prev)} />
        <main className={`page-content ${fullBleed ? 'full-bleed' : ''}`}>
          {children}
        </main>
      </div>
    </div>
  );
}
