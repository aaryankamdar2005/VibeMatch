import { useId } from 'react';
import { AlertCircle } from 'lucide-react';

function FieldShell({ id, label, helper, error, rightSlot = null, children }) {
  const helperId = helper ? `${id}-help` : undefined;
  const errorId = error ? `${id}-err` : undefined;
  const describedBy = [helperId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="vm-field">
      {label && (
        <label htmlFor={id} className="vm-label">
          {label}
        </label>
      )}
      <div className="vm-control-wrap">
        {children(describedBy)}
        {rightSlot}
      </div>
      {helper && (
        <p id={helperId} className="vm-help">
          {helper}
        </p>
      )}
      {error && (
        <p id={errorId} className="vm-field-error" role="alert">
          <AlertCircle size={13} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export function Input({
  id: providedId,
  label,
  helper,
  error,
  rightSlot = null,
  className = '',
  ...rest
}) {
  const autoId = useId();
  const id = providedId || autoId;

  return (
    <FieldShell id={id} label={label} helper={helper} error={error} rightSlot={rightSlot}>
      {(describedBy) => (
        <input
          id={id}
          className={`vm-input ${rightSlot ? 'has-right' : ''} ${error ? 'has-error' : ''} ${className}`.trim()}
          aria-describedby={describedBy}
          aria-invalid={error ? 'true' : undefined}
          {...rest}
        />
      )}
    </FieldShell>
  );
}

export function Select({ id: providedId, label, helper, error, className = '', children, ...rest }) {
  const autoId = useId();
  const id = providedId || autoId;

  return (
    <FieldShell id={id} label={label} helper={helper} error={error}>
      {(describedBy) => (
        <select
          id={id}
          className={`vm-input vm-select ${error ? 'has-error' : ''} ${className}`.trim()}
          aria-describedby={describedBy}
          aria-invalid={error ? 'true' : undefined}
          {...rest}
        >
          {children}
        </select>
      )}
    </FieldShell>
  );
}

export function Textarea({ id: providedId, label, helper, error, className = '', ...rest }) {
  const autoId = useId();
  const id = providedId || autoId;

  return (
    <FieldShell id={id} label={label} helper={helper} error={error}>
      {(describedBy) => (
        <textarea
          id={id}
          className={`vm-input vm-textarea ${error ? 'has-error' : ''} ${className}`.trim()}
          aria-describedby={describedBy}
          aria-invalid={error ? 'true' : undefined}
          {...rest}
        />
      )}
    </FieldShell>
  );
}
