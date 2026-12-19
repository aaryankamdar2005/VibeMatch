import { useEffect, useState } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import MobileTabBar from './MobileTabBar';

const SIDEBAR_STORAGE_KEY = 'vm_sidebar_collapsed';

export default function AppLayout({ breadcrumb, fullBleed = false, children }) {
  const [sidebarHidden, setSidebarHidden] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarHidden));
    } catch {
      // ignore storage errors
    }
  }, [sidebarHidden]);

  const toggleSidebar = () => setSidebarHidden((prev) => !prev);

  return (
    <div className={`vm-shell ${sidebarHidden ? 'is-sidebar-hidden' : ''}`}>
      <a href="#main-content" className="vm-skip-link">
        Skip to content
      </a>
      {!sidebarHidden && <Sidebar onHide={toggleSidebar} />}
      <div className="vm-main-area">
        <Topbar
          breadcrumb={breadcrumb}
          sidebarHidden={sidebarHidden}
          onToggleSidebar={toggleSidebar}
        />
        <main
          id="main-content"
          className={`vm-page-content ${fullBleed ? 'is-full-bleed' : ''}`}
        >
          {fullBleed ? children : <div className="vm-content-container">{children}</div>}
        </main>
      </div>
      <MobileTabBar />
    </div>
  );
}
