export const DEFAULT_WALLPAPER = {
  type: 'none', // 'none' | 'preset' | 'custom'
  presetId: null,
  customUrl: '',
  customLibraryId: null,
  opacity: 75, // 10 - 100
  blur: 0, // 0 - 20 px
  dim: 10, // 0 - 70 %
  vignette: 0, // 0 - 80 %
  tint: 0, // 0 - 60 % (theme wash)
  fit: 'cover', // 'cover' | 'contain' | 'tile'
  position: 'center', // 'center' | 'top' | 'bottom' | 'left' | 'right'
  glassCards: true,
  ambientMotion: false,
  autoDayNight: false,
  dayPresetId: 'morning-mist',
  nightPresetId: 'starry-observatory',
  showInFocusEditor: false,
  shuffleMode: false
};

export const WALLPAPER_POSITIONS = [
  { id: 'center', label: 'Center' },
  { id: 'top', label: 'Top' },
  { id: 'bottom', label: 'Bottom' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' }
];

export const WALLPAPER_CATEGORIES = [
  { id: 'all', label: 'All Wallpapers' },
  { id: 'nature', label: 'Nature & Horizons' },
  { id: 'celestial', label: 'Celestial & Night' },
  { id: 'artistic', label: 'Paper & Botanical' },
  { id: 'minimal', label: 'Minimal & Soft' }
];

const svgUri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg.trim())}")`;

export const WALLPAPER_PRESETS = [
  {
    id: 'morning-mist',
    name: 'Morning Mist',
    category: 'nature',
    tone: 'light',
    description: 'Layered mountain ridges resting in quiet amber dawn haze.',
    defaultOpacity: 80,
    backgroundImage: svgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FDF4EB"/>
            <stop offset="55%" stop-color="#F6DFD0"/>
            <stop offset="100%" stop-color="#EAD0C7"/>
          </linearGradient>
          <radialGradient id="sun" cx="72%" cy="24%" r="28%">
            <stop offset="0%" stop-color="#FFF9EB" stop-opacity="0.95"/>
            <stop offset="45%" stop-color="#F9D5B0" stop-opacity="0.5"/>
            <stop offset="100%" stop-color="#F6DFD0" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#sky)"/>
        <rect width="1440" height="900" fill="url(#sun)"/>
        <path d="M0 540 Q240 440 480 510 T960 485 T1440 530 L1440 900 L0 900 Z" fill="#D8B9B8" opacity="0.45"/>
        <path d="M0 620 Q300 520 620 590 T1160 560 T1440 610 L1440 900 L0 900 Z" fill="#BA989B" opacity="0.52"/>
        <path d="M0 720 Q360 640 740 700 T1440 675 L1440 900 L0 900 Z" fill="#8C6D73" opacity="0.55"/>
      </svg>
    `),
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat'
  },
  {
    id: 'ocean-horizon',
    name: 'Ocean Horizon',
    category: 'nature',
    tone: 'light',
    description: 'Tranquil sea-glass waves beneath a soft coastal sky.',
    defaultOpacity: 80,
    backgroundImage: svgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="seaSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#EFF6F8"/>
            <stop offset="60%" stop-color="#D7E9EE"/>
            <stop offset="100%" stop-color="#B9D7E0"/>
          </linearGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#seaSky)"/>
        <circle cx="1060" cy="240" r="95" fill="#FFFDF7" opacity="0.65"/>
        <path d="M0 540 Q360 510 720 540 T1440 530 L1440 900 L0 900 Z" fill="#9BC3CD" opacity="0.45"/>
        <path d="M0 620 Q320 590 680 625 T1440 610 L1440 900 L0 900 Z" fill="#77ABB8" opacity="0.48"/>
        <path d="M0 715 Q400 685 780 720 T1440 700 L1440 900 L0 900 Z" fill="#5A8E9C" opacity="0.52"/>
      </svg>
    `),
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat'
  },
  {
    id: 'sakura-drift',
    name: 'Sakura Drift',
    category: 'nature',
    tone: 'light',
    description: 'Soft cherry blossom silhouettes drifting across pale blush mist.',
    defaultOpacity: 78,
    backgroundImage: svgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="sakuraBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FDF5F7"/>
            <stop offset="50%" stop-color="#F9E7EC"/>
            <stop offset="100%" stop-color="#F2D7DF"/>
          </linearGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#sakuraBg)"/>
        <circle cx="240" cy="180" r="210" fill="#F4C7D4" opacity="0.35"/>
        <circle cx="1220" cy="700" r="260" fill="#EBB8C8" opacity="0.32"/>
        <g fill="#D88A9F" opacity="0.48">
          <ellipse cx="260" cy="240" rx="14" ry="7" transform="rotate(-25 260 240)"/>
          <ellipse cx="420" cy="150" rx="11" ry="5" transform="rotate(35 420 150)"/>
          <ellipse cx="760" cy="260" rx="12" ry="6" transform="rotate(-15 760 260)"/>
          <ellipse cx="1090" cy="180" rx="15" ry="7" transform="rotate(20 1090 180)"/>
          <ellipse cx="1250" cy="340" rx="11" ry="5" transform="rotate(-40 1250 340)"/>
          <ellipse cx="940" cy="540" rx="13" ry="6" transform="rotate(28 940 540)"/>
          <ellipse cx="340" cy="640" rx="14" ry="6" transform="rotate(-22 340 640)"/>
          <ellipse cx="620" cy="760" rx="12" ry="5" transform="rotate(14 620 760)"/>
          <ellipse cx="1140" cy="780" rx="15" ry="7" transform="rotate(-32 1140 780)"/>
        </g>
      </svg>
    `),
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat'
  },
  {
    id: 'golden-hour',
    name: 'Golden Hour',
    category: 'nature',
    tone: 'light',
    description: 'Warm sunset rays and soft horizon clouds in apricot and gold.',
    defaultOpacity: 80,
    backgroundImage: svgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="goldSky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFF8EC"/>
            <stop offset="48%" stop-color="#FCE4C4"/>
            <stop offset="100%" stop-color="#F2C3A3"/>
          </linearGradient>
          <radialGradient id="goldSun" cx="25%" cy="22%" r="48%">
            <stop offset="0%" stop-color="#FFFDF5" stop-opacity="0.9"/>
            <stop offset="50%" stop-color="#F7C78C" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#F2C3A3" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#goldSky)"/>
        <rect width="1440" height="900" fill="url(#goldSun)"/>
        <path d="M0 680 Q380 630 760 680 T1440 660 L1440 900 L0 900 Z" fill="#D99B78" opacity="0.34"/>
        <path d="M0 765 Q420 725 840 765 T1440 745 L1440 900 L0 900 Z" fill="#BC7D5D" opacity="0.32"/>
      </svg>
    `),
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat'
  },
  {
    id: 'starry-observatory',
    name: 'Starry Observatory',
    category: 'celestial',
    tone: 'dark',
    description: 'Midnight indigo sky dusted with quiet constellations and crescent moon.',
    defaultOpacity: 92,
    backgroundImage: svgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0B0F1E"/>
            <stop offset="60%" stop-color="#151B33"/>
            <stop offset="100%" stop-color="#212544"/>
          </linearGradient>
          <radialGradient id="nebula" cx="68%" cy="32%" r="42%">
            <stop offset="0%" stop-color="#4A3F7A" stop-opacity="0.38"/>
            <stop offset="100%" stop-color="#0B0F1E" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#nightSky)"/>
        <rect width="1440" height="900" fill="url(#nebula)"/>
        <path d="M1140 165 A48 48 0 1 0 1192 232 A38 38 0 1 1 1140 165 Z" fill="#F5E6B8" opacity="0.88"/>
        <g fill="#F8F5E4">
          <circle cx="180" cy="140" r="1.8" opacity="0.8"/>
          <circle cx="310" cy="220" r="1.2" opacity="0.6"/>
          <circle cx="440" cy="110" r="2.1" opacity="0.9"/>
          <circle cx="590" cy="190" r="1.4" opacity="0.7"/>
          <circle cx="720" cy="90" r="1.8" opacity="0.85"/>
          <circle cx="880" cy="170" r="1.3" opacity="0.65"/>
          <circle cx="980" cy="115" r="2.2" opacity="0.9"/>
          <circle cx="1290" cy="130" r="1.6" opacity="0.75"/>
          <circle cx="1320" cy="310" r="1.4" opacity="0.65"/>
          <circle cx="220" cy="420" r="1.5" opacity="0.55"/>
          <circle cx="490" cy="370" r="1.2" opacity="0.5"/>
          <circle cx="820" cy="390" r="1.7" opacity="0.6"/>
          <circle cx="1080" cy="440" r="1.3" opacity="0.55"/>
          <circle cx="360" cy="560" r="1.4" opacity="0.45"/>
          <circle cx="660" cy="520" r="1.2" opacity="0.4"/>
          <circle cx="940" cy="600" r="1.6" opacity="0.5"/>
          <circle cx="1220" cy="570" r="1.4" opacity="0.45"/>
        </g>
        <polyline points="440,110 590,190 720,90 880,170 980,115" fill="none" stroke="#9AA8D6" stroke-width="0.8" opacity="0.28"/>
        <path d="M0 780 Q360 720 740 770 T1440 740 L1440 900 L0 900 Z" fill="#090C18" opacity="0.85"/>
      </svg>
    `),
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat'
  },
  {
    id: 'aurora-silk',
    name: 'Aurora Silk',
    category: 'celestial',
    tone: 'dark',
    description: 'Luminous emerald and violet northern lights over a quiet night ridge.',
    defaultOpacity: 90,
    backgroundImage: svgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="aurBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#071116"/>
            <stop offset="100%" stop-color="#111C28"/>
          </linearGradient>
          <linearGradient id="ribbon1" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stop-color="#2DD4BF" stop-opacity="0"/>
            <stop offset="40%" stop-color="#34D399" stop-opacity="0.38"/>
            <stop offset="75%" stop-color="#818CF8" stop-opacity="0.3"/>
            <stop offset="100%" stop-color="#A78BFA" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#aurBg)"/>
        <path d="M-100 320 C260 120 580 420 960 210 C1180 90 1360 250 1540 160 L1540 520 C1220 420 940 580 560 440 C280 340 60 520 -100 460 Z" fill="url(#ribbon1)"/>
        <path d="M0 770 Q400 710 820 775 T1440 735 L1440 900 L0 900 Z" fill="#050A0E" opacity="0.88"/>
      </svg>
    `),
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat'
  },
  {
    id: 'lavender-dusk',
    name: 'Lavender Dusk',
    category: 'celestial',
    tone: 'adaptive',
    description: 'Rolling twilight hills bathed in muted lavender and evening rose.',
    defaultOpacity: 82,
    backgroundImage: svgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="lavSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#E8DFEE"/>
            <stop offset="55%" stop-color="#D4C2DE"/>
            <stop offset="100%" stop-color="#BFA7CE"/>
          </linearGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#lavSky)"/>
        <circle cx="720" cy="290" r="110" fill="#FDF7FA" opacity="0.45"/>
        <path d="M0 560 Q320 490 700 555 T1440 525 L1440 900 L0 900 Z" fill="#9D83AE" opacity="0.42"/>
        <path d="M0 675 Q410 610 840 675 T1440 645 L1440 900 L0 900 Z" fill="#7B628D" opacity="0.5"/>
        <path d="M0 775 Q380 735 790 780 T1440 755 L1440 900 L0 900 Z" fill="#5A456B" opacity="0.52"/>
      </svg>
    `),
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat'
  },
  {
    id: 'botanical-press',
    name: 'Botanical Press',
    category: 'artistic',
    tone: 'light',
    description: 'Pressed sage leaves and organic silhouettes on warm cream paper.',
    defaultOpacity: 75,
    backgroundImage: svgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <rect width="1440" height="900" fill="#F4F6F1"/>
        <g fill="none" stroke="#7A947E" stroke-width="2" opacity="0.32">
          <path d="M160 900 Q190 620 260 360"/>
          <path d="M210 640 Q140 590 120 530 Q185 555 210 640 Z" fill="#8FA992" opacity="0.45"/>
          <path d="M225 540 Q295 495 315 435 Q250 455 225 540 Z" fill="#8FA992" opacity="0.45"/>
          <path d="M245 435 Q185 385 170 330 Q225 355 245 435 Z" fill="#8FA992" opacity="0.45"/>
          <path d="M1260 900 Q1220 580 1160 280"/>
          <path d="M1215 610 Q1290 560 1310 500 Q1240 525 1215 610 Z" fill="#8FA992" opacity="0.42"/>
          <path d="M1195 490 Q1125 440 1105 380 Q1175 405 1195 490 Z" fill="#8FA992" opacity="0.42"/>
          <path d="M1175 375 Q1235 330 1250 270 Q1195 295 1175 375 Z" fill="#8FA992" opacity="0.42"/>
        </g>
      </svg>
    `),
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat'
  },
  {
    id: 'vintage-parchment',
    name: 'Vintage Parchment',
    category: 'artistic',
    tone: 'light',
    description: 'Warm heirloom letterpress paper with subtle sepia vignette.',
    defaultOpacity: 85,
    backgroundImage: svgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="parch" cx="50%" cy="45%" r="70%">
            <stop offset="0%" stop-color="#FBF7EE"/>
            <stop offset="65%" stop-color="#F3E9D7"/>
            <stop offset="100%" stop-color="#E3D2B7"/>
          </radialGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#parch)"/>
        <rect x="28" y="28" width="1384" height="844" fill="none" stroke="#B79E7B" stroke-width="1.2" opacity="0.32"/>
        <rect x="38" y="38" width="1364" height="824" fill="none" stroke="#B79E7B" stroke-width="0.6" opacity="0.22"/>
      </svg>
    `),
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat'
  },
  {
    id: 'cozy-library',
    name: 'Cozy Library',
    category: 'artistic',
    tone: 'dark',
    description: 'Candlelit mahogany warmth with soft amber bokeh glow.',
    defaultOpacity: 88,
    backgroundImage: svgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="candle" cx="50%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#4B3123"/>
            <stop offset="55%" stop-color="#2A1B14"/>
            <stop offset="100%" stop-color="#170E0A"/>
          </radialGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#candle)"/>
        <circle cx="320" cy="240" r="85" fill="#E8A44C" opacity="0.1"/>
        <circle cx="1120" cy="300" r="110" fill="#F0B35E" opacity="0.09"/>
        <circle cx="720" cy="640" r="140" fill="#D98B38" opacity="0.07"/>
      </svg>
    `),
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat'
  },
  {
    id: 'minimal-terrazzo',
    name: 'Minimal Terrazzo',
    category: 'minimal',
    tone: 'adaptive',
    description: 'Artisanal speckled warm stone shapes in a gentle repeating tile.',
    defaultOpacity: 55,
    backgroundImage: svgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
        <rect width="240" height="240" fill="transparent"/>
        <polygon points="28,34 46,24 54,44 34,48" fill="#C9A298" opacity="0.35"/>
        <polygon points="140,22 162,30 152,50 134,42" fill="#9CB09E" opacity="0.35"/>
        <polygon points="196,88 218,78 224,102 204,108" fill="#D6BA8A" opacity="0.35"/>
        <polygon points="74,108 98,98 106,120 82,126" fill="#A59BB8" opacity="0.32"/>
        <polygon points="22,174 44,164 52,188 28,194" fill="#D6BA8A" opacity="0.34"/>
        <polygon points="154,170 176,162 184,186 160,192" fill="#C9A298" opacity="0.34"/>
        <circle cx="112" cy="54" r="5" fill="#8C7E74" opacity="0.25"/>
        <circle cx="188" cy="144" r="4" fill="#9CB09E" opacity="0.3"/>
        <circle cx="96" cy="204" r="6" fill="#A59BB8" opacity="0.25"/>
      </svg>
    `),
    backgroundSize: '240px 240px',
    backgroundPosition: 'top left',
    backgroundRepeat: 'repeat'
  },
  {
    id: 'rainy-window',
    name: 'Rainy Window',
    category: 'minimal',
    tone: 'dark',
    description: 'Calm slate-blue twilight glass with soft raindrop bokeh circles.',
    defaultOpacity: 85,
    backgroundImage: svgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="rainBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#1E2B38"/>
            <stop offset="55%" stop-color="#273747"/>
            <stop offset="100%" stop-color="#1A242F"/>
          </linearGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#rainBg)"/>
        <g fill="#9CC0DC" opacity="0.12">
          <circle cx="240" cy="200" r="45"/>
          <circle cx="520" cy="360" r="65"/>
          <circle cx="880" cy="210" r="52"/>
          <circle cx="1160" cy="480" r="78"/>
          <circle cx="380" cy="680" r="58"/>
          <circle cx="920" cy="700" r="42"/>
        </g>
        <g stroke="#B8D4EA" stroke-width="1.2" opacity="0.16" stroke-linecap="round">
          <line x1="210" y1="90" x2="195" y2="155"/>
          <line x1="460" y1="160" x2="445" y2="230"/>
          <line x1="780" y1="80" x2="765" y2="145"/>
          <line x1="1080" y1="140" x2="1065" y2="215"/>
          <line x1="1310" y1="240" x2="1295" y2="310"/>
          <line x1="630" y1="490" x2="615" y2="565"/>
          <line x1="1010" y1="540" x2="995" y2="615"/>
        </g>
      </svg>
    `),
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat'
  }
];

export function getWallpaperPresetById(id) {
  if (!id) return null;
  return WALLPAPER_PRESETS.find(w => w.id === id) || null;
}

export function normalizeWallpaper(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_WALLPAPER };
  }
  const clamp = (val, min, max, fallback) => {
    const n = Number(val);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };
  return {
    type: raw.type === 'preset' || raw.type === 'custom' ? raw.type : 'none',
    presetId: raw.presetId || null,
    customUrl: typeof raw.customUrl === 'string' ? raw.customUrl : '',
    customLibraryId: typeof raw.customLibraryId === 'string' ? raw.customLibraryId : null,
    opacity: clamp(raw.opacity, 10, 100, DEFAULT_WALLPAPER.opacity),
    blur: clamp(raw.blur, 0, 20, DEFAULT_WALLPAPER.blur),
    dim: clamp(raw.dim, 0, 70, DEFAULT_WALLPAPER.dim),
    vignette: clamp(raw.vignette, 0, 80, DEFAULT_WALLPAPER.vignette),
    tint: clamp(raw.tint, 0, 60, DEFAULT_WALLPAPER.tint),
    fit: ['cover', 'contain', 'tile'].includes(raw.fit) ? raw.fit : 'cover',
    position: ['center', 'top', 'bottom', 'left', 'right'].includes(raw.position) ? raw.position : 'center',
    glassCards: raw.glassCards !== undefined ? Boolean(raw.glassCards) : true,
    ambientMotion: Boolean(raw.ambientMotion),
    autoDayNight: Boolean(raw.autoDayNight),
    dayPresetId: typeof raw.dayPresetId === 'string' && getWallpaperPresetById(raw.dayPresetId)
      ? raw.dayPresetId
      : DEFAULT_WALLPAPER.dayPresetId,
    nightPresetId: typeof raw.nightPresetId === 'string' && getWallpaperPresetById(raw.nightPresetId)
      ? raw.nightPresetId
      : DEFAULT_WALLPAPER.nightPresetId,
    showInFocusEditor: Boolean(raw.showInFocusEditor),
    shuffleMode: Boolean(raw.shuffleMode)
  };
}

/**
 * Returns the effective preset ID when autoDayNight is enabled, or null.
 */
export function getAdaptiveDayNightPresetId(wp, hour = new Date().getHours()) {
  if (!wp?.autoDayNight) return null;
  const isDaytime = hour >= 6 && hour < 19;
  return isDaytime ? (wp.dayPresetId || 'morning-mist') : (wp.nightPresetId || 'starry-observatory');
}

/**
 * Returns a human-readable label for the current wallpaper.
 */
export function getWallpaperDisplayName(rawWallpaper) {
  const wp = normalizeWallpaper(rawWallpaper);
  if (wp.autoDayNight) {
    const activeId = getAdaptiveDayNightPresetId(wp);
    const preset = getWallpaperPresetById(activeId);
    return `Auto Day/Night (${preset?.name || 'Adaptive'})`;
  }
  if (wp.type === 'preset') {
    return getWallpaperPresetById(wp.presetId)?.name || 'Preset Wallpaper';
  }
  if (wp.type === 'custom') {
    return 'Custom Wallpaper';
  }
  return 'None (Theme Default)';
}

/**
 * Resolves CSS background properties for a normalized wallpaper object.
 */
export function resolveWallpaperVisuals(rawWallpaper, options = {}) {
  const wp = normalizeWallpaper(rawWallpaper);
  const { resolvedCustomUrl = '', hour = new Date().getHours() } = options;

  const adaptivePresetId = getAdaptiveDayNightPresetId(wp, hour);
  const effectiveType = adaptivePresetId ? 'preset' : wp.type;
  const effectivePresetId = adaptivePresetId || wp.presetId;

  if (effectiveType === 'none') {
    return {
      active: false,
      imageStyle: null,
      scrimOpacity: 0,
      vignetteOpacity: 0,
      tintOpacity: 0,
      ambientMotion: false
    };
  }

  let backgroundImage = null;
  let backgroundSize = 'cover';
  let backgroundPosition = wp.position || 'center';
  let backgroundRepeat = 'no-repeat';

  if (effectiveType === 'preset') {
    const preset = getWallpaperPresetById(effectivePresetId);
    if (!preset) {
      return {
        active: false,
        imageStyle: null,
        scrimOpacity: 0,
        vignetteOpacity: 0,
        tintOpacity: 0,
        ambientMotion: false
      };
    }
    backgroundImage = preset.backgroundImage;
    backgroundSize = wp.fit === 'tile'
      ? (preset.backgroundSize === 'cover' ? '360px 240px' : preset.backgroundSize)
      : (wp.fit === 'contain' ? 'contain' : preset.backgroundSize);
    backgroundPosition = wp.fit === 'tile' ? 'top left' : (wp.position || preset.backgroundPosition || 'center');
    backgroundRepeat = wp.fit === 'tile' ? 'repeat' : (preset.backgroundRepeat || 'no-repeat');
  } else if (effectiveType === 'custom') {
    const rawUrl = resolvedCustomUrl || wp.customUrl;
    if (!rawUrl || !rawUrl.trim()) {
      return {
        active: false,
        imageStyle: null,
        scrimOpacity: 0,
        vignetteOpacity: 0,
        tintOpacity: 0,
        ambientMotion: false
      };
    }
    const safeUrl = rawUrl.trim().replace(/"/g, '%22');
    backgroundImage = `url("${safeUrl}")`;
    if (wp.fit === 'tile') {
      backgroundSize = 'auto';
      backgroundRepeat = 'repeat';
      backgroundPosition = 'top left';
    } else if (wp.fit === 'contain') {
      backgroundSize = 'contain';
      backgroundRepeat = 'no-repeat';
      backgroundPosition = wp.position || 'center';
    } else {
      backgroundSize = 'cover';
      backgroundRepeat = 'no-repeat';
      backgroundPosition = wp.position || 'center';
    }
  }

  const blurPx = wp.blur || 0;
  // Slightly scale up when blurred or drifting to prevent soft edge haloing
  const edgeScale = (blurPx > 0 ? 1 + (blurPx * 0.004) : 1) + (wp.ambientMotion ? 0.03 : 0);

  return {
    active: true,
    imageStyle: {
      backgroundImage,
      backgroundSize,
      backgroundPosition,
      backgroundRepeat,
      opacity: (wp.opacity ?? 75) / 100,
      filter: blurPx > 0 ? `blur(${blurPx}px)` : 'none',
      transform: edgeScale > 1 ? `scale(${edgeScale.toFixed(3)})` : 'none'
    },
    scrimOpacity: (wp.dim ?? 0) / 100,
    vignetteOpacity: (wp.vignette ?? 0) / 100,
    tintOpacity: (wp.tint ?? 0) / 100,
    ambientMotion: Boolean(wp.ambientMotion)
  };
}

/**
 * Compresses an uploaded image file client-side via Canvas so it stores safely in localStorage.
 */
export function compressWallpaperImage(file, maxDimension = 1920) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected.'));
      return;
    }

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      reject(new Error('Please choose a JPEG, PNG, WebP, or GIF image.'));
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      reject(new Error('Image file is larger than 20 MB. Please choose a smaller image.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      // Keep small GIFs or small images directly to preserve animation if under 1.2 MB
      if (file.type === 'image/gif' && rawDataUrl.length < 1_500_000) {
        resolve(rawDataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode image file.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        let result = canvas.toDataURL('image/webp', 0.82);
        if (!result.startsWith('data:image/webp')) {
          result = canvas.toDataURL('image/jpeg', 0.82);
        }

        // If still very large (> 2MB data URL), reduce quality further
        if (result.length > 2_000_000) {
          result = canvas.toDataURL('image/jpeg', 0.65);
        }
        resolve(result);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
