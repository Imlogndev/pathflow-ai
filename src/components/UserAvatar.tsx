import React from 'react';
import type { AccentColor } from '../types';
import { ACCENT_STYLES } from '../utils/styles';
import { isValidAvatarDataUrl } from '../utils/avatarUpload';

interface UserAvatarProps {
  displayName: string;
  avatarColor?: AccentColor;
  avatarUrl?: string;
  /** Tailwind size + rounding + text classes, e.g. "w-8 h-8 rounded-lg text-xs" */
  className?: string;
  /** Optional custom gradient fallback class instead of ACCENT_STYLES[color].dot */
  fallbackBgClass?: string;
  alt?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  displayName,
  avatarColor = 'indigo',
  avatarUrl,
  className = 'w-9 h-9 rounded-xl text-xs',
  fallbackBgClass,
  alt,
}) => {
  const initials = (displayName || 'PF').trim().slice(0, 2).toUpperCase() || 'PF';
  const style = ACCENT_STYLES[avatarColor] || ACCENT_STYLES.indigo;
  const bgClass = fallbackBgClass ?? style.dot;

  if (isValidAvatarDataUrl(avatarUrl)) {
    return (
      <img
        src={avatarUrl}
        alt={alt ?? `Ảnh đại diện của ${displayName}`}
        className={`${className} object-cover shrink-0 bg-zinc-200 dark:bg-zinc-800`}
        decoding="async"
      />
    );
  }

  return (
    <span
      className={`${className} ${bgClass} text-white font-bold inline-flex items-center justify-center shrink-0 select-none`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
};
