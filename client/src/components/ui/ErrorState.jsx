import { AlertCircle } from 'lucide-react';
import Button from './Button';

export default function ErrorState({
  title = 'Something went wrong',
  message = "We couldn't load this right now. Try again in a moment.",
  onRetry = null,
}) {
  return (
    <div className="vm-state-box" role="alert">
      <div className="vm-error-icon" aria-hidden="true">
        <AlertCircle size={24} />
      </div>
      <h2 className="vm-state-title">{title}</h2>
      <p className="vm-state-desc">{message}</p>
      {onRetry && (
        <div className="vm-state-action">
          <Button variant="primary" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}
    </div>
  );
}
