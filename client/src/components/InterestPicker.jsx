import {
  BookOpen,
  Coffee,
  Dices,
  Dumbbell,
  Film,
  Flag,
  Gamepad2,
  IceCreamCone,
  KeyRound,
  Palette,
  Sandwich,
  Sparkles,
  Trees,
  Trophy,
  Utensils,
  Wine,
} from 'lucide-react';
import { INTEREST_OPTIONS } from '../constants/interests';
import { Chip } from './ui';

const ICON_MAP = {
  Coffee,
  Utensils,
  Sandwich,
  IceCreamCone,
  Wine,
  Trees,
  Palette,
  BookOpen,
  Film,
  Dices,
  Dumbbell,
  Gamepad2,
  KeyRound,
  Trophy,
  Flag,
};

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
    <div className="vm-field">
      <div className="vm-interest-header">
        <span className="vm-label">{label}</span>
        <span className="vm-help">
          {selected.length} of {max} selected
        </span>
      </div>

      <div className="vm-interest-grid" role="group" aria-label={label}>
        {INTEREST_OPTIONS.map((option) => {
          const isSelected = selected.includes(option.key);
          const IconComponent = ICON_MAP[option.icon] || Sparkles;
          return (
            <Chip
              key={option.key}
              label={option.label}
              icon={<IconComponent size={15} />}
              selected={isSelected}
              disabled={!isSelected && atLimit}
              onClick={() => toggleInterest(option.key)}
            />
          );
        })}
      </div>
    </div>
  );
}
