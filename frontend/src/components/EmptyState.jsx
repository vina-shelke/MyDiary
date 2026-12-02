import React from 'react';
import { IconPlus, IconSearch, IconStar, IconBook } from './Icons';

export function EmptyState({ type = 'timeline', onAction, onClearFilters }) {
  if (type === 'search') {
    return (
      <div style={{
        textAlign: 'center',
        padding: '3rem 2rem',
        backgroundColor: 'var(--bg-card)',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-light)',
        maxWidth: '440px',
        margin: '2rem auto',
        boxShadow: 'var(--shadow-subtle)'
      }}>
        <div style={{
          width: '46px',
          height: '46px',
          borderRadius: 'var(--radius-sm)',
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-light)',
          color: 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 1rem'
        }}>
          <IconSearch size={20} />
        </div>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-primary)' }}>
          No memories found
        </h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: '1.6', margin: 0 }}>
          No entries match your search criteria. Try different keywords or clear your active filters.
        </p>
        {onClearFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="btn-secondary"
            style={{ marginTop: '1.1rem', padding: '0.45rem 1.1rem', fontSize: '0.85rem' }}
          >
            Clear Filters
          </button>
        )}
      </div>
    );
  }

  if (type === 'memorybox') {
    return (
      <div style={{
        textAlign: 'center',
        padding: '3rem 2rem',
        backgroundColor: 'var(--bg-card)',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-light)',
        maxWidth: '440px',
        margin: '2rem auto',
        boxShadow: 'var(--shadow-subtle)'
      }}>
        <div style={{
          width: '46px',
          height: '46px',
          borderRadius: 'var(--radius-sm)',
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-light)',
          color: 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 1rem'
        }}>
          <IconStar size={20} />
        </div>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-primary)' }}>
          Memory Box is empty
        </h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: '1.6', margin: 0 }}>
          Star your favorite moments to preserve them in this quiet keepsake space.
        </p>
      </div>
    );
  }

  // Default timeline empty state
  return (
    <div style={{
      textAlign: 'center',
      padding: '3.25rem 2rem',
      backgroundColor: 'var(--bg-card)',
      borderRadius: 'var(--radius-md)',
      border: '1px solid var(--border-light)',
      maxWidth: '480px',
      margin: '2.5rem auto',
      boxShadow: 'var(--shadow-subtle)'
    }}>
      <div style={{
        width: '48px',
        height: '48px',
        borderRadius: 'var(--radius-sm)',
        backgroundColor: 'var(--bg-secondary)',
        border: '1px solid var(--border-light)',
        color: 'var(--text-muted)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '0 auto 1.15rem'
      }}>
        <IconBook size={22} />
      </div>
      <h3 style={{
        fontSize: '1.25rem',
        fontWeight: 600,
        marginBottom: '0.4rem',
        color: 'var(--text-primary)'
      }}>
        A fresh page awaits
      </h3>
      <p style={{
        color: 'var(--text-muted)',
        fontSize: '0.9rem',
        lineHeight: '1.6',
        marginBottom: '1.4rem'
      }}>
        Your diary is waiting for its first memory. Capture your thoughts, attach photos, or record an audio reflection.
      </p>
      {onAction && (
        <button
          type="button"
          onClick={onAction}
          className="btn-primary"
          style={{ padding: '0.55rem 1.25rem', fontSize: '0.875rem' }}
        >
          <IconPlus size={15} /> New Entry
        </button>
      )}
    </div>
  );
}

