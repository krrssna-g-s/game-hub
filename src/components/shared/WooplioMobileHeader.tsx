import React from 'react';
import { useLiquidGlass } from '../../hooks/useLiquidGlass';
import { PlayerAvatar } from './PlayerAvatar';
import { WooplioLogoMark } from './WooplioLogoMark';

/**
 * Canonical floating Clear Liquid Glass Top Header for ALL Mobile Controller
 * and Mobile Host Remote screens (iOS, iPadOS, Android, Mobile Web).
 *
 * Guarantees 100% visual consistency across every game pad:
 * - Left: Exact WooplioLogoMark + single-line untruncated title
 * - Right: Compact pill showing either Room Name, Player Avatar + Score,
 *   Countdown Timer, or Host Lobby Exit action
 * - Strictly ZERO generic dice/gamepad/gear icons and ZERO fake bottom tab bars.
 */
export interface WooplioMobileHeaderProps {
  title: string;
  /** Optional status pill next to title (e.g. "Recall", "1/10"). */
  statusTag?: string;
  /** Optional player identity rendered as compact circular portrait + score on right. */
  player?: {
    name: string;
    avatar?: string;
    avatarUrl?: string;
    score: number;
  };
  /** Optional custom right-hand pill (e.g. room name, countdown timer, or Lobby exit). */
  rightSlot?: React.ReactNode;
}

export const WooplioMobileHeader: React.FC<WooplioMobileHeaderProps> = ({
  title,
  statusTag,
  player,
  rightSlot
}) => {
  const { enableGlass } = useLiquidGlass();
  const glassClass = enableGlass ? 'cg-glass-bar' : 'cg-solid-bar';

  return (
    <header className={`cg-mob-header ${glassClass}`} role="banner">
      <div className="cg-mob-header__left">
        <WooplioLogoMark size={30} />
        <span className="cg-mob-header__title">{title}</span>
        {statusTag && <span className="cg-mob-header__tag">{statusTag}</span>}
      </div>

      <div className="cg-mob-header__right">
        {rightSlot}
        {!rightSlot && player && (
          <div className="cg-mob-score-pill" aria-label={`${player.name}, ${player.score} points`}>
            <PlayerAvatar
              name={player.name}
              avatar={player.avatar}
              avatarUrl={player.avatarUrl}
              size={22}
            />
            <span className="cg-tabular">{player.score}</span>
          </div>
        )}
      </div>
    </header>
  );
};
