// ============================================================
// Multi-Color Flat Vector SVG Clue Resolver
// 1. Custom Cinema Concept SVGs ({{waterfall}}, {{sunglasses_flip}}, etc.)
// 2. Microsoft Fluent Flat Vector SVGs (via Iconify, MIT)
// 3. Deterministic Twemoji SVG fallback for all 3,500+ Unicode emojis
// ============================================================

export interface ClueToken {
  raw: string;
  label: string;
  primaryUrl: string | null;
  fallbackUrl: string | null;
  fallbackEmoji: string;
  isCustom?: boolean;
}

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;
}

// Bespoke multi-color flat vector SVGs for iconic cinema concepts Unicode lacks
export const CUSTOM_CONCEPT_SVGS: Record<string, { dataUri: string; label: string; fallbackEmoji: string }> = {
  waterfall: {
    label: 'Waterfall',
    fallbackEmoji: '🏞️',
    dataUri: svgToDataUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 12 Q6 6 14 8 L26 11 L26 46 L6 46 Z" fill="#546E7A"/>
      <path d="M58 12 Q58 6 50 8 L38 11 L38 46 L58 46 Z" fill="#455A64"/>
      <path d="M23 10 L41 10 L44 45 L20 45 Z" fill="#29B6F6"/>
      <path d="M27 14 Q25 28 24 41" stroke="#B3E5FC" stroke-width="3.2" stroke-linecap="round" fill="none"/>
      <path d="M36 16 Q38 29 39 41" stroke="#E1F5FE" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <path d="M12 43 Q11 31 18 26 Q17 34 21 43 Z" fill="#7CB342"/>
      <path d="M52 43 Q53 31 46 26 Q47 34 43 43 Z" fill="#7CB342"/>
      <ellipse cx="32" cy="49" rx="26" ry="10" fill="#039BE5"/>
      <ellipse cx="32" cy="49" rx="19" ry="6" fill="none" stroke="#81D4FA" stroke-width="2.4"/>
      <ellipse cx="32" cy="48" rx="10" ry="3.2" fill="#E1F5FE" opacity="0.85"/>
    </svg>`)
  },
  sunglasses_flip: {
    label: 'Sunglasses Flip',
    fallbackEmoji: '😎',
    dataUri: svgToDataUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 20 A22 22 0 0 1 50 18" fill="none" stroke="#FFB300" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="5 4"/>
      <polygon points="52,19 46,12 44,21" fill="#FFB300"/>
      <g transform="rotate(-14 32 36)">
        <rect x="7" y="27" width="21" height="15" rx="6" fill="#263238" stroke="#ECEFF1" stroke-width="2.5"/>
        <rect x="36" y="27" width="21" height="15" rx="6" fill="#263238" stroke="#ECEFF1" stroke-width="2.5"/>
        <path d="M28 32 Q32 29 36 32" stroke="#ECEFF1" stroke-width="3" fill="none"/>
        <path d="M12 31 L19 31 L14 38" stroke="#4FC3F7" stroke-width="2.4" stroke-linecap="round" fill="none" opacity="0.9"/>
        <path d="M41 31 L48 31 L43 38" stroke="#4FC3F7" stroke-width="2.4" stroke-linecap="round" fill="none" opacity="0.9"/>
      </g>
      <path d="M51 44 L53 49 L58 51 L53 53 L51 58 L49 53 L44 51 L49 49 Z" fill="#FFD54F"/>
    </svg>`)
  },
  gold_mine: {
    label: 'Gold Mine',
    fallbackEmoji: '⛏️',
    dataUri: svgToDataUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 52 L20 18 Q32 10 44 18 L58 52 Z" fill="#5D4037"/>
      <path d="M18 52 L24 30 Q32 24 40 30 L46 52 Z" fill="#263238"/>
      <rect x="20" y="28" width="4" height="24" fill="#8D6E63"/>
      <rect x="40" y="28" width="4" height="24" fill="#8D6E63"/>
      <rect x="18" y="26" width="28" height="5" rx="2" fill="#A1887F"/>
      <polygon points="24,49 28,39 36,39 40,49" fill="#FFB300"/>
      <polygon points="27,45 31,37 35,45" fill="#FFD54F"/>
      <circle cx="32" cy="18" r="3" fill="#FFCA28"/>
      <path d="M48 14 L50 18 L54 20 L50 22 L48 26 L46 22 L42 20 L46 18 Z" fill="#FFE082"/>
    </svg>`)
  },
  sandalwood_axe: {
    label: 'Sandalwood Axe',
    fallbackEmoji: '🪓',
    dataUri: svgToDataUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="42" width="48" height="12" rx="6" fill="#B71C1C"/>
      <ellipse cx="14" cy="48" rx="4" ry="6" fill="#E57373"/>
      <path d="M22 45 L46 45 M26 50 L48 50" stroke="#7F0000" stroke-width="2" stroke-linecap="round"/>
      <g transform="rotate(-32 34 26)">
        <rect x="30" y="10" width="6" height="36" rx="3" fill="#D7A86E"/>
        <path d="M35 12 C46 10 52 16 50 25 C44 26 39 24 35 22 Z" fill="#CFD8DC"/>
        <path d="M47 14 C50 17 51 21 49 25" stroke="#ECEFF1" stroke-width="2.5" fill="none"/>
      </g>
    </svg>`)
  },
  auto_rickshaw: {
    label: 'Auto Rickshaw',
    fallbackEmoji: '🛺',
    dataUri: svgToDataUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 30 Q14 14 28 14 L46 14 Q52 14 52 24 L52 44 L10 44 L10 34 Z" fill="#FFC107"/>
      <path d="M13 26 Q15 14 28 14 L46 14 Q52 14 52 22 L52 26 Z" fill="#212121"/>
      <rect x="28" y="18" width="18" height="12" rx="3" fill="#81D4FA"/>
      <rect x="14" y="20" width="11" height="10" rx="2" fill="#B3E5FC"/>
      <rect x="10" y="34" width="42" height="10" rx="2" fill="#2E7D32"/>
      <circle cx="14" cy="36" r="3" fill="#FFF59D"/>
      <circle cx="19" cy="48" r="7" fill="#263238" stroke="#CFD8DC" stroke-width="2.5"/>
      <circle cx="45" cy="48" r="7" fill="#263238" stroke="#CFD8DC" stroke-width="2.5"/>
    </svg>`)
  },
  mustard_train: {
    label: 'Mustard Field Train',
    fallbackEmoji: '🚂',
    dataUri: svgToDataUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="42" width="56" height="16" rx="6" fill="#FDD835"/>
      <path d="M6 46 Q20 40 34 46 T60 45 L60 58 L6 58 Z" fill="#FBC02D"/>
      <circle cx="14" cy="49" r="2.2" fill="#7CB342"/>
      <circle cx="28" cy="52" r="2.2" fill="#7CB342"/>
      <circle cx="44" cy="49" r="2.2" fill="#7CB342"/>
      <circle cx="53" cy="53" r="2.2" fill="#7CB342"/>
      <rect x="10" y="22" width="38" height="18" rx="4" fill="#1565C0"/>
      <rect x="44" y="18" width="10" height="22" rx="3" fill="#D32F2F"/>
      <rect x="14" y="26" width="8" height="7" rx="1.5" fill="#FFE082"/>
      <rect x="25" y="26" width="8" height="7" rx="1.5" fill="#FFE082"/>
      <rect x="36" y="26" width="6" height="7" rx="1.5" fill="#FFE082"/>
      <circle cx="18" cy="42" r="4" fill="#37474F"/>
      <circle cx="32" cy="42" r="4" fill="#37474F"/>
      <circle cx="48" cy="42" r="4" fill="#37474F"/>
      <circle cx="49" cy="12" r="3.5" fill="#ECEFF1" opacity="0.85"/>
      <circle cx="43" cy="9" r="4.5" fill="#ECEFF1" opacity="0.7"/>
    </svg>`)
  }
};

// High-frequency cinema & party emojis mapped to Microsoft Fluent Flat SVGs (MIT)
const FLUENT_FLAT_SLUGS: Record<string, string> = {
  '🦁': 'lion',
  '👑': 'crown',
  '🤖': 'robot',
  '🔥': 'fire',
  '💧': 'droplet',
  '🕺': 'man-dancing',
  '💃': 'woman-dancing',
  '⚔️': 'crossed-swords',
  '⚔': 'crossed-swords',
  '👶': 'baby',
  '🚂': 'locomotive',
  '🌻': 'sunflower',
  '💑': 'couple-with-heart',
  '🏏': 'cricket-game',
  '🌧️': 'cloud-with-rain',
  '🌧': 'cloud-with-rain',
  '🐎': 'horse',
  '🔫': 'water-pistol',
  '👽': 'alien',
  '📻': 'radio',
  '🏑': 'field-hockey',
  '🏆': 'trophy',
  '⭐': 'star',
  '🎨': 'artist-palette',
  '👦': 'boy',
  '👻': 'ghost',
  '🎤': 'microphone',
  '🎧': 'headphone',
  '🚲': 'bicycle',
  '🍬': 'candy',
  '🚀': 'rocket',
  '🏹': 'bow-and-arrow',
  '💌': 'love-letter',
  '❄️': 'snowflake',
  '❄': 'snowflake',
  '🏰': 'castle',
  '🎶': 'musical-notes',
  '🎩': 'top-hat',
  '💍': 'ring',
  '🦅': 'eagle',
  '☕': 'hot-beverage',
  '🍫': 'chocolate-bar',
  '🐅': 'tiger',
  '⛵': 'sailboat',
  '🚚': 'delivery-truck',
  '🌙': 'crescent-moon',
  '✈️': 'airplane',
  '✈': 'airplane',
  '💡': 'light-bulb',
  '🎓': 'graduation-cap',
  '🥊': 'boxing-glove',
  '📷': 'camera',
  '🌹': 'rose',
  '🎸': 'guitar',
  '🚢': 'ship',
  '🧊': 'ice',
  '💔': 'broken-heart',
  '🦖': 't-rex',
  '⚡': 'high-voltage',
  '👓': 'glasses',
  '🦉': 'owl',
  '🐠': 'tropical-fish',
  '🤠': 'cowboy-hat-face',
  '🧸': 'teddy-bear',
  '😎': 'smiling-face-with-sunglasses',
  '🕶️': 'sunglasses',
  '🕶': 'sunglasses',
  '☀️': 'sun',
  '☀': 'sun',
  '🎀': 'ribbon',
  '🦋': 'butterfly',
  '🥇': '1st-place-medal',
  '⛏️': 'pick',
  '⛏': 'pick',
  '🪵': 'wood',
  '🪓': 'axe',
  '🪰': 'fly',
  '❤️': 'red-heart',
  '❤': 'red-heart',
  '🎭': 'performing-arts',
  '📸': 'camera-with-flash',
  '🧠': 'brain',
  '🏀': 'basketball',
  '🚁': 'helicopter',
  '🩺': 'stethoscope',
  '🗼': 'tokyo-tower',
  '📅': 'calendar',
  '🕵️': 'detective',
  '🕵': 'detective',
  '🐒': 'monkey',
  '💎': 'gem-stone',
  '⚖️': 'balance-scale',
  '⚖': 'balance-scale',
  '🐗': 'boar',
  '🌳': 'deciduous-tree'
};

/**
 * Converts any Unicode emoji string to its Twemoji SVG codepoint URL.
 * Works deterministically for all 3,500+ Unicode emojis (~1.2 KB SVG each).
 */
export function getTwemojiSvgUrl(emoji: string): string | null {
  const trimmed = emoji.trim();
  if (!trimmed) return null;
  const codepoints: string[] = [];
  const hasZwj = trimmed.includes('\u200d');
  for (const ch of trimmed) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    // Twemoji omits fe0f unless part of a ZWJ sequence
    if (cp === 0xfe0f && !hasZwj) continue;
    codepoints.push(cp.toString(16));
  }
  if (codepoints.length === 0) return null;
  return `https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/svg/${codepoints.join('-')}.svg`;
}

export function getFluentFlatSvgUrl(emoji: string): string | null {
  const slug = FLUENT_FLAT_SLUGS[emoji.trim()];
  if (!slug) return null;
  return `https://api.iconify.design/fluent-emoji-flat/${slug}.svg`;
}

/**
 * Parses an icon puzzle prompt (supports both `{{concept}}` custom SVGs and standard emojis)
 * into structured multi-color vector clue tiles.
 */
export function parseClueTokens(prompt: string): ClueToken[] {
  const rawParts = String(prompt || '')
    .split(/\s*\+\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  return rawParts.map((part) => {
    const customMatch = part.match(/^\{\{\s*([a-z0-9_]+)\s*\}\}$/i);
    if (customMatch) {
      const key = customMatch[1].toLowerCase();
      const spec = CUSTOM_CONCEPT_SVGS[key];
      if (spec) {
        return {
          raw: part,
          label: spec.label,
          primaryUrl: spec.dataUri,
          fallbackUrl: getTwemojiSvgUrl(spec.fallbackEmoji),
          fallbackEmoji: spec.fallbackEmoji,
          isCustom: true
        };
      }
    }

    const fluentUrl = getFluentFlatSvgUrl(part);
    const twemojiUrl = getTwemojiSvgUrl(part);
    return {
      raw: part,
      label: part,
      primaryUrl: fluentUrl || twemojiUrl,
      fallbackUrl: fluentUrl ? twemojiUrl : null,
      fallbackEmoji: part,
      isCustom: false
    };
  });
}
