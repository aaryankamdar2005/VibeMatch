import { useState } from 'react';
import { MessageSquare, RotateCcw, Send } from 'lucide-react';
import { sendPlanChat } from '../api/events';
import { PLAN_PRESETS } from '../constants/interests';
import { useToast } from '../context/ToastContext';
import { Button } from './ui';

const INITIAL_MESSAGES = [
  {
    id: 'welcome',
    role: 'assistant',
    text: 'Want to do something specific today instead of using profile interests? Pick a quick plan below or tell me what you feel like doing (e.g. "mystery rooms" or "turf football").',
    suggestedPlan: null,
  },
];

export default function PlanAssistant({ eventId, currentPlan, isOrganizer, onApplyPlan, busy }) {
  const { showToast } = useToast();
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const isCustom =
    currentPlan?.mode === 'custom' &&
    Array.isArray(currentPlan.interests) &&
    currentPlan.interests.length > 0;

  async function applyPlan(planObj, toastLabel) {
    await onApplyPlan(planObj);
    showToast(toastLabel || 'Event plan updated');
  }

  async function handlePresetClick(preset) {
    if (!isOrganizer || busy) return;
    await applyPlan(
      {
        mode: 'custom',
        label: preset.label,
        interests: preset.interests,
      },
      `Plan set: ${preset.label}`
    );
  }

  async function handleSendMessage(textToSend) {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await sendPlanChat(eventId, trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          suggestedPlan: res.suggestedPlan || null,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: err.message || 'Could not process that plan right now.',
          suggestedPlan: null,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    handleSendMessage(input);
  }

  return (
    <section className="vm-plan-box" aria-label="Event activity plan">
      <div className="vm-plan-header">
        <div>
          <div className="vm-plan-heading">Meetup plan</div>
          <div className="vm-help">
            {isCustom
              ? `Custom: ${currentPlan.label || currentPlan.interests.join(', ')}`
              : 'Using everyone’s profile interests'}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-1)', alignItems: 'center' }}>
          {isOrganizer && isCustom && (
            <button
              type="button"
              className="vm-icon-btn"
              title="Switch back to profile interests"
              aria-label="Reset to profile interests"
              disabled={busy}
              onClick={() =>
                applyPlan({ mode: 'profiles', label: '', interests: [] }, 'Using profile interests')
              }
            >
              <RotateCcw size={15} aria-hidden="true" />
            </button>
          )}
          <Button
            variant="secondary"
            size="md"
            icon={<MessageSquare size={15} />}
            onClick={() => setChatOpen((prev) => !prev)}
          >
            {chatOpen ? 'Close planner' : 'Plan chat'}
          </Button>
        </div>
      </div>

      {isOrganizer && (
        <div className="vm-preset-row" aria-label="Pre-suggested meetup plans">
          {PLAN_PRESETS.map((preset) => {
            const active =
              isCustom &&
              currentPlan.label === preset.label;
            return (
              <button
                key={preset.id}
                type="button"
                className={`vm-preset-pill ${active ? 'is-active' : ''}`}
                aria-pressed={active}
                disabled={busy}
                onClick={() => handlePresetClick(preset)}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      )}

      {chatOpen && (
        <div className="vm-plan-chat" aria-label="Plan assistant chatbox">
          <div className="vm-chat-presets">
            {PLAN_PRESETS.slice(0, 4).map((p) => (
              <button
                key={p.id}
                type="button"
                className="vm-chat-suggestion"
                onClick={() => handleSendMessage(p.label)}
                disabled={sending}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="vm-chat-thread" aria-live="polite">
            {messages.map((msg) => (
              <div key={msg.id} className={`vm-chat-bubble is-${msg.role}`}>
                <p style={{ margin: 0 }}>{msg.text}</p>
                {msg.suggestedPlan && isOrganizer && (
                  <div style={{ marginTop: 'var(--space-2)' }}>
                    <Button
                      variant="primary"
                      size="md"
                      loading={busy}
                      onClick={() =>
                        applyPlan(
                          msg.suggestedPlan,
                          msg.suggestedPlan.mode === 'profiles'
                            ? 'Using profile interests'
                            : `Plan set: ${msg.suggestedPlan.label}`
                        )
                      }
                    >
                      Apply plan
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleFormSubmit} className="vm-chat-form">
            <label htmlFor="plan-chat-input" className="sr-only">
              Describe what you want to do
            </label>
            <input
              id="plan-chat-input"
              type="text"
              className="vm-input"
              placeholder="e.g. mystery rooms or turf cricket..."
              maxLength={240}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={sending}
              icon={<Send size={15} />}
              aria-label="Send plan message"
            >
              Send
            </Button>
          </form>
        </div>
      )}
    </section>
  );
}
