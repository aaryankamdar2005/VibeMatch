import { AVATAR_OPTIONS } from '../constants/avatars';

export default function AvatarPicker({ value = '', onChange, label = 'Choose an avatar' }) {
  return (
    <div className="vm-field" style={{ marginBottom: 'var(--space-4)' }}>
      <div className="vm-interest-header">
        <span className="vm-label">{label}</span>
        <span className="vm-help">
          {value ? AVATAR_OPTIONS.find((a) => a.id === value)?.label || 'Selected' : 'Optional'}
        </span>
      </div>
      <div className="vm-avatar-picker-grid" role="radiogroup" aria-label={label}>
        {AVATAR_OPTIONS.map((option) => {
          const selected = value === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={option.label}
              title={option.label}
              className={`vm-avatar-option ${selected ? 'is-selected' : ''}`}
              onClick={() => onChange(option.id)}
            >
              <img
                src={option.dataUri}
                alt=""
                className="vm-avatar-option-svg"
                draggable={false}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
