import React from 'react';
import { parseMarkdownBlocks, parseInlineTokens } from '../utils/markdown';

function InlineTokens({ text }) {
  const tokens = parseInlineTokens(text);
  return (
    <>
      {tokens.map((tok, idx) => {
        if (tok.type === 'bold') {
          return <strong key={idx} style={{ fontWeight: 700 }}>{tok.value}</strong>;
        }
        if (tok.type === 'italic') {
          return <em key={idx} style={{ fontStyle: 'italic' }}>{tok.value}</em>;
        }
        if (tok.type === 'code') {
          return (
            <code
              key={idx}
              style={{
                fontFamily: 'monospace',
                fontSize: '0.88em',
                backgroundColor: 'var(--bg-secondary)',
                padding: '0.1rem 0.35rem',
                borderRadius: '4px',
                border: '1px solid var(--border-light)'
              }}
            >
              {tok.value}
            </code>
          );
        }
        if (tok.type === 'link') {
          return (
            <a
              key={idx}
              href={tok.href}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: 'var(--accent-primary)',
                textDecoration: 'underline',
                textUnderlineOffset: '2px'
              }}
            >
              {tok.label}
            </a>
          );
        }
        return <React.Fragment key={idx}>{tok.value}</React.Fragment>;
      })}
    </>
  );
}

export function RichDiaryContent({ content, onToggleChecklistLine, style = {} }) {
  if (!content) return null;
  const blocks = parseMarkdownBlocks(content);

  return (
    <div
      style={{
        fontSize: '1.05rem',
        lineHeight: '1.8',
        color: 'var(--text-primary)',
        fontFamily: 'var(--font-serif)',
        wordBreak: 'break-word',
        ...style
      }}
    >
      {blocks.map((block, idx) => {
        if (block.type === 'spacer') {
          return <div key={idx} style={{ height: '0.65rem' }} />;
        }

        if (block.type === 'hr') {
          return (
            <hr
              key={idx}
              style={{
                border: 'none',
                borderTop: '1px solid var(--border-subtle)',
                margin: '1.1rem 0'
              }}
            />
          );
        }

        if (block.type === 'heading') {
          const sizes = { 1: '1.45rem', 2: '1.28rem', 3: '1.12rem' };
          return (
            <div
              key={idx}
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: sizes[block.level] || '1.12rem',
                fontWeight: 700,
                color: 'var(--ink)',
                marginTop: '0.85rem',
                marginBottom: '0.35rem'
              }}
            >
              <InlineTokens text={block.text} />
            </div>
          );
        }

        if (block.type === 'quote') {
          return (
            <blockquote
              key={idx}
              style={{
                borderLeft: '3px solid var(--accent-primary)',
                paddingLeft: '0.95rem',
                margin: '0.45rem 0',
                color: 'var(--text-secondary)',
                fontStyle: 'italic',
                backgroundColor: 'var(--bg-secondary)',
                paddingTop: '0.35rem',
                paddingBottom: '0.35rem',
                paddingRight: '0.75rem',
                borderRadius: '0 var(--radius-xs) var(--radius-xs) 0'
              }}
            >
              <InlineTokens text={block.text} />
            </blockquote>
          );
        }

        if (block.type === 'checklist') {
          return (
            <label
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.55rem',
                margin: '0.25rem 0',
                cursor: onToggleChecklistLine ? 'pointer' : 'default',
                textDecoration: block.checked ? 'line-through' : 'none',
                color: block.checked ? 'var(--text-muted)' : 'var(--text-primary)'
              }}
            >
              <input
                type="checkbox"
                checked={block.checked}
                readOnly={!onToggleChecklistLine}
                onChange={() => onToggleChecklistLine && onToggleChecklistLine(block.lineIndex)}
                style={{
                  marginTop: '0.42rem',
                  width: '15px',
                  height: '15px',
                  accentColor: 'var(--accent-primary)',
                  cursor: onToggleChecklistLine ? 'pointer' : 'default'
                }}
              />
              <span><InlineTokens text={block.text} /></span>
            </label>
          );
        }

        if (block.type === 'bullet') {
          return (
            <div key={idx} style={{ display: 'flex', gap: '0.55rem', marginLeft: '0.4rem' }}>
              <span style={{ color: 'var(--accent-primary)' }}>&bull;</span>
              <span><InlineTokens text={block.text} /></span>
            </div>
          );
        }

        if (block.type === 'numbered') {
          return (
            <div key={idx} style={{ display: 'flex', gap: '0.55rem', marginLeft: '0.4rem' }}>
              <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{block.number}.</span>
              <span><InlineTokens text={block.text} /></span>
            </div>
          );
        }

        return (
          <div key={idx} style={{ marginBottom: '0.15rem' }}>
            <InlineTokens text={block.text} />
          </div>
        );
      })}
    </div>
  );
}
