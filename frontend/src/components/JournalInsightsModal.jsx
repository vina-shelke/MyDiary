import React, { useState, useMemo } from 'react';
import { computeJournalInsights } from '../utils/insights';
import { formatEntryDate } from '../utils/date';
import { IconClose, IconBarChart, IconFlame, IconSparkles } from './Icons';

export function JournalInsightsModal({ isOpen, onClose, entries = [], onSelectEntry }) {
  const [timeframe, setTimeframe] = useState('year'); // 'month' | 'year' | 'all'

  const insights = useMemo(
    () => computeJournalInsights(entries, timeframe),
    [entries, timeframe]
  );

  if (!isOpen) return null;

  const maxWeekdayCount = Math.max(1, ...insights.weekdayCadence.map(w => w.count));

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1120 }}>
      <div
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-label="Journal Insights"
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: '860px',
          width: '96vw',
          maxHeight: '90dvh',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden'
        }}
      >
        {/* Header */}
        <div style={{
          padding: '1.15rem 1.5rem',
          borderBottom: '1px solid var(--border-light)',
          backgroundColor: 'var(--bg-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--accent-tint)',
              color: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <IconBarChart size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                Journal Insights &amp; Keepsake Wrapped
              </h2>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
                Computed locally in your browser from your decrypted memories
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div className="segmented-control">
              {[
                { id: 'month', label: 'This Month' },
                { id: 'year', label: 'This Year' },
                { id: 'all', label: 'All Time' }
              ].map(tf => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setTimeframe(tf.id)}
                  className={`segmented-item ${timeframe === tf.id ? 'active' : ''}`}
                  style={{ fontSize: '0.78rem', padding: '0.3rem 0.7rem' }}
                >
                  {tf.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={onClose} className="btn-ghost" aria-label="Close insights" style={{ padding: '0.35rem' }}>
              <IconClose size={20} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 'clamp(1rem, 3vw, 1.75rem)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Hero Stat Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 145px), 1fr))', gap: '0.9rem' }}>
            {[
              { label: 'Memories Written', value: insights.totalEntries, sub: `${insights.activeDays} active days` },
              { label: 'Total Words', value: insights.totalWords.toLocaleString(), sub: `~${insights.avgWords} words / entry` },
              { label: 'Longest Streak', value: `${insights.longestStreak}d`, sub: `Current: ${insights.currentStreak}d`, icon: <IconFlame size={14} /> },
              { label: 'Media Keepsakes', value: insights.totalPhotos + insights.totalAudio + insights.totalDrawings, sub: `${insights.totalPhotos} photos · ${insights.totalAudio} voice` }
            ].map(stat => (
              <div
                key={stat.label}
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem'
                }}
              >
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  {stat.icon}
                  <span>{stat.label}</span>
                </div>
                <div style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0.25rem 0' }}>
                  {stat.value}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  {stat.sub}
                </div>
              </div>
            ))}
          </div>

          {/* Moods + Weekday Cadence */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '1.25rem' }}>
            {/* Top Moods */}
            <div style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', padding: '1.15rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.85rem 0', color: 'var(--text-primary)' }}>
                Emotional Landscape
              </h3>
              {insights.topMoods.length === 0 ? (
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: 0 }}>No moods recorded in this period.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {insights.topMoods.map(item => (
                    <div key={item.mood}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.2rem' }}>
                        <span style={{ textTransform: 'capitalize', fontWeight: 500, color: 'var(--text-primary)' }}>{item.mood}</span>
                        <span style={{ color: 'var(--text-muted)' }}>{item.count} ({item.percent}%)</span>
                      </div>
                      <div style={{ height: '7px', borderRadius: '99px', backgroundColor: 'var(--bg-card)', overflow: 'hidden' }}>
                        <div style={{
                          width: `${item.percent}%`,
                          height: '100%',
                          backgroundColor: `var(--mood-${item.mood}, var(--accent-primary))`,
                          borderRadius: '99px'
                        }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Weekday Cadence */}
            <div style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', padding: '1.15rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.85rem 0', color: 'var(--text-primary)' }}>
                Writing Rhythm by Day
              </h3>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '0.4rem', height: '130px', paddingTop: '0.5rem' }}>
                {insights.weekdayCadence.map(day => {
                  const pct = Math.round((day.count / maxWeekdayCount) * 100);
                  return (
                    <div key={day.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem', height: '100%', justifyContent: 'flex-end' }}>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{day.count || ''}</span>
                      <div style={{
                        width: '100%',
                        maxWidth: '28px',
                        height: `${Math.max(8, pct * 0.78)}%`,
                        borderRadius: '6px 6px 2px 2px',
                        backgroundColor: day.count > 0 ? 'var(--accent-primary)' : 'var(--border-light)',
                        opacity: day.count > 0 ? 0.85 : 0.45
                      }} />
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', fontWeight: 500 }}>{day.label}</span>
                    </div>
                  );
                })}
              </div>
              {insights.busiestMonth && (
                <div style={{ marginTop: '0.85rem', fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                  Most active month: <strong>{insights.busiestMonth}</strong> ({insights.busiestMonthCount} entries)
                </div>
              )}
            </div>
          </div>

          {/* Mood & Tag Correlations */}
          {insights.correlations.length > 0 && (
            <div style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', padding: '1.15rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.65rem 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <IconSparkles size={16} style={{ color: 'var(--accent-primary)' }} />
                <span>Gentle Mood &amp; Tag Patterns</span>
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '0.65rem' }}>
                {insights.correlations.map(corr => (
                  <div key={corr.tag} style={{
                    padding: '0.65rem 0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-light)',
                    fontSize: '0.82rem',
                    color: 'var(--text-secondary)'
                  }}>
                    Entries tagged <strong>#{corr.tag}</strong> felt{' '}
                    <strong style={{ textTransform: 'capitalize', color: `var(--mood-${corr.mood}, var(--accent-primary))` }}>
                      {corr.mood}
                    </strong>{' '}
                    {corr.ratio}% of the time ({corr.count} entries)
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Tags & Longest Reflection Highlight */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '1.25rem' }}>
            <div style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', padding: '1.15rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.75rem 0', color: 'var(--text-primary)' }}>
                Most Revisited Themes
              </h3>
              {insights.topTags.length === 0 ? (
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: 0 }}>No tags used in this period.</p>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {insights.topTags.map(t => (
                    <span key={t.tag} className="badge-tag" style={{ fontSize: '0.8rem', padding: '0.25rem 0.65rem' }}>
                      #{t.tag} ({t.count})
                    </span>
                  ))}
                </div>
              )}
            </div>

            {insights.longestEntry && (
              <div style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', padding: '1.15rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.5rem 0', color: 'var(--text-primary)' }}>
                  Deepest Reflection
                </h3>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                  {formatEntryDate(insights.longestEntry.entry.entryDate)} &middot; {insights.longestEntry.wordCount} words
                </div>
                <div style={{ fontFamily: 'var(--font-hand)', fontSize: '1.3rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.65rem' }}>
                  {insights.longestEntry.entry.title || 'Untitled Reflection'}
                </div>
                {onSelectEntry && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectEntry(insights.longestEntry.entry);
                    }}
                    className="btn-secondary"
                    style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                  >
                    Read Memory &rarr;
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
