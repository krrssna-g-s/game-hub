import React from 'react';
import { findProfileAvatarById } from '../../data/profileAvatars';

/**
 * Circular player portrait renderer supporting:
 * 1. Custom uploaded/camera selfie (`avatarUrl` compressed JPEG data URI)
 * 2. Peacock / Paramount+ style illustrated character preset (`avatar` preset id)
 * 3. Graceful emoji or monogram fallback
 */
export interface PlayerAvatarProps {
  name: string;
  avatar?: string;
  avatarUrl?: string;
  size?: number;
  highlighted?: boolean;
  className?: string;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  name,
  avatar,
  avatarUrl,
  size = 36,
  highlighted = false,
  className = ''
}) => {
  const preset = findProfileAvatarById(avatar);
  const resolvedSrc = avatarUrl || preset?.imageUrl || '';

  return (
    <span
      className={`wooplio-avatar ${highlighted ? 'is-highlighted' : ''} ${className}`.trim()}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.52) }}
      aria-label={`${name} avatar`}
    >
      {resolvedSrc ? (
        <img
          src={resolvedSrc}
          alt={name}
          className="wooplio-avatar__img"
          loading="lazy"
          draggable={false}
        />
      ) : (
        <span aria-hidden="true">{avatar || name.slice(0, 1).toUpperCase()}</span>
      )}
    </span>
  );
};
