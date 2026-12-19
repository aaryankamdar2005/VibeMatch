export default function SearchOverlay({ stage, caption, onSkip }) {
  if (!stage || stage === 'idle' || stage === 'done') return null;

  return (
    <div className="search-overlay" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{caption}</span>
      <button type="button" className="btn btn-sm btn-secondary" onClick={onSkip}>
        Skip
      </button>
    </div>
  );
}
