import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, RotateCcw } from 'lucide-react';
import { PLAN_PRESETS } from '../constants/interests';
import { useToast } from '../context/ToastContext';

const PROFILE_OPTION = {
  id: 'profiles',
  label: 'Use everyone’s profile interests',
  mode: 'profiles',
  interests: [],
};

export default function PlanAssistant({ currentPlan, onApplyPlan, busy }) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  const isCustom =
    currentPlan?.mode === 'custom' &&
    Array.isArray(currentPlan.interests) &&
    currentPlan.interests.length > 0;

  const activeLabel = isCustom
    ? currentPlan.label || currentPlan.interests.join(', ')
    : PROFILE_OPTION.label;

  useEffect(() => {
    if (!open) return undefined;
    function handleOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  async function selectOption(option) {
    setOpen(false);
    if (busy) return;
    if (option.mode === 'profiles') {
      await onApplyPlan({ mode: 'profiles', label: '', interests: [] });
      showToast('Using profile interests');
      return;
    }
    await onApplyPlan({
      mode: 'custom',
      label: option.label,
      interests: option.interests,
    });
    showToast(`Activity set: ${option.label}`);
  }

  return (
    <section className="vm-plan-box" aria-label="Meetup activity">
      <div className="vm-plan-header">
        <div className="vm-plan-title-col">
          <div className="vm-plan-heading">Activity</div>
          <div className="vm-plan-subtitle">Pick what the group wants to do</div>
        </div>
        {isCustom && (
          <button
            type="button"
            className="vm-icon-btn vm-icon-btn-sm"
            title="Reset to profile interests"
            aria-label="Reset to profile interests"
            disabled={busy}
            onClick={() => selectOption(PROFILE_OPTION)}
          >
            <RotateCcw size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="vm-activity-dropdown" ref={wrapRef}>
        <button
          type="button"
          className={`vm-activity-trigger ${open ? 'is-open' : ''}`}
          aria-haspopup="listbox"
          aria-expanded={open}
          disabled={busy}
          onClick={() => setOpen((prev) => !prev)}
        >
          <span className="vm-truncate">{activeLabel}</span>
          <ChevronDown
            size={15}
            className={`vm-activity-chevron ${open ? 'is-open' : ''}`}
            aria-hidden="true"
          />
        </button>

        {open && (
          <ul className="vm-activity-menu" role="listbox" aria-label="Choose meetup activity">
            <li role="option" aria-selected={!isCustom}>
              <button
                type="button"
                className={`vm-activity-option ${!isCustom ? 'is-selected' : ''}`}
                onClick={() => selectOption(PROFILE_OPTION)}
              >
                <span>{PROFILE_OPTION.label}</span>
                {!isCustom && <Check size={14} className="vm-activity-check" aria-hidden="true" />}
              </button>
            </li>
            <li className="vm-activity-sep" aria-hidden="true" />
            {PLAN_PRESETS.map((preset) => {
              const selected = isCustom && currentPlan.label === preset.label;
              return (
                <li key={preset.id} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    className={`vm-activity-option ${selected ? 'is-selected' : ''}`}
                    onClick={() => selectOption({ ...preset, mode: 'custom' })}
                  >
                    <span>{preset.label}</span>
                    {selected && <Check size={14} className="vm-activity-check" aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
