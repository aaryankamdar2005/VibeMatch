import { INTEREST_OPTIONS } from '../constants/interests';

export default function InterestPicker({
  selected = [],
  onChange,
  max = 8,
  label = 'Interests',
}) {
  const atLimit = selected.length >= max;

  function toggleInterest(key) {
    if (selected.includes(key)) {
      onChange(selected.filter((item) => item !== key));
      return;
    }
    if (atLimit) return;
    onChange([...selected, key]);
  }

  return (
    <div className="form-field">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{label}</span>
        <span className="help-text">
          {selected.length} / {max} selected
        </span>
      </div>

      <div className="interest-grid" role="group" aria-label={label}>
        {INTEREST_OPTIONS.map((option) => {
          const isSelected = selected.includes(option.key);
          return (
            <button
              key={option.key}
              type="button"
              className={`interest-chip ${isSelected ? 'selected' : ''}`}
              aria-pressed={isSelected}
              disabled={!isSelected && atLimit}
              onClick={() => toggleInterest(option.key)}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
