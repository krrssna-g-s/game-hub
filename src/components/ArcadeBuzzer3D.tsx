import { useState } from 'react';

export type Buzzer3DVariant =
  | 'locked'
  | 'armed'
  | 'winner'
  | 'runnerup'
  | 'penalty'
  | 'fakeout';

interface Props {
  id?: string;
  variant: Buzzer3DVariant;
  headline: string;
  sublabel?: string;
  ledReadout?: string;
  size?: 'large' | 'compact';
  disabled?: boolean;
  onPress: () => void;
}

export function ArcadeBuzzer3D({
  id = 'arcade-3d-buzzer',
  variant,
  headline,
  sublabel,
  ledReadout,
  size = 'large',
  disabled = false,
  onPress
}: Props) {
  const [pressed, setPressed] = useState(false);

  const handlePointerDown = () => {
    if (disabled) return;
    setPressed(true);
    onPress();
  };

  const releasePress = () => {
    if (pressed) setPressed(false);
  };

  return (
    <div className={`buzzer-3d-unit ${size === 'compact' ? 'is-compact' : ''}`}>
      <div className={`buzzer-3d-housing state-${variant}`}>
        {/* 4 Brushed Metal Corner Rivet Screws */}
        <span className="buzzer-screw tl" aria-hidden="true" />
        <span className="buzzer-screw tr" aria-hidden="true" />
        <span className="buzzer-screw bl" aria-hidden="true" />
        <span className="buzzer-screw br" aria-hidden="true" />

        {/* Recessed Illuminated LED Halo Collar */}
        <div className={`buzzer-3d-collar state-${variant}`}>
          <button
            id={id}
            type="button"
            disabled={disabled}
            aria-label={sublabel ? `${headline} — ${sublabel}` : headline}
            className={`buzzer-3d-dome state-${variant} ${pressed ? 'is-pressed' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerUp={releasePress}
            onPointerLeave={releasePress}
            onPointerCancel={releasePress}
            onKeyDown={(e) => {
              if (e.repeat) return;
              if ((e.key === ' ' || e.key === 'Enter') && !disabled) {
                e.preventDefault();
                setPressed(true);
                onPress();
              }
            }}
            onKeyUp={releasePress}
          >
            <span className="buzzer-dome-shine" aria-hidden="true" />
            <span className="buzzer-dome-content">
              <span className="buzzer-dome-headline">{headline}</span>
              {sublabel && <span className="buzzer-dome-sublabel">{sublabel}</span>}
            </span>
          </button>
        </div>

        {/* Built-in Digital Millisecond LED Strip on Base */}
        {ledReadout && (
          <div className={`buzzer-led-strip state-${variant}`}>
            <span className="buzzer-led-dot" aria-hidden="true" />
            <span>{ledReadout}</span>
          </div>
        )}
      </div>
    </div>
  );
}
