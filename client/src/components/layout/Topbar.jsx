export default function Topbar({ title, onToggleMenu }) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="menu-btn"
          onClick={onToggleMenu}
          aria-label="Toggle navigation menu"
        >
          Menu
        </button>
        <span style={{ fontWeight: 600 }}>{title}</span>
      </div>
    </header>
  );
}
