export const THEME_CATEGORIES = [
  { id: 'all', label: 'All Themes', count: 20 },
  { id: 'pastel', label: 'Soft, Pastel & Dreamy', count: 4 },
  { id: 'celestial', label: 'Celestial, Galaxy & Magical', count: 4 },
  { id: 'minimal', label: 'Minimal, Neutral & Sophisticated', count: 4 },
  { id: 'nature', label: 'Nature, Seasons & Outdoors', count: 4 },
  { id: 'artistic', label: 'Artistic, Nostalgic & Unique', count: 4 }
];

export const THEMES = [
  // -------------------------------------------------------------------------
  // Category A: Soft, Pastel & Dreamy
  // -------------------------------------------------------------------------
  {
    id: 'pastel-dreams',
    name: 'Pastel Dreams',
    category: 'pastel',
    categoryLabel: 'Soft, Pastel & Dreamy',
    isDark: false,
    description: 'Blush pink, lavender, peach, and creamy white with gentle warmth and delicate shadows.',
    palette: ['#FDF2F4', '#EFE9F4', '#FCEFEA', '#9B6B78'],
    defaultAccent: 'mauve',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'clean'
  },
  {
    id: 'fairy-garden',
    name: 'Fairy Garden',
    category: 'pastel',
    categoryLabel: 'Soft, Pastel & Dreamy',
    isDark: false,
    description: 'Sage green, dusty rose, and pale lilac with botanical whimsy and soft organic forms.',
    palette: ['#F1F6F2', '#EADFE5', '#DFE8E2', '#5B7A63'],
    defaultAccent: 'sage',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'textured'
  },
  {
    id: 'cotton-candy',
    name: 'Cotton Candy',
    category: 'pastel',
    categoryLabel: 'Soft, Pastel & Dreamy',
    isDark: false,
    description: 'Baby pink, powder blue, and lilac with airy, dreamy cloud-soft surfaces.',
    palette: ['#F4F8FD', '#FDF0F5', '#EFE9F8', '#7093B8'],
    defaultAccent: 'lavender',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'clean'
  },
  {
    id: 'coquette-diary',
    name: 'Coquette Diary',
    category: 'pastel',
    categoryLabel: 'Soft, Pastel & Dreamy',
    isDark: false,
    description: 'Powder pink, pearl white, and muted burgundy with romantic, vintage-inspired borders.',
    palette: ['#FDF3F5', '#FFFFFF', '#F2DEE4', '#8C384F'],
    defaultAccent: 'mauve',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'lined'
  },

  // -------------------------------------------------------------------------
  // Category B: Celestial, Galaxy & Magical
  // -------------------------------------------------------------------------
  {
    id: 'moon-galaxy',
    name: 'Moon & Galaxy',
    category: 'celestial',
    categoryLabel: 'Celestial, Galaxy & Magical',
    isDark: true,
    description: 'Midnight violet, cosmic indigo, and moonlight silver with starry celestial textures.',
    palette: ['#120E1E', '#1D172E', '#2B2342', '#C2C8E4'],
    defaultAccent: 'lavender',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'textured'
  },
  {
    id: 'astrology-journal',
    name: 'Astrology Journal',
    category: 'celestial',
    categoryLabel: 'Celestial, Galaxy & Magical',
    isDark: true,
    description: 'Midnight navy, antique gold, and parchment with mystical celestial line art.',
    palette: ['#0C1322', '#141E34', '#1F2E4D', '#C9A865'],
    defaultAccent: 'terracotta',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'grid'
  },
  {
    id: 'aurora-nights',
    name: 'Aurora Nights',
    category: 'celestial',
    categoryLabel: 'Celestial, Galaxy & Magical',
    isDark: true,
    description: 'Deep teal, emerald, violet, and near-black with luminous atmospheric northern glow.',
    palette: ['#0A1316', '#102226', '#1A3338', '#5AE4BA'],
    defaultAccent: 'sage',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'clean'
  },
  {
    id: 'moonlight-mist',
    name: 'Moonlight Mist',
    category: 'celestial',
    categoryLabel: 'Celestial, Galaxy & Magical',
    isDark: true,
    description: 'Misty blue, silver-grey, pearl, and soft lavender with quiet, ethereal tranquility.',
    palette: ['#161B22', '#202630', '#2B3340', '#A9B7C6'],
    defaultAccent: 'slate',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'textured'
  },

  // -------------------------------------------------------------------------
  // Category C: Minimal, Neutral & Sophisticated
  // -------------------------------------------------------------------------
  {
    id: 'soft-aesthetic',
    name: 'Soft Aesthetic',
    category: 'minimal',
    categoryLabel: 'Minimal, Neutral & Sophisticated',
    isDark: false,
    description: 'Ivory, sand, taupe, and muted espresso with generous whitespace and editorial serenity.',
    palette: ['#FBF9F5', '#F3EFE7', '#EAE4D9', '#96727E'],
    defaultAccent: 'mauve',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'clean'
  },
  {
    id: 'dark-academia',
    name: 'Dark Academia',
    category: 'minimal',
    categoryLabel: 'Minimal, Neutral & Sophisticated',
    isDark: true,
    description: 'Espresso brown, antique parchment, aged gold, and burgundy with literary, vintage scholarly ambiance.',
    palette: ['#1A1513', '#251F1B', '#332B26', '#D4AF37'],
    defaultAccent: 'terracotta',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'lined'
  },
  {
    id: 'midnight-noir',
    name: 'Midnight Noir',
    category: 'minimal',
    categoryLabel: 'Minimal, Neutral & Sophisticated',
    isDark: true,
    description: 'Deep charcoal, near-black, graphite, and crisp warm ivory with distraction-free focus.',
    palette: ['#121213', '#1C1C1E', '#28282B', '#E5E5EA'],
    defaultAccent: 'slate',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'clean'
  },
  {
    id: 'japandi-calm',
    name: 'Japandi Calm',
    category: 'minimal',
    categoryLabel: 'Minimal, Neutral & Sophisticated',
    isDark: false,
    description: 'Warm stone, oatmeal, muted clay, and natural beige with organic harmony and balance.',
    palette: ['#F5F2EB', '#EBE5DC', '#DDD6CB', '#826E5C'],
    defaultAccent: 'sage',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'textured'
  },

  // -------------------------------------------------------------------------
  // Category D: Nature, Seasons & Outdoors
  // -------------------------------------------------------------------------
  {
    id: 'sage-nature',
    name: 'Sage & Nature',
    category: 'nature',
    categoryLabel: 'Nature, Seasons & Outdoors',
    isDark: false,
    description: 'Sage green, olive, cream, and earthy grey with grounding botanical tranquility.',
    palette: ['#F0F4F1', '#E3ECE4', '#D4E0D6', '#526E55'],
    defaultAccent: 'sage',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'clean'
  },
  {
    id: 'autumn-letters',
    name: 'Autumn Letters',
    category: 'nature',
    categoryLabel: 'Nature, Seasons & Outdoors',
    isDark: false,
    description: 'Rust orange, cinnamon, amber, and warm brown with cozy, reflective autumn nostalgia.',
    palette: ['#FAF4ED', '#F3E8DB', '#E8D7C3', '#A8532E'],
    defaultAccent: 'terracotta',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'lined'
  },
  {
    id: 'ocean-breeze',
    name: 'Ocean Breeze',
    category: 'nature',
    categoryLabel: 'Nature, Seasons & Outdoors',
    isDark: false,
    description: 'Sea-glass green, mist blue, warm sand, and white with fresh, tranquil coastal openness.',
    palette: ['#F0F6F7', '#E2EDEF', '#D2E3E6', '#4A7F8A'],
    defaultAccent: 'slate',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'clean'
  },
  {
    id: 'cherry-blossom',
    name: 'Cherry Blossom',
    category: 'nature',
    categoryLabel: 'Nature, Seasons & Outdoors',
    isDark: false,
    description: 'Sakura pink, pale grey, ivory, and muted rose with delicate seasonal floral poetry.',
    palette: ['#FDF5F7', '#F7E7EC', '#EDD8DF', '#BD5D75'],
    defaultAccent: 'mauve',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'textured'
  },

  // -------------------------------------------------------------------------
  // Category E: Artistic, Nostalgic & Unique
  // -------------------------------------------------------------------------
  {
    id: 'scrapbook-memories',
    name: 'Scrapbook Memories',
    category: 'artistic',
    categoryLabel: 'Artistic, Nostalgic & Unique',
    isDark: false,
    description: 'Paper beige, dusty pink, kraft brown, and cream with Polaroid-style frames and washi tape details.',
    palette: ['#F8F3EA', '#EFE7DA', '#E2D6C3', '#A65B68'],
    defaultAccent: 'terracotta',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'textured'
  },
  {
    id: 'retro-nostalgia',
    name: 'Retro Nostalgia',
    category: 'artistic',
    categoryLabel: 'Artistic, Nostalgic & Unique',
    isDark: false,
    description: 'Vintage mustard, faded red, olive, and warm cream with analog film warmth and retro typography.',
    palette: ['#FAF5E8', '#F2E8D3', '#E5D6BA', '#BD5338'],
    defaultAccent: 'terracotta',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'grid'
  },
  {
    id: 'love-letters',
    name: 'Love Letters',
    category: 'artistic',
    categoryLabel: 'Artistic, Nostalgic & Unique',
    isDark: false,
    description: 'Antique cream, rosewood, muted wine, and warm brown with romantic letterhead elegance.',
    palette: ['#FAF4EC', '#F2E8DC', '#E6D7C7', '#803644'],
    defaultAccent: 'mauve',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'lined'
  },
  {
    id: 'neon-reverie',
    name: 'Neon Reverie',
    category: 'artistic',
    categoryLabel: 'Artistic, Nostalgic & Unique',
    isDark: true,
    description: 'Deep plum, electric magenta, violet, and dark charcoal with restrained luminous cyber-poetry.',
    palette: ['#130D1A', '#1D1427', '#2A1C38', '#E6399B'],
    defaultAccent: 'lavender',
    fontSerif: "'Cormorant Garamond', Georgia, serif",
    paperStyle: 'grid'
  }
];

export const FONT_FAMILIES = [
  { id: 'cormorant', label: 'Cormorant Garamond (Literary Serif)', serif: "'Cormorant Garamond', Georgia, serif" },
  { id: 'playfair', label: 'Playfair Display (Editorial Serif)', serif: "'Playfair Display', Georgia, serif" },
  { id: 'georgia', label: 'Georgia (Classic Book)', serif: "Georgia, 'Times New Roman', serif" },
  { id: 'jakarta', label: 'Plus Jakarta (Clean Sans-Serif)', serif: "'Plus Jakarta Sans', sans-serif" }
];

export function getThemeById(id) {
  if (!id) return THEMES[8]; // default soft-aesthetic
  // Handle backward compatibility with 'light' and 'dark'
  if (id === 'light') return THEMES[8]; // soft-aesthetic
  if (id === 'dark') return THEMES[9];  // dark-academia
  return THEMES.find(t => t.id === id) || THEMES[8];
}
