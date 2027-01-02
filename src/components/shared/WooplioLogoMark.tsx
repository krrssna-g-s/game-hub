import React from 'react';

/**
 * Canonical Wooplio brand emblem used identically across every TV and Mobile header.
 *
 * Uses the exact `/images/wooplio_logo.jpg` artwork cropped cleanly inside a
 * squircle badge (scaling slightly inside overflow-hidden to hide the legacy
 * outer bezel) so the brand mark is 100% consistent across all 26 screens.
 */
export interface WooplioLogoMarkProps {
  /** Square edge dimension in CSS pixels (default: 32 for mobile, 38 for TV). */
  size?: number;
  className?: string;
}

export const WooplioLogoMark: React.FC<WooplioLogoMarkProps> = ({ size = 32, className = '' }) => {
  const radius = Math.round(size * 0.28);
  return (
    <span
      className={`wooplio-logo-mark ${className}`.trim()}
      style={{
        width: size,
        height: size,
        borderRadius: radius
      }}
      aria-hidden="true"
    >
      <img
        src="/images/wooplio_logo.jpg"
        alt="Wooplio"
        className="wooplio-logo-mark__img"
        draggable={false}
      />
    </span>
  );
};
