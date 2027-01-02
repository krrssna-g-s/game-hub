/**
 * Peacock / Paramount+ inspired illustrated circular profile avatars for Wooplio.
 *
 * Each preset provides:
 * - `id`: stable identifier stored in player profile & localStorage
 * - `label`: accessible display name shown below the circular portrait
 * - `fallbackEmoji`: compact emoji fallback for low-bandwidth / Roku clients
 * - `imageUrl`: crisp, self-contained SVG portrait data URI (zero external CDN latency or 429s)
 */

export interface ProfileAvatarPreset {
  id: string;
  label: string;
  fallbackEmoji: string;
  imageUrl: string;
}

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;
}

export const PROFILE_AVATARS: ProfileAvatarPreset[] = [
  {
    id: 'space-explorer',
    label: 'Space Explorer',
    fallbackEmoji: '🚀',
    imageUrl: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <defs>
          <radialGradient id="g1" cx="35%" cy="25%" r="80%">
            <stop offset="0%" stop-color="#3a4c6e"/>
            <stop offset="100%" stop-color="#111622"/>
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#g1)"/>
        <circle cx="24" cy="24" r="2" fill="#e5e9f0" opacity="0.8"/>
        <circle cx="96" cy="30" r="1.5" fill="#e5e9f0" opacity="0.7"/>
        <circle cx="88" cy="18" r="1" fill="#ffffff" opacity="0.9"/>
        <path d="M26 120 C28 94 42 84 60 84 C78 84 92 94 94 120 Z" fill="#d8dde6"/>
        <rect x="48" y="96" width="24" height="14" rx="4" fill="#2a3140"/>
        <circle cx="60" cy="56" r="30" fill="#eef1f6"/>
        <ellipse cx="60" cy="57" rx="22" ry="18" fill="#1b2434"/>
        <path d="M44 48 Q54 41 68 45" stroke="#8fb8e8" stroke-width="3.5" stroke-linecap="round" fill="none" opacity="0.65"/>
        <circle cx="53" cy="58" r="2.6" fill="#ffffff"/>
        <circle cx="67" cy="58" r="2.6" fill="#ffffff"/>
        <path d="M55 66 Q60 70 65 66" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      </svg>
    `)
  },
  {
    id: 'detective',
    label: 'Detective',
    fallbackEmoji: '🕵️',
    imageUrl: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <defs>
          <radialGradient id="g2" cx="40%" cy="25%" r="80%">
            <stop offset="0%" stop-color="#3a3d46"/>
            <stop offset="100%" stop-color="#121318"/>
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#g2)"/>
        <path d="M24 120 C28 92 42 82 60 82 C78 82 92 92 96 120 Z" fill="#262932"/>
        <path d="M46 82 L60 104 L74 82 Z" fill="#e8ecf2"/>
        <path d="M57 88 L63 88 L61 114 L59 114 Z" fill="#181a20"/>
        <circle cx="60" cy="58" r="22" fill="#d9c6b4"/>
        <ellipse cx="60" cy="40" rx="34" ry="7" fill="#1d2028"/>
        <path d="M36 40 C38 22 48 18 60 18 C72 18 82 22 84 40 Z" fill="#272b36"/>
        <rect x="38" y="34" width="44" height="5" fill="#4f5666"/>
        <circle cx="52" cy="58" r="2.5" fill="#181a20"/>
        <circle cx="68" cy="58" r="2.5" fill="#181a20"/>
        <path d="M54 68 Q60 71 66 68" stroke="#3a2f28" stroke-width="2" stroke-linecap="round" fill="none"/>
      </svg>
    `)
  },
  {
    id: 'space-cat',
    label: 'Space Cat',
    fallbackEmoji: '🐱',
    imageUrl: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <defs>
          <radialGradient id="g3" cx="50%" cy="25%" r="80%">
            <stop offset="0%" stop-color="#2e3b52"/>
            <stop offset="100%" stop-color="#0e121b"/>
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#g3)"/>
        <path d="M30 120 C32 95 44 86 60 86 C76 86 88 95 90 120 Z" fill="#cfd6e2"/>
        <polygon points="36,48 42,22 56,38" fill="#525a6b"/>
        <polygon points="84,48 78,22 64,38" fill="#525a6b"/>
        <circle cx="60" cy="60" r="26" fill="#636c7e"/>
        <rect x="36" y="48" width="48" height="17" rx="8.5" fill="#182233" stroke="#b9d7f7" stroke-width="2"/>
        <path d="M44 54 L54 54 M66 54 L76 54" stroke="#dcebfa" stroke-width="2.5" stroke-linecap="round"/>
        <polygon points="60,67 56,72 64,72" fill="#e5d5cf"/>
        <path d="M54 76 Q60 80 66 76" stroke="#e5e9f0" stroke-width="2" stroke-linecap="round" fill="none"/>
      </svg>
    `)
  },
  {
    id: 'retro-robot',
    label: 'Retro Robot',
    fallbackEmoji: '🤖',
    imageUrl: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <defs>
          <radialGradient id="g4" cx="50%" cy="25%" r="80%">
            <stop offset="0%" stop-color="#3c3f4a"/>
            <stop offset="100%" stop-color="#13151b"/>
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#g4)"/>
        <line x1="60" y1="16" x2="60" y2="32" stroke="#c8d0dc" stroke-width="3"/>
        <circle cx="60" cy="14" r="5" fill="#ffffff"/>
        <rect x="32" y="32" width="56" height="46" rx="14" fill="#c7ced9"/>
        <rect x="40" y="42" width="40" height="18" rx="8" fill="#151922"/>
        <circle cx="51" cy="51" r="4.5" fill="#e8eef8"/>
        <circle cx="69" cy="51" r="4.5" fill="#e8eef8"/>
        <rect x="48" y="66" width="24" height="5" rx="2.5" fill="#2a303d"/>
        <path d="M34 120 C36 94 46 86 60 86 C74 86 84 94 86 120 Z" fill="#8f98a8"/>
      </svg>
    `)
  },
  {
    id: 'popcorn',
    label: 'Popcorn',
    fallbackEmoji: '🍿',
    imageUrl: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <defs>
          <radialGradient id="g5" cx="50%" cy="25%" r="80%">
            <stop offset="0%" stop-color="#443c34"/>
            <stop offset="100%" stop-color="#141210"/>
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#g5)"/>
        <circle cx="44" cy="44" r="14" fill="#f5ecd9"/>
        <circle cx="60" cy="36" r="16" fill="#fff8eb"/>
        <circle cx="76" cy="44" r="14" fill="#efe2c6"/>
        <circle cx="52" cy="50" r="13" fill="#fff5df"/>
        <circle cx="69" cy="50" r="13" fill="#f4e8ce"/>
        <polygon points="34,54 86,54 78,112 42,112" fill="#e8ecf2"/>
        <polygon points="46,54 55,54 53,112 47,112" fill="#2d3340"/>
        <polygon points="65,54 74,54 71,112 65,112" fill="#2d3340"/>
        <circle cx="52" cy="76" r="3" fill="#14161c"/>
        <circle cx="68" cy="76" r="3" fill="#14161c"/>
        <path d="M55 85 Q60 90 65 85" stroke="#14161c" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      </svg>
    `)
  },
  {
    id: 'director',
    label: 'Director',
    fallbackEmoji: '🎬',
    imageUrl: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <defs>
          <radialGradient id="g6" cx="40%" cy="25%" r="80%">
            <stop offset="0%" stop-color="#383b45"/>
            <stop offset="100%" stop-color="#111217"/>
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#g6)"/>
        <path d="M24 120 C28 92 42 82 60 82 C78 82 92 92 96 120 Z" fill="#1e222b"/>
        <circle cx="60" cy="56" r="22" fill="#9c7356"/>
        <path d="M36 44 C38 26 52 20 66 24 C78 27 84 34 84 44 Z" fill="#1d2027"/>
        <circle cx="52" cy="55" r="7" fill="none" stroke="#eef1f6" stroke-width="2.4"/>
        <circle cx="68" cy="55" r="7" fill="none" stroke="#eef1f6" stroke-width="2.4"/>
        <line x1="59" y1="55" x2="61" y2="55" stroke="#eef1f6" stroke-width="2.4"/>
        <path d="M54 68 Q60 72 66 68" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      </svg>
    `)
  },
  {
    id: 'singer',
    label: 'Singer',
    fallbackEmoji: '🎤',
    imageUrl: svgDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <defs>
          <radialGradient id="g7" cx="50%" cy="25%" r="80%">
            <stop offset="0%" stop-color="#3f364d"/>
            <stop offset="100%" stop-color="#13101a"/>
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#g7)"/>
        <path d="M26 120 C30 92 42 84 60 84 C78 84 90 92 94 120 Z" fill="#23202d"/>
        <path d="M34 54 C34 28 46 20 60 20 C74 20 86 28 86 54 C86 68 82 78 78 82 L42 82 C38 78 34 68 34 54 Z" fill="#1b1822"/>
        <circle cx="60" cy="54" r="20" fill="#dfc4b2"/>
        <circle cx="53" cy="53" r="2.3" fill="#181820"/>
        <circle cx="67" cy="53" r="2.3" fill="#181820"/>
        <path d="M55 63 Q60 67 65 63" stroke="#6b3e3b" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <rect x="78" y="64" width="12" height="18" rx="6" fill="#d8dde6"/>
        <line x1="84" y1="82" x2="84" y2="104" stroke="#a8b0bf" stroke-width="3"/>
      </svg>
    `)
  }
];

export function findProfileAvatarById(idOrEmoji: string | undefined | null): ProfileAvatarPreset | undefined {
  if (!idOrEmoji) return undefined;
  return PROFILE_AVATARS.find((a) => a.id === idOrEmoji || a.fallbackEmoji === idOrEmoji);
}
