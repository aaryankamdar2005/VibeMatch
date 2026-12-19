import { AlertCircle, X } from 'lucide-react';

export default function ErrorBanner({ error, onDismiss }) {
  if (!error) return null;

  const message = typeof error === 'string' ? error : error.message;
  const details = typeof error === 'object' && Array.isArray(error.details) ? error.details : null;

  return (
    <div className="vm-banner vm-banner-danger" role="alert">
      <div className="vm-banner-content">
        <AlertCircle size={18} className="vm-banner-icon" aria-hidden="true" />
        <div>
          <div className="vm-banner-msg">{message}</div>
          {details && details.length > 0 && (
            <ul className="vm-banner-details">
              {details.map((d, idx) => (
                <li key={idx}>
                  {d.path ? `${d.path}: ` : ''}
                  {d.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          className="vm-icon-btn"
          onClick={onDismiss}
          aria-label="Dismiss alert"
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
