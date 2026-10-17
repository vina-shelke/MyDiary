import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useTheme } from '../contexts/ThemeContext';
import { useVault } from '../contexts/VaultContext';
import { AuthImage } from './AuthImage';
import { getTodayString } from '../utils/date';
import { IconClose, IconPhoto, IconTrash, IconCalendar } from './Icons';

const AVAILABLE_MOODS = [
  { id: 'happy', label: 'Happy' },
  { id: 'calm', label: 'Calm' },
  { id: 'grateful', label: 'Grateful' },
  { id: 'sad', label: 'Sad' },
  { id: 'anxious', label: 'Anxious' },
  { id: 'hopeful', label: 'Hopeful' }
];

export function EntryEditorModal({ isOpen, entry = null, onClose, onSaved }) {
  const { pageStyle } = useTheme();
  const { isUnlocked, encryptEntryData, encryptPhoto } = useVault();

  const [entryDate, setEntryDate] = useState(getTodayString());
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');

  // Existing photos on entry (when editing)
  const [existingPhotos, setExistingPhotos] = useState([]);

  // New photos to be uploaded: [{ file, previewUrl, caption }]
  const [pendingPhotos, setPendingPhotos] = useState([]);

  // Saving states: 'idle' | 'saving' | 'saved' | 'error'
  const [saveStatus, setSaveStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState(null);
  const [isDirty, setIsDirty] = useState(false);

  // Initialize data when entry changes or modal opens
  useEffect(() => {
    if (entry) {
      setEntryDate(entry.entryDate || getTodayString());
      setTitle(entry.title || '');
      setContent(entry.content || '');
      setMood(entry.mood || '');
      setIsFavorite(entry.isFavorite || false);
      setTags(entry.tags || []);
      setExistingPhotos(entry.photos || []);
    } else {
      setEntryDate(getTodayString());
      setTitle('');
      setContent('');
      setMood('');
      setIsFavorite(false);
      setTags([]);
      setExistingPhotos([]);
    }
    setPendingPhotos([]);
    setSaveStatus('idle');
    setErrorMessage(null);
    setIsDirty(false);
  }, [entry, isOpen]);

  // Track unsaved modifications
  const handleContentChange = (val) => {
    setContent(val);
    setIsDirty(true);
  };
  const handleTitleChange = (val) => {
    setTitle(val);
    setIsDirty(true);
  };

  const handleAddTag = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const clean = tagInput.trim().replace(/^#/, '');
      if (clean && !tags.includes(clean)) {
        setTags([...tags, clean]);
        setIsDirty(true);
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter(t => t !== tagToRemove));
    setIsDirty(true);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const newItems = [];

    for (const file of files) {
      if (!allowed.includes(file.type)) {
        alert(`File "${file.name}" is not a supported image (JPEG, PNG, WebP only).`);
        continue;
      }
      if (file.size > 25 * 1024 * 1024) {
        alert(`File "${file.name}" exceeds the 25MB limit.`);
        continue;
      }

      newItems.push({
        file,
        previewUrl: URL.createObjectURL(file),
        caption: ''
      });
    }

    setPendingPhotos(prev => [...prev, ...newItems]);
    setIsDirty(true);
    e.target.value = '';
  };

  const handleRemovePendingPhoto = (index) => {
    setPendingPhotos(prev => {
      const copy = [...prev];
      URL.revokeObjectURL(copy[index].previewUrl);
      copy.splice(index, 1);
      return copy;
    });
    setIsDirty(true);
  };

  const handlePendingCaptionChange = (index, text) => {
    setPendingPhotos(prev => {
      const copy = [...prev];
      copy[index].caption = text;
      return copy;
    });
    setIsDirty(true);
  };

  const handleRemoveExistingPhoto = async (photoId) => {
    if (!window.confirm("Remove this photograph from the entry?")) return;
    try {
      await api.deletePhoto(photoId);
      setExistingPhotos(prev => prev.filter(p => p.id !== photoId));
      setIsDirty(true);
    } catch (err) {
      alert("Could not remove photo: " + err.message);
    }
  };

  const handleExistingCaptionChange = async (photoId, caption) => {
    try {
      await api.updatePhotoCaption(photoId, caption);
      setExistingPhotos(prev => prev.map(p => p.id === photoId ? { ...p, caption } : p));
    } catch (err) {
      console.error("Failed to update caption", err);
    }
  };

  const handleClose = () => {
    if (isDirty && !window.confirm("You have unsaved thoughts. Are you sure you want to discard them?")) {
      return;
    }
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() && !title.trim()) {
      setErrorMessage("Please write some thoughts before saving.");
      return;
    }

    setSaveStatus('saving');
    setErrorMessage(null);

    try {
      let payload;
      if (isUnlocked) {
        // Client-side AES-256-GCM encryption before sending to backend
        const enc = await encryptEntryData({
          entryDate,
          title: title.trim(),
          content: content.trim(),
          mood: mood || null,
          tags,
          isFavorite
        });

        payload = {
          entryDate,
          isFavorite,
          encryptedData: enc.encryptedData,
          nonce: enc.nonce,
          encryptionVersion: enc.encryptionVersion,
          // Zero plaintext sent to server/database
          title: '',
          content: '',
          mood: null,
          tags: []
        };
      } else {
        // Unencrypted entry (if vault not configured)
        payload = {
          entryDate,
          title: title.trim(),
          content: content.trim(),
          mood: mood || null,
          isFavorite,
          tags
        };
      }

      let savedEntry;
      if (entry?.id) {
        savedEntry = await api.updateEntry(entry.id, payload);
      } else {
        savedEntry = await api.createEntry(payload);
      }

      // If pending photos exist, upload them (with encryption if vault active)
      if (pendingPhotos.length > 0) {
        if (isUnlocked) {
          const files = [];
          const captions = [];
          const nonces = [];
          const metadatas = [];
          for (const p of pendingPhotos) {
            const enc = await encryptPhoto(p.file);
            files.push(new File([enc.encryptedBlob], enc.originalFilename, { type: 'application/octet-stream' }));
            nonces.push(enc.nonce);
            captions.push(p.caption || '');
            metadatas.push(JSON.stringify({ mimeType: enc.mimeType }));
          }
          await api.uploadPhotos(savedEntry.id, files, captions, nonces, metadatas);
        } else {
          const files = pendingPhotos.map(p => p.file);
          const captions = pendingPhotos.map(p => p.caption);
          await api.uploadPhotos(savedEntry.id, files, captions);
        }
      }

      setSaveStatus('saved');
      setIsDirty(false);
      setTimeout(() => {
        onSaved();
      }, 350);
    } catch (err) {
      setSaveStatus('error');
      setErrorMessage(err.message || 'Failed to save entry. Please check your connection.');
    }
  };

  if (!isOpen) return null;

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const charCount = content.length;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div
        className="modal-content"
        style={{
          maxWidth: '820px',
          width: '95vw',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          padding: '0',
          overflow: 'hidden'
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header bar */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '1.25rem 1.75rem',
          borderBottom: '1px solid var(--border-light)',
          backgroundColor: 'var(--bg-secondary)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span className="serif-title" style={{ fontSize: '1.25rem' }}>
              {entry ? 'Edit Memory' : 'New Journal Entry'}
            </span>
            {saveStatus === 'saving' && (
              <span style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', fontWeight: 500 }}>
                Saving...
              </span>
            )}
            {saveStatus === 'saved' && (
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Saved ✓
              </span>
            )}
          </div>

          <button onClick={handleClose} className="btn-ghost" aria-label="Close writing view">
            <IconClose size={20} />
          </button>
        </div>

        {/* Scrollable writing area */}
        <form onSubmit={handleSubmit} style={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          overflowY: 'auto',
          padding: '1.75rem'
        }}>
          {errorMessage && (
            <div style={{
              padding: '0.75rem 1rem',
              backgroundColor: 'rgba(178, 59, 59, 0.1)',
              border: '1px solid rgba(178, 59, 59, 0.3)',
              borderRadius: 'var(--radius-md)',
              color: '#B23B3B',
              fontSize: '0.875rem',
              marginBottom: '1.25rem'
            }}>
              {errorMessage}
            </div>
          )}

          {/* Date Selector Row */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1.25rem',
            paddingBottom: '1rem',
            borderBottom: '1px solid var(--border-light)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <IconCalendar size={18} className="text-muted" />
              <label style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                Date of Memory:
              </label>
              <input
                type="date"
                required
                value={entryDate}
                onChange={e => { setEntryDate(e.target.value); setIsDirty(true); }}
                style={{
                  padding: '0.35rem 0.65rem',
                  fontSize: '0.9rem',
                  borderRadius: 'var(--radius-sm)'
                }}
              />
              <button
                type="button"
                onClick={() => { setEntryDate(getTodayString()); setIsDirty(true); }}
                className="btn-ghost"
                style={{ fontSize: '0.8rem', textDecoration: 'underline' }}
              >
                Today
              </button>
            </div>

            {/* Favorite toggle */}
            <button
              type="button"
              onClick={() => { setIsFavorite(!isFavorite); setIsDirty(true); }}
              className="btn-ghost"
              style={{
                fontSize: '0.875rem',
                color: isFavorite ? 'var(--accent-primary)' : 'var(--text-muted)',
                gap: '0.35rem'
              }}
            >
              ★ {isFavorite ? 'Saved to Memory Box' : 'Add to Memory Box'}
            </button>
          </div>

          {/* Title Input */}
          <input
            type="text"
            placeholder="A title for this memory (optional)..."
            value={title}
            onChange={e => handleTitleChange(e.target.value)}
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: '1.6rem',
              fontWeight: 500,
              border: 'none',
              padding: '0.5rem 0',
              marginBottom: '1rem',
              color: 'var(--text-primary)',
              borderRadius: 0,
              borderBottom: '1px solid transparent',
              outline: 'none'
            }}
          />

          {/* Main Writing Area with Paper Style */}
          <div className={`paper-${pageStyle}`} style={{
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-light)',
            padding: '1.25rem',
            marginBottom: '1.5rem',
            flex: 1,
            display: 'flex',
            flexDirection: 'column'
          }}>
            <textarea
              required
              placeholder="What happened today? Write your honest thoughts, impressions, and moments..."
              value={content}
              onChange={e => handleContentChange(e.target.value)}
              style={{
                width: '100%',
                minHeight: '260px',
                border: 'none',
                background: 'transparent',
                resize: 'vertical',
                fontSize: '1.05rem',
                lineHeight: pageStyle === 'lined' ? '32px' : '1.75',
                color: 'var(--text-primary)',
                outline: 'none',
                padding: 0
              }}
            />
            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '1rem',
              fontSize: '0.75rem',
              color: 'var(--text-faint)',
              marginTop: '0.5rem',
              userSelect: 'none'
            }}>
              <span>{wordCount} words</span>
              <span>{charCount} characters</span>
            </div>
          </div>

          {/* Optional Mood Selection */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
              How did you feel? <span className="text-muted">(Optional)</span>
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => { setMood(''); setIsDirty(true); }}
                style={{
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: !mood ? 'var(--bg-tertiary)' : 'transparent',
                  color: !mood ? 'var(--text-primary)' : 'var(--text-muted)'
                }}
              >
                None
              </button>
              {AVAILABLE_MOODS.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => { setMood(m.id); setIsDirty(true); }}
                  style={{
                    padding: '0.35rem 0.85rem',
                    fontSize: '0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid',
                    borderColor: mood === m.id ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    backgroundColor: mood === m.id ? 'var(--accent-tint)' : 'transparent',
                    color: mood === m.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    fontWeight: mood === m.id ? 600 : 400
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Tags */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
              Tags <span className="text-muted">(Optional — press Enter or comma to add)</span>
            </label>
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.4rem 0.6rem',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-card)'
            }}>
              {tags.map(tag => (
                <span
                  key={tag}
                  className="badge-tag"
                  style={{ gap: '0.35rem', cursor: 'pointer' }}
                  onClick={() => handleRemoveTag(tag)}
                  title="Click to remove tag"
                >
                  #{tag} ✕
                </span>
              ))}
              <input
                type="text"
                placeholder={tags.length === 0 ? "Add tags e.g. travel, family, nature..." : "Add tag..."}
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={handleAddTag}
                style={{
                  border: 'none',
                  outline: 'none',
                  padding: '0.2rem 0.4rem',
                  fontSize: '0.875rem',
                  flex: 1,
                  minWidth: '140px'
                }}
              />
            </div>
          </div>

          {/* Photo Memories Attachment Section */}
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Photographs <span className="text-muted">(Optional — JPEG, PNG, WebP)</span>
              </label>
              <label className="btn-secondary" style={{ cursor: 'pointer', padding: '0.4rem 0.85rem', fontSize: '0.825rem' }}>
                <IconPhoto size={16} /> Attach Photos
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                />
              </label>
            </div>

            {/* List of Photos (Existing & Pending) */}
            {(existingPhotos.length > 0 || pendingPhotos.length > 0) && (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                gap: '1rem',
                marginTop: '0.75rem'
              }}>
                {/* Existing Photos */}
                {existingPhotos.map(photo => (
                  <div key={photo.id} style={{
                    position: 'relative',
                    border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-sm)',
                    overflow: 'hidden',
                    backgroundColor: 'var(--bg-secondary)',
                    padding: '0.5rem'
                  }}>
                    <AuthImage
                      src={photo.url}
                      alt={photo.caption || photo.originalFilename}
                      isEncrypted={photo.isEncrypted}
                      nonce={photo.nonce}
                      mimeType={photo.mimeType}
                      style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                    />
                    <input
                      type="text"
                      placeholder="Add caption..."
                      defaultValue={photo.caption || ''}
                      onBlur={e => handleExistingCaptionChange(photo.id, e.target.value)}
                      style={{
                        width: '100%',
                        fontSize: '0.75rem',
                        marginTop: '0.4rem',
                        padding: '0.25rem 0.4rem'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveExistingPhoto(photo.id)}
                      style={{
                        position: 'absolute',
                        top: '0.75rem',
                        right: '0.75rem',
                        background: 'rgba(0,0,0,0.65)',
                        color: '#FFFFFF',
                        borderRadius: '50%',
                        padding: '0.3rem',
                        cursor: 'pointer'
                      }}
                      title="Delete photo"
                    >
                      <IconTrash size={14} />
                    </button>
                  </div>
                ))}

                {/* Pending Photos */}
                {pendingPhotos.map((photo, idx) => (
                  <div key={idx} style={{
                    position: 'relative',
                    border: '1px dashed var(--accent-primary)',
                    borderRadius: 'var(--radius-sm)',
                    overflow: 'hidden',
                    backgroundColor: 'var(--bg-secondary)',
                    padding: '0.5rem'
                  }}>
                    <img
                      src={photo.previewUrl}
                      alt="Upload preview"
                      style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                    />
                    <input
                      type="text"
                      placeholder="Add caption..."
                      value={photo.caption}
                      onChange={e => handlePendingCaptionChange(idx, e.target.value)}
                      style={{
                        width: '100%',
                        fontSize: '0.75rem',
                        marginTop: '0.4rem',
                        padding: '0.25rem 0.4rem'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePendingPhoto(idx)}
                      style={{
                        position: 'absolute',
                        top: '0.75rem',
                        right: '0.75rem',
                        background: 'rgba(0,0,0,0.65)',
                        color: '#FFFFFF',
                        borderRadius: '50%',
                        padding: '0.3rem',
                        cursor: 'pointer'
                      }}
                      title="Remove attachment"
                    >
                      <IconTrash size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action buttons footer */}
          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '0.75rem',
            paddingTop: '1.25rem',
            borderTop: '1px solid var(--border-light)'
          }}>
            <button type="button" onClick={handleClose} className="btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saveStatus === 'saving'}
              className="btn-primary"
            >
              {saveStatus === 'saving' ? 'Saving memory...' : (entry ? 'Update Entry' : 'Save Memory')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
