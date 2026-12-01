export const BUILTIN_TEMPLATES = [
  {
    id: 'morning-pages',
    name: 'Morning Pages',
    icon: '☀️',
    description: 'Clear your mind and set gentle intentions for the day ahead.',
    title: 'Morning Pages',
    mood: 'hopeful',
    tags: ['morning', 'intentions'],
    content: `### What is on my mind right now?\n\n\n### Three quiet intentions for today\n- [ ] \n- [ ] \n- [ ] \n\n### One thing I want to remember\n> `
  },
  {
    id: 'gratitude-three',
    name: '3 Things Grateful',
    icon: '🌸',
    description: 'Anchor your day in three small or big moments of appreciation.',
    title: 'Today I Am Grateful For',
    mood: 'grateful',
    tags: ['gratitude', 'mindfulness'],
    content: `1. **A small joy:** \n\n2. **Someone I appreciate:** \n\n3. **Something about today:** \n\n---\n*How did these moments make me feel?* `
  },
  {
    id: 'evening-winddown',
    name: 'Evening Wind-Down',
    icon: '🌙',
    description: 'Reflect gently on the day and let go before rest.',
    title: 'Evening Reflection',
    mood: 'calm',
    tags: ['evening', 'reflection'],
    content: `### Highlight of the day\n\n\n### What challenged me or taught me something?\n\n\n### What I can let go of tonight\n`
  },
  {
    id: 'travel-log',
    name: 'Travel Log',
    icon: '🧭',
    description: 'Capture sights, sounds, flavors, and small details from a place.',
    title: 'Field Notes from ',
    mood: 'happy',
    tags: ['travel', 'memories'],
    content: `**Where I am:** \n**Weather & atmosphere:** \n\n### Sights, sounds & details\n\n\n### Favorite moment so far\n> `
  },
  {
    id: 'dream-journal',
    name: 'Dream Journal',
    icon: '🕯️',
    description: 'Jot down fragments, symbols, and emotions while they are fresh.',
    title: 'Dream Fragments',
    mood: 'sad',
    tags: ['dreams', 'night'],
    content: `### What happened in the dream?\n\n\n### Key symbols, places or people\n- \n- \n\n### Lingering feeling upon waking\n`
  }
];

const CUSTOM_TEMPLATES_PREFIX = 'mydiary_custom_templates_';

export function loadCustomTemplates(userId) {
  try {
    const raw = localStorage.getItem(`${CUSTOM_TEMPLATES_PREFIX}${userId || 'guest'}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(t => t && t.id && t.name)
      : [];
  } catch {
    return [];
  }
}

export function saveCustomTemplate(userId, template) {
  const list = loadCustomTemplates(userId);
  const item = {
    id: template.id || `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: String(template.name || 'Custom Template').trim(),
    icon: template.icon || '📝',
    description: template.description || 'Saved personal template',
    title: template.title || '',
    mood: template.mood || '',
    tags: Array.isArray(template.tags) ? template.tags : [],
    content: template.content || ''
  };
  const next = [item, ...list.filter(t => t.id !== item.id)];
  try {
    localStorage.setItem(`${CUSTOM_TEMPLATES_PREFIX}${userId || 'guest'}`, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function deleteCustomTemplate(userId, templateId) {
  const next = loadCustomTemplates(userId).filter(t => t.id !== templateId);
  try {
    localStorage.setItem(`${CUSTOM_TEMPLATES_PREFIX}${userId || 'guest'}`, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}
