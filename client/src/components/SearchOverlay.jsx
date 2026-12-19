import { Button } from './ui';

const STAGE_PROGRESS = {
  participants: 25,
  center: 50,
  candidates: 75,
  sweep: 92,
  done: 100,
};

export default function SearchOverlay({ stage, caption, onSkip }) {
  if (!stage || stage === 'idle' || stage === 'done') return null;

  const percent = STAGE_PROGRESS[stage] || 20;

  return (
    <div className="vm-search-bar-wrap" role="status" aria-live="polite">
      <div className="vm-search-pill">
        <span className="vm-search-caption">{caption}</span>
        <div className="vm-progress-track" aria-hidden="true">
          <div className="vm-progress-fill" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <Button variant="ghost" size="md" className="vm-skip-btn" onClick={onSkip}>
        Skip
      </Button>
    </div>
  );
}
