import { Check } from 'lucide-react';

export default function Chip({ label, icon = null, selected = false, disabled = false, onClick }) {
  return (
    <button
      type="button"
      className={`vm-chip ${selected ? 'is-selected' : ''}`}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
    >
      {icon && (
        <span className="vm-chip-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{label}</span>
      {selected && <Check size={14} className="vm-chip-check" aria-hidden="true" />}
    </button>
  );
}
