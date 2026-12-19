import Sidebar from './Sidebar';
import Topbar from './Topbar';
import MobileTabBar from './MobileTabBar';

export default function AppLayout({ breadcrumb, fullBleed = false, children }) {
  return (
    <div className="vm-shell">
      <a href="#main-content" className="vm-skip-link">
        Skip to content
      </a>
      <Sidebar />
      <div className="vm-main-area">
        <Topbar breadcrumb={breadcrumb} />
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
