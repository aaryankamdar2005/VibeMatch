export default function ErrorBanner({ error, onDismiss }) {
  if (!error) return null;

  const message = typeof error === 'string' ? error : error.message;
  const details = typeof error === 'object' && Array.isArray(error.details) ? error.details : null;

  return (
    <div className="error-banner" role="alert">
      <div>
        <strong>{message}</strong>
        {details && details.length > 0 && (
          <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
            {details.map((d, idx) => (
              <li key={idx}>
                {d.path ? `${d.path}: ` : ''}
                {d.message}
              </li>
            ))}
          </ul>
        )}
      </div>
      {onDismiss && (
        <button type="button" className="btn btn-sm btn-secondary" onClick={onDismiss}>
          Dismiss
        </button>
      )}
    </div>
  );
}
