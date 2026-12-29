interface Props {
  size?: number;
  className?: string;
}

/**
 * Faithful animated SVG construction of the Wooplio logo:
 * 1. Silver-slate metallic squircle bezel & midnight-navy stage power on
 * 2. Faceted coral "W" arms sweep and lock into place
 * 3. Mint-teal heartbeat pulse wave traces smoothly left-to-right across the W
 * 4. Coral gamepad D-pad pod with "+" cutout pops into the left arm
 * 5. Three 4-pointed sparkles twinkle in sequence + studio sheen sweep
 */
export function WooplioAnimatedLogo({ size = 168, className = '' }: Props) {
  return (
    <svg
      viewBox="0 0 240 240"
      width={size}
      height={size}
      className={`wooplio-anim-svg ${className}`.trim()}
      role="img"
      aria-label="Wooplio Animated Logo"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Metallic outer squircle bezel */}
        <linearGradient id="wl-bezel" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#D7DEE6" />
          <stop offset="48%" stopColor="#A9B4C0" />
          <stop offset="100%" stopColor="#7C8794" />
        </linearGradient>

        {/* Midnight navy inner app icon canvas */}
        <linearGradient id="wl-bg" x1="15%" y1="10%" x2="85%" y2="95%">
          <stop offset="0%" stopColor="#1B2531" />
          <stop offset="55%" stopColor="#111922" />
          <stop offset="100%" stopColor="#0C121A" />
        </linearGradient>

        {/* Faceted Nordic Coral gradients */}
        <linearGradient id="wl-coral-light" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F27658" />
          <stop offset="100%" stopColor="#DC583B" />
        </linearGradient>
        <linearGradient id="wl-coral-deep" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#D8553A" />
          <stop offset="100%" stopColor="#B83D28" />
        </linearGradient>

        {/* Mint-teal pulse wave gradient */}
        <linearGradient id="wl-mint" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#7CD2A8" />
          <stop offset="50%" stopColor="#A5EBC6" />
          <stop offset="100%" stopColor="#89DFB6" />
        </linearGradient>

        {/* Soft drop shadow for layered depth */}
        <filter id="wl-shadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#05080C" floodOpacity="0.55" />
        </filter>

        {/* Inner squircle clip path */}
        <clipPath id="wl-inner-clip">
          <rect x="16" y="16" width="208" height="208" rx="44" ry="44" />
        </clipPath>
      </defs>

      {/* STAGE 1: Metallic Squircle Bezel + Deep Midnight Base */}
      <g className="wl-part-frame">
        <rect x="2" y="2" width="236" height="236" rx="54" ry="54" fill="url(#wl-bezel)" />
        <rect
          x="16"
          y="16"
          width="208"
          height="208"
          rx="44"
          ry="44"
          fill="url(#wl-bg)"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.5"
        />
      </g>

      <g clipPath="url(#wl-inner-clip)" filter="url(#wl-shadow)">
        {/* STAGE 2A: Left Coral Arm of the W */}
        <g className="wl-part-arm-left">
          <path
            d="M 52 72 C 47 72 45 78 48 85 L 82 164 C 86 173 99 173 103 164 L 116 134 L 94 134 L 74 84 C 70 75 62 72 52 72 Z"
            fill="url(#wl-coral-light)"
          />
          <path
            d="M 82 164 C 86 173 99 173 103 164 L 116 134 L 99 134 L 87 159 Z"
            fill="url(#wl-coral-deep)"
            opacity="0.7"
          />
        </g>

        {/* STAGE 2B: Center V-Bridge of the W (Faceted Coral + Mint) */}
        <g className="wl-part-arm-mid">
          <path
            d="M 103 134 L 119 100 C 122 94 128 96 132 103 L 146 134 L 122 134 Z"
            fill="url(#wl-coral-light)"
          />
          <path
            d="M 119 134 L 136 164 C 140 173 153 173 157 164 L 146 134 Z"
            fill="url(#wl-mint)"
          />
        </g>

        {/* STAGE 2C: Right Coral Arm of the W */}
        <g className="wl-part-arm-right">
          <path
            d="M 138 164 C 142 173 155 173 159 164 L 192 85 C 195 78 192 72 184 72 L 176 72 C 168 72 164 76 160 85 L 141 134 L 138 164 Z"
            fill="url(#wl-coral-light)"
          />
          <path
            d="M 177 72 L 184 72 C 192 72 195 78 192 85 L 159 164 C 156 170 150 172 145 170 L 177 72 Z"
            fill="url(#wl-coral-deep)"
            opacity="0.45"
          />
        </g>

        {/* STAGE 3: Mint-Teal Heartbeat Pulse Wave Tracing Across the W */}
        <path
          className="wl-part-pulse"
          d="M 65 122 L 82 152 C 85 157 90 157 93 151 L 110 112 C 114 103 123 103 127 112 L 138 139 L 150 106 C 153 98 160 98 162 107 L 169 136 C 171 143 177 143 180 136 L 188 118 C 191 112 196 113 198 119 L 204 134 C 206 139 210 138 212 133 L 217 124 L 228 124"
          fill="none"
          stroke="url(#wl-mint)"
          strokeWidth="9.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* STAGE 4: Coral Gamepad D-Pad Pod with Dark Navy "+" Cutout */}
        <g className="wl-part-dpad">
          <path
            d="M 86 83 C 68 83 56 95 56 111 C 56 127 68 139 86 139 C 98 139 107 132 114 123 C 118 117 120 108 120 97 C 120 89 114 85 106 85 L 95 85 C 92 84 89 83 86 83 Z"
            fill="url(#wl-coral-light)"
          />
          <path
            d="M 106 85 C 114 85 120 89 120 97 C 120 108 118 117 114 123 C 110 128 104 134 95 137 L 105 85 Z"
            fill="url(#wl-coral-deep)"
            opacity="0.35"
          />
          {/* Crisp dark navy "+" D-pad cross */}
          <rect x="78" y="96" width="11" height="30" rx="3.2" fill="#111922" />
          <rect x="68.5" y="105.5" width="30" height="11" rx="3.2" fill="#111922" />
        </g>

        {/* STAGE 5: Three 4-Pointed Sparkle Stars */}
        <path
          className="wl-sparkle wl-sparkle-1"
          d="M 120 53 Q 120 68 135 68 Q 120 68 120 83 Q 120 68 105 68 Q 120 68 120 53 Z"
          fill="#EC6A4D"
        />
        <path
          className="wl-sparkle wl-sparkle-2"
          d="M 142 74 Q 142 86 154 86 Q 142 86 142 98 Q 142 86 130 86 Q 142 86 142 74 Z"
          fill="#9CE4C1"
        />
        <path
          className="wl-sparkle wl-sparkle-3"
          d="M 194 98 Q 194 106 202 106 Q 194 106 194 114 Q 194 106 186 106 Q 194 106 194 98 Z"
          fill="#EC6A4D"
        />
      </g>
    </svg>
  );
}
