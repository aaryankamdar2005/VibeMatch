import RoutesMark from './RoutesMark';

export default function EmptyState({ title, description, action = null }) {
  return (
    <div className="vm-state-box">
      <RoutesMark size={40} className="vm-state-mark" />
      <h2 className="vm-state-title">{title}</h2>
      <p className="vm-state-desc">{description}</p>
      {action && <div className="vm-state-action">{action}</div>}
    </div>
  );
}
