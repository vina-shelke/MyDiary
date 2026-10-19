import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { useTheme } from '../contexts/ThemeContext';
import { useVault } from '../contexts/VaultContext';
import { AuthImage } from './AuthImage';
import { AudioRecorder } from './AudioRecorder';
import { DrawingStudioModal } from './DrawingStudioModal';
import { getTodayString } from '../utils/date';
import {
  IconClose,
  IconPhoto,
  IconTrash,
  IconCalendar,
  IconMicrophone,
  IconPencil,
  IconDiagram,
  IconChevronUp,
  IconChevronDown,
  IconBook,
  IconFileText,
  IconHeart
} from './Icons';

const AVAILABLE_MOODS = [
  { id: 'happy', label: 'Happy', color: '#F59E0B' },
  { id: 'calm', label: 'Calm', color: '#06B6D4' },
  { id: 'grateful', label: 'Grateful', color: '#EC4899' },
  { id: 'sad', label: 'Reflective', color: '#6366F1' },
  { id: 'anxious', label: 'Restless', color: '#8B5CF6' },
  { id: 'hopeful', label: 'Hopeful', color: '#10B981' }
];

export function EntryEditorModal({ isOpen, entry = null, onClose, onSaved }) {
  const { pageStyle } = useTheme();
  const { isUnlocked, encryptEntryData, encryptAttachment } = useVault();

  const [entryDate, setEntryDate] = useState(getTodayString());
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');

  // Existing attachments on entry
  const [existingAttachments, setExistingAttachments] = useState([]);

  // Pending attachments: [{ fileOrBlob, previewUrl, title, caption, attachmentType, mimeType, duration }]
  const [pendingAttachments, setPendingAttachments] = useState([]);

  // Modals for audio recorder and drawing/diagram studio
  const [isAudioOpen, setIsAudioOpen] = useState(false);
  const [drawingMode, setDrawingMode] = useState(null); // 'sketch' | 'diagram' | null

  // Saving state
  const [saveStatus, setSaveStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState(null);
  const [isDirty, setIsDirty] = useState(false);

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  // Initialize data
  useEffect(() => {
    if (entry) {
      setEntryDate(entry.entryDate || getTodayString());
      setTitle(entry.title || '');
      setContent(entry.content || '');
      setMood(entry.mood || '');
      setIsFavorite(entry.isFavorite || false);
      setTags(entry.tags || []);
      setExistingAttachments(entry.photos || []);
    } else {
      setEntryDate(getTodayString());
      setTitle('');
      setContent('');
      setMood('');
      setIsFavorite(false);
      setTags([]);
      setExistingAttachments([]);
    }
    setPendingAttachments([]);
    setSaveStatus('idle');
    setErrorMessage(null);
    setIsDirty(false);
  }, [entry, isOpen]);

  // Clean up ObjectURLs on unmount or reset
  useEffect(() => {
    return () => {
      pendingAttachments.forEach(att => {
        if (att.previewUrl) URL.revokeObjectURL(att.previewUrl);
      });
    };
  }, []);

  const handleTitleChange = (val) => {
    setTitle(val);
    setIsDirty(true);
  };

  const handleContentChange = (val) => {
    setContent(val);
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

  // 1. Photos Select Handler
  const handlePhotoSelect = (e) => {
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
        fileOrBlob: file,
        previewUrl: URL.createObjectURL(file),
        title: file.name,
        caption: '',
        attachmentType: 'photo',
        mimeType: file.type || 'image/jpeg'
      });
    }

    setPendingAttachments(prev => [...prev, ...newItems]);
    setIsDirty(true);
    e.target.value = '';
  };

  // 2. Audio Recording Attached Handler
  const handleSaveAudioRecording = (rec) => {
    setPendingAttachments(prev => [
      ...prev,
      {
        fileOrBlob: rec.blob,
        previewUrl: rec.previewUrl,
        title: rec.title,
        caption: rec.caption,
        attachmentType: 'audio',
        mimeType: rec.mimeType,
        duration: rec.duration
      }
    ]);
    setIsDirty(true);
  };

  // 3. Drawing / Diagram Attached Handler
  const handleSaveDrawing = (draw) => {
    setPendingAttachments(prev => [
      ...prev,
      {
        fileOrBlob: draw.blob,
        previewUrl: draw.previewUrl,
        title: draw.title,
        caption: draw.caption,
        attachmentType: draw.attachmentType, // 'drawing' | 'diagram'
        mimeType: draw.mimeType
      }
    ]);
    setIsDirty(true);
  };

  // Remove pending attachment
  const handleRemovePending = (index) => {
    setPendingAttachments(prev => {
      const copy = [...prev];
      if (copy[index]?.previewUrl) {
        URL.revokeObjectURL(copy[index].previewUrl);
      }
      copy.splice(index, 1);
      return copy;
    });
    setIsDirty(true);
  };

  // Remove existing attachment
  const handleRemoveExisting = async (id) => {
    if (!window.confirm('Delete this attachment from the memory?')) return;
    try {
      await api.deleteAttachment(id);
      setExistingAttachments(prev => prev.filter(a => a.id !== id));
      setIsDirty(true);
    } catch (err) {
      alert('Could not delete attachment: ' + err.message);
    }
  };

  // Update caption on pending attachment
  const handlePendingCaptionChange = (index, val) => {
    setPendingAttachments(prev => {
      const copy = [...prev];
      copy[index].caption = val;
      return copy;
    });
    setIsDirty(true);
  };

  // Update caption on existing attachment
  const handleExistingCaptionChange = async (id, caption) => {
    try {
      await api.updatePhotoCaption(id, caption);
      setExistingAttachments(prev => prev.map(a => a.id === id ? { ...a, caption } : a));
    } catch (err) {
      console.error('Failed to update caption', err);
    }
  };

  // Reorder pending attachments (move index up/down)
  const movePending = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= pendingAttachments.length) return;
    setPendingAttachments(prev => {
      const copy = [...prev];
      const [item] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, item);
      return copy;
    });
    setIsDirty(true);
  };

  // Reorder existing attachments
  const moveExisting = async (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= existingAttachments.length) return;
    const copy = [...existingAttachments];
    const [item] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, item);
    setExistingAttachments(copy);
    setIsDirty(true);

    if (entry?.id) {
      try {
        const ids = copy.map(a => a.id);
        await api.reorderAttachments(entry.id, ids);
      } catch (err) {
        console.error('Failed to save attachment order', err);
      }
    }
  };

  const handleClose = () => {
    if (isDirty && !window.confirm('You have unsaved changes. Discard memory edits?')) {
      return;
    }
    onClose();
  };

  // Save full memory entry with E2EE
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() && !title.trim() && pendingAttachments.length === 0 && existingAttachments.length === 0) {
      setErrorMessage('Please write some thoughts, record audio, or attach drawings/photos before saving.');
      return;
    }

    setSaveStatus('saving');
    setErrorMessage(null);

    try {
      let payload;
      if (isUnlocked) {
        // Client-side AES-256-GCM encryption before sending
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
          title: '',
          content: '',
          mood: null,
          tags: []
        };
      } else {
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

      // Upload pending attachments (with client-side encryption if vault unlocked)
      if (pendingAttachments.length > 0) {
        const files = [];
        const captions = [];
        const nonces = [];
        const encryptedMetadataList = [];
        const types = [];
        const displayOrders = [];

        const startOrder = existingAttachments.length;

        for (let i = 0; i < pendingAttachments.length; i++) {
          const item = pendingAttachments[i];
          const currentOrder = startOrder + i;

          if (isUnlocked) {
            // Client-side AES-256-GCM encryption for this attachment
            const enc = await encryptAttachment(
              item.fileOrBlob,
              item.title,
              item.mimeType,
              {
                caption: item.caption,
                duration: item.duration || 0,
                type: item.attachmentType
              }
            );

            files.push(new File([enc.encryptedBlob], `${item.attachmentType}_${Date.now()}.bin`, {
              type: 'application/octet-stream'
            }));
            nonces.push(enc.nonce);
            captions.push(''); // Zero plaintext caption
            encryptedMetadataList.push(enc.encryptedMetadata);
            types.push(item.attachmentType);
            displayOrders.push(currentOrder);
          } else {
            // Plaintext fallback only if no vault configured
            files.push(item.fileOrBlob);
            nonces.push('');
            captions.push(item.caption || '');
            encryptedMetadataList.push(JSON.stringify({ type: item.attachmentType }));
            types.push(item.attachmentType);
            displayOrders.push(currentOrder);
          }
        }

        await api.uploadAttachments(
          savedEntry.id,
          files,
          captions,
          nonces,
          encryptedMetadataList,
          types,
          displayOrders
        );
      }

      setSaveStatus('saved');
      setIsDirty(false);
      setTimeout(() => {
        onSaved();
      }, 350);
    } catch (err) {
      setSaveStatus('error');
      setErrorMessage(err.message || 'Failed to save entry. Please verify your connection.');
    }
  };

  if (!isOpen) return null;

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const charCount = content.length;
  const totalAttachments = existingAttachments.length + pendingAttachments.length;

  return (
    <>
      <div className="modal-overlay" onClick={handleClose}>
        <div
          className="modal-content"
          style={{
            maxWidth: '860px',
            width: '95vw',
            maxHeight: '94vh',
            display: 'flex',
            flexDirection: 'column',
            padding: 0,
            overflow: 'hidden'
          }}
          onClick={e => e.stopPropagation()}
        >
          {/* Header Bar */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1.25rem 1.75rem',
            borderBottom: '1px solid var(--border-light)',
            backgroundColor: 'var(--bg-secondary)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <IconBook size={20} className="text-muted" />
              <h3 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                {entry ? 'Edit Memory' : 'New Memory'}
              </h3>
              {saveStatus === 'saving' && (
                <span className="badge-tag" style={{ color: 'var(--accent-color)', fontWeight: 600 }}>
                  Encrypting & Saving...
                </span>
              )}
              {saveStatus === 'saved' && (
                <span className="badge-tag" style={{ color: 'var(--accent-color)', fontWeight: 600 }}>
                  Saved
                </span>
              )}
            </div>

            <button type="button" onClick={handleClose} className="btn-ghost" aria-label="Close writing view" style={{ borderRadius: 'var(--radius-pill)', padding: '0.35rem' }}>
              <IconClose size={20} />
            </button>
          </div>

          {/* Memory Studio Quick Toolbar */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start',
            gap: '0.4rem',
            padding: '0.65rem 1.75rem',
            backgroundColor: 'var(--bg-card)',
            borderBottom: '1px solid var(--border-light)',
            overflowX: 'auto'
          }}>
            <button
              type="button"
              onClick={() => textareaRef.current?.focus()}
              className="btn-ghost"
              style={{
                fontSize: '0.825rem',
                gap: '0.4rem',
                padding: '0.35rem 0.75rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-light)',
                backgroundColor: 'var(--bg-secondary)',
                fontWeight: 500
              }}
              title="Focus writing view"
            >
              <IconFileText size={14} /> Note
            </button>

            <button
              type="button"
              onClick={() => setIsAudioOpen(true)}
              className="btn-ghost"
              style={{
                fontSize: '0.825rem',
                gap: '0.4rem',
                padding: '0.35rem 0.75rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-light)',
                backgroundColor: 'var(--bg-secondary)',
                fontWeight: 500
              }}
              title="Record voice note"
            >
              <IconMicrophone size={14} /> Voice Note
            </button>

            <button
              type="button"
              onClick={() => setDrawingMode('sketch')}
              className="btn-ghost"
              style={{
                fontSize: '0.825rem',
                gap: '0.4rem',
                padding: '0.35rem 0.75rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-light)',
                backgroundColor: 'var(--bg-secondary)',
                fontWeight: 500
              }}
              title="Open drawing & sketch canvas"
            >
              <IconPencil size={14} /> Sketch
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-ghost"
              style={{
                fontSize: '0.825rem',
                gap: '0.4rem',
                padding: '0.35rem 0.75rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-light)',
                backgroundColor: 'var(--bg-secondary)',
                fontWeight: 500
              }}
              title="Attach photos"
            >
              <IconPhoto size={14} /> Photos
            </button>

            <button
              type="button"
              onClick={() => setDrawingMode('diagram')}
              className="btn-ghost"
              style={{
                fontSize: '0.825rem',
                gap: '0.4rem',
                padding: '0.35rem 0.75rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-light)',
                backgroundColor: 'var(--bg-secondary)',
                fontWeight: 500
              }}
              title="Create mind map or visual diagram"
            >
              <IconDiagram size={14} /> Diagram
            </button>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handlePhotoSelect}
              style={{ display: 'none' }}
            />
          </div>

          {/* Scrollable Form Body */}
          <form onSubmit={handleSubmit} style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            overflowY: 'auto',
            padding: '1.75rem'
          }}>
            {errorMessage && (
              <div style={{
                padding: '0.75rem 1.25rem',
                backgroundColor: 'rgba(224, 82, 82, 0.1)',
                border: '1.5px solid rgba(224, 82, 82, 0.3)',
                borderRadius: 'var(--radius-md)',
                color: '#E05252',
                fontSize: '0.875rem',
                marginBottom: '1.25rem',
                fontWeight: 500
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
                <IconCalendar size={16} className="text-muted" />
                <label style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Date of memory:
                </label>
                <input
                  type="date"
                  required
                  value={entryDate}
                  onChange={e => { setEntryDate(e.target.value); setIsDirty(true); }}
                  style={{
                    padding: '0.35rem 0.75rem',
                    fontSize: '0.85rem',
                    borderRadius: 'var(--radius-sm)'
                  }}
                />
                <button
                  type="button"
                  onClick={() => { setEntryDate(getTodayString()); setIsDirty(true); }}
                  className="btn-ghost"
                  style={{ fontSize: '0.825rem', color: 'var(--accent-primary)', fontWeight: 500 }}
                >
                  Today
                </button>
              </div>

              {/* Memory Box favorite toggle */}
              <button
                type="button"
                onClick={() => { setIsFavorite(!isFavorite); setIsDirty(true); }}
                className="btn-ghost"
                style={{
                  fontSize: '0.85rem',
                  color: isFavorite ? '#E11D48' : 'var(--text-muted)',
                  gap: '0.45rem',
                  borderRadius: 'var(--radius-pill)',
                  fontWeight: 500
                }}
              >
                <IconHeart size={16} filled={isFavorite} />
                <span>{isFavorite ? 'Saved in Memory Box' : 'Save to Memory Box'}</span>
              </button>
            </div>

            {/* Title Input */}
            <input
              type="text"
              placeholder="Title (optional)"
              value={title}
              onChange={e => handleTitleChange(e.target.value)}
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: '1.35rem',
                fontWeight: 600,
                border: 'none',
                padding: '0.5rem 0',
                marginBottom: '1rem',
                color: 'var(--text-primary)',
                borderRadius: 0,
                borderBottom: '1px solid transparent',
                outline: 'none',
                boxShadow: 'none'
              }}
            />

            {/* Written Thoughts Area with Paper Styling */}
            <div className={`paper-${pageStyle}`} style={{
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-light)',
              padding: '1.5rem',
              marginBottom: '1.5rem',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              boxShadow: 'var(--shadow-subtle)'
            }}>
              <textarea
                ref={textareaRef}
                placeholder="Write your thoughts, reflections, or moments here..."
                value={content}
                onChange={e => handleContentChange(e.target.value)}
                style={{
                  width: '100%',
                  minHeight: '220px',
                  border: 'none',
                  background: 'transparent',
                  resize: 'vertical',
                  fontSize: '1.02rem',
                  lineHeight: pageStyle === 'lined' ? '32px' : '1.75',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  padding: 0,
                  boxShadow: 'none',
                  fontFamily: 'var(--font-serif)'
                }}
              />
              <div style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '1rem',
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                marginTop: '0.5rem',
                userSelect: 'none'
              }}>
                <span>{wordCount} words</span>
                <span>{charCount} characters</span>
              </div>
            </div>

            {/* Mood Selection */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem', fontWeight: 500 }}>
                Mood (Optional)
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                <button
                  type="button"
                  onClick={() => { setMood(''); setIsDirty(true); }}
                  style={{
                    padding: '0.3rem 0.85rem',
                    fontSize: '0.85rem',
                    borderRadius: 'var(--radius-pill)',
                    border: '1px solid var(--border-light)',
                    backgroundColor: !mood ? 'var(--accent-subtle)' : 'var(--bg-secondary)',
                    color: !mood ? 'var(--accent-color)' : 'var(--text-muted)',
                    fontWeight: !mood ? 600 : 400,
                    cursor: 'pointer'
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
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      padding: '0.3rem 0.85rem',
                      fontSize: '0.85rem',
                      borderRadius: 'var(--radius-pill)',
                      border: '1px solid',
                      borderColor: mood === m.id ? 'var(--accent-color)' : 'var(--border-light)',
                      backgroundColor: mood === m.id ? 'var(--accent-subtle)' : 'var(--bg-secondary)',
                      color: mood === m.id ? 'var(--accent-color)' : 'var(--text-primary)',
                      fontWeight: mood === m.id ? 600 : 400,
                      cursor: 'pointer'
                    }}
                  >
                    <span style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: m.color,
                      display: 'inline-block'
                    }} />
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Tags Input */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                Tags <span className="text-muted">(Optional — press Enter or comma)</span>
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
                    style={{ gap: '0.35rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                    onClick={() => handleRemoveTag(tag)}
                    title="Click to remove tag"
                  >
                    <span>#{tag}</span>
                    <IconClose size={12} />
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

            {/* Multi-Modal Attached Memories Section */}
            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Attached Media ({totalAttachments})
                  <span style={{ fontWeight: 400, fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: '0.5rem' }}>
                    Voice notes, drawings, photos, diagrams
                  </span>
                </label>
              </div>

              {totalAttachments === 0 ? (
                <div style={{
                  padding: '1.25rem',
                  border: '1px dashed var(--border-light)',
                  borderRadius: 'var(--radius-md)',
                  textAlign: 'center',
                  fontSize: '0.85rem',
                  color: 'var(--text-muted)',
                  backgroundColor: 'var(--bg-secondary)'
                }}>
                  No media attached yet. Use the toolbar above to record voice notes, draw sketches, add mind maps, or attach photos.
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                  gap: '1rem',
                  marginTop: '0.5rem'
                }}>
                  {/* Existing Attachments */}
                  {existingAttachments.map((att, idx) => {
                    const type = att.attachmentType || 'photo';
                    return (
                      <div key={att.id} style={{
                        position: 'relative',
                        border: '1px solid var(--border-light)',
                        borderRadius: 'var(--radius-sm)',
                        overflow: 'hidden',
                        backgroundColor: 'var(--bg-secondary)',
                        padding: '0.5rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.4rem'
                      }}>
                        {/* Type badge and reordering */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{
                            fontSize: '0.7rem',
                            textTransform: 'uppercase',
                            fontWeight: 600,
                            letterSpacing: '0.05em',
                            color: 'var(--accent-color)',
                            backgroundColor: 'var(--accent-subtle)',
                            padding: '0.2rem 0.5rem',
                            borderRadius: '4px'
                          }}>
                            {type === 'audio' ? 'Voice Note' : type === 'drawing' ? 'Drawing' : type === 'diagram' ? 'Diagram' : 'Photo'}
                          </span>

                          <div style={{ display: 'flex', gap: '0.2rem' }}>
                            <button
                              type="button"
                              onClick={() => moveExisting(idx, idx - 1)}
                              disabled={idx === 0}
                              className="btn-ghost"
                              style={{ padding: '0.2rem', opacity: idx === 0 ? 0.3 : 1 }}
                              title="Move Left/Up"
                            >
                              <IconChevronUp size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveExisting(idx, idx + 1)}
                              disabled={idx === existingAttachments.length - 1}
                              className="btn-ghost"
                              style={{ padding: '0.2rem', opacity: idx === existingAttachments.length - 1 ? 0.3 : 1 }}
                              title="Move Right/Down"
                            >
                              <IconChevronDown size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveExisting(att.id)}
                              className="btn-ghost"
                              style={{ padding: '0.2rem', color: '#B23B3B' }}
                              title="Delete attachment"
                            >
                              <IconTrash size={14} />
                            </button>
                          </div>
                        </div>

                        {/* Media Preview */}
                        {type === 'audio' ? (
                          <div style={{
                            height: '90px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: 'var(--bg-card)',
                            borderRadius: 'var(--radius-sm)',
                            color: 'var(--accent-color)'
                          }}>
                            <IconMicrophone size={32} />
                          </div>
                        ) : (
                          <AuthImage
                            src={att.url}
                            alt={att.caption || att.originalFilename}
                            isEncrypted={att.isEncrypted}
                            nonce={att.nonce}
                            mimeType={att.mimeType}
                            style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                          />
                        )}

                        {/* Caption input */}
                        <input
                          type="text"
                          placeholder="Caption or description..."
                          defaultValue={att.caption || ''}
                          onBlur={e => handleExistingCaptionChange(att.id, e.target.value)}
                          style={{
                            width: '100%',
                            fontSize: '0.75rem',
                            padding: '0.25rem 0.4rem'
                          }}
                        />
                      </div>
                    );
                  })}

                  {/* Pending Attachments */}
                  {pendingAttachments.map((att, idx) => {
                    const type = att.attachmentType || 'photo';
                    return (
                      <div key={idx} style={{
                        position: 'relative',
                        border: '1px dashed var(--accent-color)',
                        borderRadius: 'var(--radius-sm)',
                        overflow: 'hidden',
                        backgroundColor: 'var(--bg-secondary)',
                        padding: '0.5rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.4rem'
                      }}>
                        {/* Type badge and controls */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{
                            fontSize: '0.7rem',
                            textTransform: 'uppercase',
                            fontWeight: 600,
                            letterSpacing: '0.05em',
                            color: 'var(--accent-color)',
                            backgroundColor: 'var(--accent-subtle)',
                            padding: '0.2rem 0.5rem',
                            borderRadius: '4px'
                          }}>
                            {type === 'audio' ? 'New Audio' : type === 'drawing' ? 'New Drawing' : type === 'diagram' ? 'New Diagram' : 'New Photo'}
                          </span>

                          <div style={{ display: 'flex', gap: '0.2rem' }}>
                            <button
                              type="button"
                              onClick={() => movePending(idx, idx - 1)}
                              disabled={idx === 0}
                              className="btn-ghost"
                              style={{ padding: '0.2rem', opacity: idx === 0 ? 0.3 : 1 }}
                              title="Move Left/Up"
                            >
                              <IconChevronUp size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => movePending(idx, idx + 1)}
                              disabled={idx === pendingAttachments.length - 1}
                              className="btn-ghost"
                              style={{ padding: '0.2rem', opacity: idx === pendingAttachments.length - 1 ? 0.3 : 1 }}
                              title="Move Right/Down"
                            >
                              <IconChevronDown size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemovePending(idx)}
                              className="btn-ghost"
                              style={{ padding: '0.2rem', color: '#B23B3B' }}
                              title="Remove"
                            >
                              <IconTrash size={14} />
                            </button>
                          </div>
                        </div>

                        {/* Preview */}
                        {type === 'audio' ? (
                          <div style={{
                            padding: '0.5rem',
                            backgroundColor: 'var(--bg-card)',
                            borderRadius: 'var(--radius-sm)'
                          }}>
                            <div style={{ fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                              {att.title || 'Voice Note'}
                            </div>
                            <audio controls src={att.previewUrl} style={{ width: '100%', height: '32px' }} />
                          </div>
                        ) : (
                          <img
                            src={att.previewUrl}
                            alt="Preview"
                            style={{ width: '100%', height: '110px', objectFit: 'contain', backgroundColor: '#FCFBF8', borderRadius: 'var(--radius-sm)' }}
                          />
                        )}

                        <input
                          type="text"
                          placeholder="Caption or description..."
                          value={att.caption || ''}
                          onChange={e => handlePendingCaptionChange(idx, e.target.value)}
                          style={{
                            width: '100%',
                            fontSize: '0.75rem',
                            padding: '0.25rem 0.4rem'
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Action Buttons Footer */}
            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.75rem',
              paddingTop: '1.25rem',
              borderTop: '1px solid var(--border-light)'
            }}>
              <button type="button" onClick={handleClose} className="btn-secondary" style={{ padding: '0.65rem 1.4rem' }}>
                Cancel
              </button>
              <button
                type="submit"
                disabled={saveStatus === 'saving'}
                className="btn-primary"
                style={{ padding: '0.65rem 1.6rem' }}
              >
                {saveStatus === 'saving' ? 'Saving...' : (entry ? 'Update Memory' : 'Save Memory')}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Voice Recorder Modal */}
      <AudioRecorder
        isOpen={isAudioOpen}
        onClose={() => setIsAudioOpen(false)}
        onSaveRecording={handleSaveAudioRecording}
      />

      {/* Drawing / Diagram Studio Modal */}
      <DrawingStudioModal
        isOpen={!!drawingMode}
        initialMode={drawingMode || 'sketch'}
        onClose={() => setDrawingMode(null)}
        onSaveDrawing={handleSaveDrawing}
      />
    </>
  );
}
