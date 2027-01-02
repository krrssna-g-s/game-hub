import React from 'react';
import { useLiquidGlass } from '../../hooks/useLiquidGlass';
import { WooplioLogoMark } from './WooplioLogoMark';

/**
 * Canonical floating Clear Liquid Glass Top Header for ALL Smart TV screens
 * (Web TV, Android TV, Amazon Fire TV).
 *
 * Enforces Apple HIG `liquid-glass.md` & `tvos-design-guidelines`:
 * - Strictly single-line (zero multi-line wrapping, zero overlapping score pills)
 * - Exact WooplioLogoMark on the far left of every TV screen
 * - Displays human-friendly Custom Room Name (e.g. "Friday Movie Night")
 * - Automatically falls back to solid high-contrast surface under
 *   `prefers-reduced-transparency` / `prefers-contrast: more`.
 */
export interface WooplioTVHeaderProps {
  /** Context label shown after Wooplio brand (e.g. "Hollywood Movies · 1 / 10"). */
  subtitle?: string;
  /** Optional center badge (e.g. "Kids & Adults Adaptive"). */
  centerBadge?: React.ReactNode;
  /** Optional navigation tabs (rendered in Lobby). */
  tabs?: React.ReactNode;
  /** Right-side status cluster (Room Name + QR pill, spaced player scores, or timer). */
  rightSlot?: React.ReactNode;
  /** Optional click handler on brand (returns to Lobby). */
  onBrandClick?: () => void;
}

export const WooplioTVHeader: React.FC<WooplioTVHeaderProps> = ({
  subtitle,
  centerBadge,
  tabs,
  rightSlot,
  onBrandClick
}) => {
  const { enableGlass } = useLiquidGlass();
  const glassClass = enableGlass ? 'cg-glass-bar' : 'cg-solid-bar';

  return (
    <header className="cg-tv-header" role="banner">
      <div className={`cg-tv-header__left ${glassClass}`}>
        <button
          type="button"
          className="cg-tv-brand"
          onClick={onBrandClick}
          disabled={!onBrandClick}
          aria-label="Wooplio TV Home"
        >
          <WooplioLogoMark size={34} />
          <span className="cg-tv-brand__name">Wooplio</span>
        </button>

        {tabs && (
          <>
            <span className="cg-divider" aria-hidden="true" />
            <nav className="cg-tv-tabs" aria-label="TV Navigation">
              {tabs}
            </nav>
          </>
        )}

        {!tabs && subtitle && (
          <>
            <span className="cg-divider" aria-hidden="true" />
            <span className="cg-tv-subtitle">{subtitle}</span>
          </>
        )}
      </div>

      {centerBadge && <div className={`cg-tv-header__center ${glassClass}`}>{centerBadge}</div>}

      {rightSlot && <div className="cg-tv-header__right">{rightSlot}</div>}
    </header>
  );
};
