/**
 * Lightweight, XSS-safe Markdown parser & editor insertion utilities for MyDiary.
 */

export function insertMarkdownSyntax(text = '', selStart = 0, selEnd = 0, type) {
  const before = text.slice(0, selStart);
  const selected = text.slice(selStart, selEnd);
  const after = text.slice(selEnd);

  if (type === 'bold') {
    const inner = selected || 'bold text';
    const nextText = `${before}**${inner}**${after}`;
    return {
      text: nextText,
      cursorStart: selStart + 2,
      cursorEnd: selStart + 2 + inner.length
    };
  }

  if (type === 'italic') {
    const inner = selected || 'italic text';
    const nextText = `${before}*${inner}*${after}`;
    return {
      text: nextText,
      cursorStart: selStart + 1,
      cursorEnd: selStart + 1 + inner.length
    };
  }

  if (type === 'heading') {
    const prefix = before && !before.endsWith('\n') ? '\n### ' : '### ';
    const inner = selected || 'Section Heading';
    const nextText = `${before}${prefix}${inner}${after}`;
    return {
      text: nextText,
      cursorStart: selStart + prefix.length,
      cursorEnd: selStart + prefix.length + inner.length
    };
  }

  if (type === 'quote') {
    const prefix = before && !before.endsWith('\n') ? '\n> ' : '> ';
    const inner = selected || 'Quiet reflection...';
    const nextText = `${before}${prefix}${inner}${after}`;
    return {
      text: nextText,
      cursorStart: selStart + prefix.length,
      cursorEnd: selStart + prefix.length + inner.length
    };
  }

  if (type === 'checklist') {
    const prefix = before && !before.endsWith('\n') ? '\n- [ ] ' : '- [ ] ';
    const inner = selected || 'Item';
    const nextText = `${before}${prefix}${inner}${after}`;
    return {
      text: nextText,
      cursorStart: selStart + prefix.length,
      cursorEnd: selStart + prefix.length + inner.length
    };
  }

  if (type === 'divider') {
    const prefix = before && !before.endsWith('\n') ? '\n\n---\n\n' : '\n---\n\n';
    const nextText = `${before}${prefix}${after}`;
    const pos = selStart + prefix.length;
    return { text: nextText, cursorStart: pos, cursorEnd: pos };
  }

  return { text, cursorStart: selStart, cursorEnd: selEnd };
}

/**
 * Toggles a markdown checklist line `- [ ]` <-> `- [x]` by line index.
 */
export function toggleChecklistAtLine(text = '', lineIndex) {
  const lines = text.split('\n');
  if (lineIndex < 0 || lineIndex >= lines.length) return text;
  const line = lines[lineIndex];
  if (/^\s*-\s+\[\s\]\s+/.test(line)) {
    lines[lineIndex] = line.replace(/^(\s*-\s+)\[\s\](\s+)/, '$1[x]$2');
  } else if (/^\s*-\s+\[[xX]\]\s+/.test(line)) {
    lines[lineIndex] = line.replace(/^(\s*-\s+)\[[xX]\](\s+)/, '$1[ ]$2');
  }
  return lines.join('\n');
}

/**
 * Parses inline markdown tokens (bold, italic, inline code, safe http(s) links).
 */
export function parseInlineTokens(text = '') {
  const tokens = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'bold', value: raw.slice(2, -2) });
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push({ type: 'italic', value: raw.slice(1, -1) });
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) });
    } else if (raw.startsWith('[')) {
      const linkMatch = raw.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
      if (linkMatch) {
        tokens.push({ type: 'link', label: linkMatch[1], href: linkMatch[2] });
      } else {
        tokens.push({ type: 'text', value: raw });
      }
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens;
}

/**
 * Parses markdown text into structured blocks with original line indices (for interactive checklists).
 */
export function parseMarkdownBlocks(text = '') {
  const lines = String(text || '').split('\n');
  const blocks = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      blocks.push({ type: 'spacer', lineIndex: i });
      continue;
    }

    if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
      blocks.push({ type: 'hr', lineIndex: i });
      continue;
    }

    const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2],
        lineIndex: i
      });
      continue;
    }

    const checkMatch = line.match(/^\s*-\s+\[([ xX])\]\s+(.*)$/);
    if (checkMatch) {
      blocks.push({
        type: 'checklist',
        checked: checkMatch[1].toLowerCase() === 'x',
        text: checkMatch[2],
        lineIndex: i
      });
      continue;
    }

    const bulletMatch = line.match(/^\s*[-*]\s+(.*)$/);
    if (bulletMatch) {
      blocks.push({ type: 'bullet', text: bulletMatch[1], lineIndex: i });
      continue;
    }

    const numberedMatch = line.match(/^\s*(\d+)\.\s+(.*)$/);
    if (numberedMatch) {
      blocks.push({
        type: 'numbered',
        number: numberedMatch[1],
        text: numberedMatch[2],
        lineIndex: i
      });
      continue;
    }

    const quoteMatch = line.match(/^>\s?(.*)$/);
    if (quoteMatch) {
      blocks.push({ type: 'quote', text: quoteMatch[1], lineIndex: i });
      continue;
    }

    blocks.push({ type: 'paragraph', text: line, lineIndex: i });
  }

  return blocks;
}

/**
 * Strips markdown formatting markers for clean plain-text card previews.
 */
export function markdownToPlainPreview(text = '') {
  return String(text || '')
    .replace(/^#{1,3}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^\s*-\s+\[\s\]\s+/gm, '☐ ')
    .replace(/^\s*-\s+\[[xX]\]\s+/gm, '☑ ')
    .replace(/^---+$/gm, ' ')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`(.*?)`/g, '$1')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
    .replace(/\n{2,}/g, ' · ')
    .trim();
}
