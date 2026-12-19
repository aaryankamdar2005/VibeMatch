import { AVATAR_MAP } from '../../constants/avatars';
import { getRouteColor } from '../../constants/interests';

export function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((part) => part.replace(/[^a-zA-Z0-9]/g, ''))
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || '?'
  );
}

export function Avatar({ name = '', avatar = '', colorIndex = 0, size = 'md', className = '' }) {
  const ringColor = getRouteColor(colorIndex);
  const avatarItem = avatar ? AVATAR_MAP[avatar] : null;

  return (
    <span
      className={`vm-avatar vm-avatar-${size} ${avatarItem ? 'has-artwork' : ''} ${className}`.trim()}
      style={{ borderColor: ringColor }}
      aria-label={name || undefined}
      title={name || undefined}
    >
      {avatarItem ? (
        <img
          src={avatarItem.dataUri}
          alt=""
          className="vm-avatar-svg"
          draggable={false}
        />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}

export function AvatarStack({ participants = [], maxVisible = 4 }) {
  const visible = participants.slice(0, maxVisible);
  const overflow = participants.length - visible.length;

  return (
    <div className="vm-avatar-stack" aria-label={`${participants.length} participants`}>
      {visible.map((p, idx) => (
        <Avatar
          key={p._id || `${p.name}-${idx}`}
          name={p.name}
          avatar={p.avatar}
          colorIndex={idx}
          size="sm"
          className="vm-avatar-stacked"
        />
      ))}
      {overflow > 0 && (
        <span className="vm-avatar vm-avatar-sm vm-avatar-overflow vm-avatar-stacked">
          +{overflow}
        </span>
      )}
    </div>
  );
}
