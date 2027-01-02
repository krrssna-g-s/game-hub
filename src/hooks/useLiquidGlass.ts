import { useEffect, useState } from 'react';

/**
 * Accessibility & capability hook for Apple Two-Layer Liquid Glass surfaces.
 *
 * Honors `prefers-reduced-transparency`, `prefers-reduced-motion`, and
 * `prefers-contrast: more` so floating Clear Liquid Glass chrome automatically
 * adapts to solid high-contrast surfaces when required by OS/TV accessibility
 * settings (Apple HIG `liquid-glass.md` Review Checklist #5).
 */
export interface LiquidGlassCapabilities {
  reducedTransparency: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  enableGlass: boolean;
}

export function useLiquidGlass(): LiquidGlassCapabilities {
  const [caps, setCaps] = useState<LiquidGlassCapabilities>(() => readCapabilities());

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mqs = [
      window.matchMedia('(prefers-reduced-transparency: reduce)'),
      window.matchMedia('(prefers-reduced-motion: reduce)'),
      window.matchMedia('(prefers-contrast: more)')
    ];
    const onChange = () => setCaps(readCapabilities());
    mqs.forEach((mq) => mq.addEventListener?.('change', onChange));
    return () => {
      mqs.forEach((mq) => mq.removeEventListener?.('change', onChange));
    };
  }, []);

  return caps;
}

function readCapabilities(): LiquidGlassCapabilities {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return { reducedTransparency: false, reducedMotion: false, highContrast: false, enableGlass: true };
  }
  const reducedTransparency = window.matchMedia('(prefers-reduced-transparency: reduce)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const highContrast = window.matchMedia('(prefers-contrast: more)').matches;
  return {
    reducedTransparency,
    reducedMotion,
    highContrast,
    enableGlass: !reducedTransparency && !highContrast
  };
}
