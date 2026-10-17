import React from 'react';
import { IconBookmark, IconPlus, IconSearch } from './Icons';

export function EmptyState({ type = 'timeline', onAction }) {
  if (type === 'search') {
    return (
      <div style={{
        textAlign: 'center',
        padding: '4rem 1.5rem',
        backgroundColor: 'var(--bg-card)',
        borderRadius: 'var(--radius-lg)',
        border: '1px dashed var(--border-subtle)',
        maxWidth: '520px',
        margin: '2rem auto'
      }}>
        <div style={{ color: 'var(--text-faint)', marginBottom: '1rem' }}>
          <IconSearch size={36} />
        </div>
        <h3 style={{ fontSize: '1.4rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
          No memories found
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6' }}>
          We couldn't find any entries matching your search keywords or active filters. Try searching for different words or clearing your filters.
        </p>
      </div>
    );
  }

  if (type === 'memorybox') {
    return (
      <div style={{
        textAlign: 'center',
        padding: '4.5rem 1.5rem',
        backgroundColor: 'var(--bg-card)',
        borderRadius: 'var(--radius-lg)',
        border: '1px dashed var(--border-subtle)',
        maxWidth: '520px',
        margin: '2rem auto'
      }}>
        <div style={{ color: 'var(--accent-primary)', marginBottom: '1rem' }}>
          <IconBookmark size={36} />
        </div>
        <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
          Your Memory Box is waiting
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '1.5rem' }}>
          This is a quiet sanctuary for your most cherished recollections. Click the star icon on any entry in your timeline to place it here.
        </p>
      </div>
    );
  }

  // Default timeline empty state
  return (
    <div style={{
      textAlign: 'center',
      padding: '4.5rem 1.5rem',
      backgroundColor: 'var(--bg-card)',
      borderRadius: 'var(--radius-lg)',
      border: '1px solid var(--border-light)',
      maxWidth: '540px',
      margin: '2rem auto',
      boxShadow: 'var(--shadow-card)'
    }}>
      <h3 style={{
        fontSize: '1.75rem',
        marginBottom: '0.75rem',
        color: 'var(--text-primary)'
      }}>
        A fresh page awaits
      </h3>
      <p style={{
        color: 'var(--text-secondary)',
        fontSize: '1.05rem',
        lineHeight: '1.65',
        marginBottom: '1.75rem',
        fontFamily: 'var(--font-serif)'
      }}>
        Your diary is currently empty. Record a moment, a conversation from earlier today, or select an older date to preserve a memory from the past.
      </p>
      {onAction && (
        <button
          type="button"
          onClick={onAction}
          className="btn-primary"
          style={{ padding: '0.65rem 1.35rem', fontSize: '0.95rem' }}
        >
          <IconPlus size={17} /> Write Your First Memory
        </button>
      )}
    </div>
  );
}
