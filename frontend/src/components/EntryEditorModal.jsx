import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { useTheme } from '../contexts/ThemeContext';
import { useVault } from '../contexts/VaultContext';
import { AuthImage } from './AuthImage';
import { AudioRecorder } from './AudioRecorder';
import { DrawingStudioModal } from './DrawingStudioModal';
import { WallpaperLayer } from './WallpaperLayer';
import { getTodayString } from '../utils/date';
import { getDailyPrompt, getRandomPrompt } from '../utils/prompts';
import { ambientAudio } from '../utils/ambientAudio';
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
  IconHeart,
  IconSparkles,
  IconRefresh,
  IconMaximize,
  IconMinimize,
  IconWaxSeal,
  IconShield,
  IconHeadphones,
  IconVolume,
  IconVolumeOff
} from './Icons';

const WAX_SEAL_OPTIONS = [
  { id: 'ruby', label: 'Ruby Keepsake', color: '#B91C1C', text: '#FEF3C7', desc: 'Sacred or intimate memory' },
  { id: 'sage', label: 'Emerald Sage', color: '#2E5624', text: '#ECFDF5', desc: 'Gratitude, nature & growth' },
  { id: 'midnight', label: 'Midnight Blue', color: '#1E293B', text: '#E2E8F0', desc: 'Late night thoughts & dreams' },
  { id: 'amber', label: 'Golden Amber', color: '#B45309', text: '#FFFBEB', desc: 'Milestone, achievement & joy' },
  { id: 'rose', label: 'Dusty Rose', color: '#BE185D', text: '#FDF2F8', desc: 'Love, tenderness & soft moments' },
  { id: 'terracotta', label: 'Terracotta', color: '#9A3412', text: '#FFF7ED', desc: 'Daily rhythm & grounded thought' }
];

const AVAILABLE_MOODS = [
  { id: 'happy', label: 'Happy', color: '#F59E0B' },
  { id: 'calm', label: 'Calm', color: '#06B6D4' },
  { id: 'grateful', label: 'Grateful', color: '#EC4899' },
  { id: 'sad', label: 'Reflective', color: '#6366F1' },
  { id: 'anxious', label: 'Restless', color: '#8B5CF6' },
  { id: 'hopeful', label: 'Hopeful', color: '#10B981' }
];

export function EntryEditorModal({ isOpen, entry = null, onClose, onSaved }) {
  const { pageStyle, effectiveWallpaper, activeWallpaperVisuals } = useTheme();
  const { isUnlocked, encryptEntryData, encryptAttachment } = useVault();

  const [entryDate, setEntryDate] = useState(getTodayString());
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');

  const [sealedUntil, setSealedUntil] = useState('');
  const [waxSeal, setWaxSeal] = useState(entry?.waxSeal || null);
  const [isRuled, setIsRuled] = useState(pageStyle === 'lined');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentPrompt, setCurrentPrompt] = useState(null);
  const [promptDismissed, setPromptDismissed] = useState(false);
  const [ambientSound, setAmbientSound] = useState('none');
  const [ambientVol, setAmbientVol] = useState(50);
  const [isSoundMenuOpen, setIsSoundMenuOpen] = useState(false);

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
  const fullscreenTextareaRef = useRef(null);
  const prevOpenRef = useRef(false);
  const prevEntryIdRef = useRef(null);

  // Initialize data strictly when opened or when switching entry, never during active typing
  useEffect(() => {
    const justOpened = isOpen && !prevOpenRef.current;
    const entryChanged = (entry?.id || null) !== prevEntryIdRef.current;

    if (justOpened || entryChanged) {
      if (entry) {
        setEntryDate(entry.entryDate || getTodayString());
        setTitle(entry.title || '');
        setContent(entry.content || '');
        setMood(entry.mood || '');
        setIsFavorite(entry.isFavorite || false);
        setTags(entry.tags || []);
        setExistingAttachments(entry.photos || []);
        setSealedUntil(entry.sealedUntil || '');
        const waxSealMatch = !entry.waxSeal && entry.content ? entry.content.match(/<!--waxSeal:(.*?)-->/) : null;
        setWaxSeal(entry.waxSeal || (waxSealMatch ? waxSealMatch[1] : null));
      } else {
        setEntryDate(getTodayString());
        setTitle('');
        setContent('');
        setMood('');
        setIsFavorite(false);
        setTags([]);
        setExistingAttachments([]);
        setSealedUntil('');
        setWaxSeal(null);
        if (!promptDismissed) {
          setCurrentPrompt(getDailyPrompt());
        }
      }
      setPendingAttachments([]);
      setSaveStatus('idle');
      setErrorMessage(null);
      setIsDirty(false);
      setIsFullscreen(false);
    }

    prevOpenRef.current = isOpen;
    prevEntryIdRef.current = entry?.id || null;
  }, [isOpen, entry?.id]);

  // Clean up ObjectURLs and ambient audio on unmount or reset
  useEffect(() => {
    return () => {
      pendingAttachments.forEach(att => {
        if (att.previewUrl) URL.revokeObjectURL(att.previewUrl);
      });
      ambientAudio.stop();
    };
  }, []);

  // Handle ESC key for exiting fullscreen distraction-free mode
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  const handleAmbientSoundChange = (type) => {
    setAmbientSound(type);
    if (type === 'none') {
      ambientAudio.stop();
    } else {
      ambientAudio.play(type);
    }
  };

  const handleVolumeChange = (newVol) => {
    setAmbientVol(newVol);
    ambientAudio.setVolume(newVol / 100);
  };

  const handleUsePrompt = () => {
    if (!currentPrompt) return;
    if (!title.trim()) {
      setTitle(currentPrompt.text);
    } else {
      setContent(prev => (prev ? `${prev}\n\n${currentPrompt.text}\n` : `${currentPrompt.text}\n`));
    }
    setIsDirty(true);
    setPromptDismissed(true);
  };

  const handleShufflePrompt = () => {
    setCurrentPrompt(prev => getRandomPrompt(prev?.id));
  };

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
          isFavorite,
          sealedUntil: sealedUntil || null,
          waxSeal: waxSeal || null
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
        let saveContent = content.trim();
        if (waxSeal) {
          saveContent = `<!--waxSeal:${waxSeal}-->\n` + saveContent;
        }
        if (sealedUntil) {
          saveContent = `<!--sealedUntil:${sealedUntil}-->\n` + saveContent;
        }
        payload = {
          entryDate,
          title: title.trim(),
          content: saveContent,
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
      ambientAudio.stop();
      setTimeout(() => {
        onSaved();
      }, 550);
    } catch (err) {
      setSaveStatus('error');
      setErrorMessage(err.message || 'Failed to save entry. Please verify your connection.');
    }
  };

  if (!isOpen) return null;

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const charCount = content.length;
  const totalAttachments = existingAttachments.length + pendingAttachments.length;

  const showFocusWallpaper = Boolean(effectiveWallpaper?.showInFocusEditor && activeWallpaperVisuals?.active);

  if (isFullscreen) {
    return (
      <div className={`distraction-free-editor ${showFocusWallpaper ? 'focus-with-wallpaper' : ''}`}>
        {showFocusWallpaper && <WallpaperLayer />}
        {/* Fullscreen Zen Top Bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '1rem 2rem',
          borderBottom: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-card)',
          position: 'sticky',
          top: 0,
          zIndex: 50
        }}>
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            className="btn-ghost"
            style={{ fontSize: '0.875rem', gap: '0.5rem', fontWeight: 500 }}
            title="Exit distraction-free mode (Esc)"
          >
            <IconMinimize size={16} /> Exit Focus Mode
          </button>

          {/* Ambient procedural sound generator controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.825rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Ambient:</span>
              {['none', 'rain', 'cafe', 'fireplace', 'vinyl', 'forest'].map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleAmbientSoundChange(s)}
                  style={{
                    padding: '0.25rem 0.6rem',
                    fontSize: '0.78rem',
                    borderRadius: 'var(--radius-pill)',
                    border: '1px solid',
                    borderColor: ambientSound === s ? 'var(--accent-primary)' : 'var(--border-light)',
                    backgroundColor: ambientSound === s ? 'var(--accent-tint)' : 'transparent',
                    color: ambientSound === s ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    fontWeight: ambientSound === s ? 600 : 400,
                    textTransform: 'capitalize',
                    cursor: 'pointer'
                  }}
                >
                  {s === 'none' ? 'Off' : s}
                </button>
              ))}
            </div>

            {ambientSound !== 'none' && (
              <input
                type="range"
                min="0"
                max="100"
                value={ambientVol}
                onChange={e => handleVolumeChange(Number(e.target.value))}
                style={{ width: '70px', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
                title={`Volume: ${ambientVol}%`}
              />
            )}

            {/* Ruled / Blank Paper toggle */}
            <button
              type="button"
              onClick={() => setIsRuled(!isRuled)}
              className="btn-ghost"
              style={{
                fontSize: '0.8rem',
                gap: '0.35rem',
                padding: '0.25rem 0.65rem',
                border: '1px solid var(--border-light)',
                borderRadius: 'var(--radius-sm)'
              }}
            >
              {isRuled ? 'Ruled Paper' : 'Blank Paper'}
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={saveStatus === 'saving'}
              className="btn-primary"
              style={{ padding: '0.45rem 1.25rem', fontSize: '0.85rem' }}
            >
              {saveStatus === 'saving' ? 'Saving...' : 'Save & Keep'}
            </button>
          </div>
        </div>

        {/* Serene Keepsake Writing Pad */}
        <div className="distraction-free-content">
          <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <span style={{ fontFamily: 'var(--font-hand)', fontSize: '1.4rem', color: 'var(--text-muted)' }}>
              {entryDate}
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {wordCount} words • {charCount} characters
            </span>
          </div>

          <input
            type="text"
            placeholder="A title for this moment..."
            value={title}
            onChange={e => handleTitleChange(e.target.value)}
            style={{
              fontFamily: 'var(--font-hand)',
              fontSize: '2rem',
              fontWeight: 600,
              border: 'none',
              padding: '0.5rem 0',
              marginBottom: '1.25rem',
              color: 'var(--ink)',
              background: 'transparent',
              outline: 'none',
              width: '100%'
            }}
          />

          <textarea
            ref={fullscreenTextareaRef}
            autoFocus
            className={isRuled ? 'notebook-ruled' : ''}
            placeholder="Let your thoughts flow freely onto the page..."
            value={content}
            onChange={e => handleContentChange(e.target.value)}
            style={{
              width: '100%',
              flex: 1,
              minHeight: '60vh',
              border: 'none',
              background: 'transparent',
              resize: 'none',
              fontSize: '1.18rem',
              lineHeight: isRuled ? '32px' : '1.85',
              color: 'var(--ink)',
              outline: 'none',
              padding: isRuled ? '0 1rem 0 52px' : 0,
              fontFamily: 'var(--font-serif)'
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="modal-overlay modal-overlay-top" onClick={handleClose}>
        <div
          className="diary-editor-container"
          onClick={e => e.stopPropagation()}
        >
          {/* Header Bar */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1rem 1.75rem',
            borderBottom: '1px solid var(--border-light)',
            backgroundColor: 'var(--bg-secondary)',
            flexShrink: 0
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <IconBook size={18} className="text-muted" />
              <h3 style={{ fontSize: '1.2rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                {entry ? 'Edit Memory' : 'New Memory'}
              </h3>
              <span style={{
                fontSize: '0.72rem',
                color: '#16a34a',
                backgroundColor: 'rgba(22, 163, 74, 0.08)',
                padding: '0.15rem 0.5rem',
                borderRadius: 'var(--radius-pill)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                fontWeight: 600
              }}>
                <IconShield size={12} />
                <span>AES-256-GCM Encrypted</span>
              </span>
              {saveStatus === 'saving' && (
                <span className="badge-tag" style={{ color: 'var(--accent-color)', fontWeight: 600 }}>
                  Saving...
                </span>
              )}
              {saveStatus === 'saved' && (
                <span className="badge-tag" style={{ color: '#16a34a', fontWeight: 600 }}>
                  Saved
                </span>
              )}
            </div>

            <button type="button" onClick={handleClose} className="btn-ghost" aria-label="Close writing view" style={{ borderRadius: 'var(--radius-pill)', padding: '0.35rem' }}>
              <IconClose size={18} />
            </button>
          </div>

          {/* Daily Reflection Prompt Banner */}
          {currentPrompt && !promptDismissed && !entry && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              padding: '0.65rem 1.75rem',
              backgroundColor: 'var(--accent-tint)',
              borderBottom: '1px solid var(--border-light)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: 1, minWidth: 0 }}>
                <IconSparkles size={16} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
                <span style={{
                  fontSize: '0.85rem',
                  color: 'var(--text-primary)',
                  fontStyle: 'italic',
                  fontFamily: 'var(--font-serif)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}>
                  "{currentPrompt.text}"
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={handleUsePrompt}
                  className="btn-ghost"
                  style={{ fontSize: '0.78rem', color: 'var(--accent-primary)', fontWeight: 600, padding: '0.2rem 0.5rem' }}
                >
                  Use Prompt
                </button>
                <button
                  type="button"
                  onClick={handleShufflePrompt}
                  className="btn-ghost"
                  style={{ fontSize: '0.78rem', padding: '0.2rem 0.4rem' }}
                  title="Shuffle prompt"
                >
                  <IconRefresh size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setPromptDismissed(true)}
                  className="btn-ghost"
                  style={{ fontSize: '0.78rem', padding: '0.2rem 0.3rem' }}
                  title="Dismiss"
                >
                  <IconClose size={13} />
                </button>
              </div>
            </div>
          )}

          {/* Memory Studio Quick Toolbar (Touch scrollable) */}
          <div
            className="touch-scroll-x"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              gap: '0.4rem',
              padding: '0.65rem clamp(1rem, 3vw, 1.75rem)',
              backgroundColor: 'var(--bg-card)',
              borderBottom: '1px solid var(--border-light)',
              overflowX: 'auto',
              flexShrink: 0
            }}
          >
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
                fontWeight: 500,
                flexShrink: 0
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
                fontWeight: 500,
                flexShrink: 0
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
                fontWeight: 500,
                flexShrink: 0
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
                fontWeight: 500,
                flexShrink: 0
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
                fontWeight: 500,
                flexShrink: 0
              }}
              title="Create mind map or visual diagram"
            >
              <IconDiagram size={14} /> Diagram
            </button>

            <button
              type="button"
              onClick={() => setIsRuled(!isRuled)}
              className="btn-ghost"
              style={{
                fontSize: '0.825rem',
                gap: '0.4rem',
                padding: '0.35rem 0.75rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-light)',
                backgroundColor: isRuled ? 'var(--accent-tint)' : 'var(--bg-secondary)',
                color: isRuled ? 'var(--accent-primary)' : 'inherit',
                fontWeight: 500,
                flexShrink: 0
              }}
              title="Toggle ruled notebook paper"
            >
              <IconBook size={14} /> {isRuled ? 'Ruled Paper' : 'Blank Paper'}
            </button>

            {/* Ambient Sound Sanctuary Quick Selector */}
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => setIsSoundMenuOpen(!isSoundMenuOpen)}
                className="btn-ghost"
                style={{
                  fontSize: '0.825rem',
                  gap: '0.4rem',
                  padding: '0.35rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid',
                  borderColor: ambientSound !== 'none' ? 'var(--accent-primary)' : 'var(--border-light)',
                  backgroundColor: ambientSound !== 'none' ? 'var(--accent-tint)' : 'var(--bg-secondary)',
                  color: ambientSound !== 'none' ? 'var(--accent-primary)' : 'inherit',
                  fontWeight: 500
                }}
                title="Writing Sound Sanctuary (Rain, Cafe, Fireplace, Vinyl, Forest)"
              >
                <IconHeadphones size={14} />
                <span>Soundscape{ambientSound !== 'none' ? `: ${ambientSound}` : ''}</span>
              </button>

              {isSoundMenuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    marginTop: '6px',
                    zIndex: 200,
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.75rem 1rem',
                    boxShadow: 'var(--shadow-elevated)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                    minWidth: '240px'
                  }}
                >
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Writing Sanctuary Sounds
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.35rem' }}>
                    {[
                      { id: 'none', label: 'Off' },
                      { id: 'rain', label: '🌧️ Rain' },
                      { id: 'cafe', label: '☕ Cafe' },
                      { id: 'fireplace', label: '🔥 Fireplace' },
                      { id: 'vinyl', label: '📻 Vinyl Tape' },
                      { id: 'forest', label: '🌲 Forest Night' }
                    ].map(snd => (
                      <button
                        key={snd.id}
                        type="button"
                        onClick={() => handleAmbientSoundChange(snd.id)}
                        style={{
                          padding: '0.3rem 0.5rem',
                          fontSize: '0.78rem',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid',
                          borderColor: ambientSound === snd.id ? 'var(--accent-primary)' : 'var(--border-light)',
                          backgroundColor: ambientSound === snd.id ? 'var(--accent-tint)' : 'transparent',
                          color: ambientSound === snd.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                          fontWeight: ambientSound === snd.id ? 600 : 400,
                          textAlign: 'left',
                          cursor: 'pointer'
                        }}
                      >
                        {snd.label}
                      </button>
                    ))}
                  </div>

                  {ambientSound !== 'none' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderTop: '1px solid var(--border-light)', paddingTop: '0.5rem' }}>
                      <IconVolume size={14} />
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={ambientVol}
                        onChange={e => handleVolumeChange(Number(e.target.value))}
                        style={{ flex: 1, accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
                        title={`Volume: ${ambientVol}%`}
                      />
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', minWidth: '28px' }}>
                        {ambientVol}%
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              className="btn-ghost"
              style={{
                fontSize: '0.825rem',
                gap: '0.4rem',
                padding: '0.35rem 0.75rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-light)',
                backgroundColor: 'var(--bg-secondary)',
                fontWeight: 500,
                flexShrink: 0,
                marginLeft: 'auto'
              }}
              title="Distraction-Free Fullscreen Focus Mode"
            >
              <IconMaximize size={14} /> Focus Mode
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
            padding: 'clamp(1rem, 2.5vw, 1.75rem)'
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

            {/* Unified Top Metadata & Title Bar */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
              marginBottom: '1rem'
            }}>
              {/* Metadata Control Row: Date, Quick Today, Mood Pills, Memory Box */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
                paddingBottom: '0.75rem',
                borderBottom: '1px solid var(--border-light)'
              }}>
                {/* Date Selector + Today Shortcut */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <IconCalendar size={15} className="text-muted" />
                  <input
                    type="date"
                    required
                    value={entryDate}
                    onChange={e => { setEntryDate(e.target.value); setIsDirty(true); }}
                    style={{
                      padding: '0.35rem 0.65rem',
                      fontSize: '0.85rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-light)'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => { setEntryDate(getTodayString()); setIsDirty(true); }}
                    className="btn-ghost"
                    style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', fontWeight: 600, padding: '0.2rem 0.45rem' }}
                  >
                    Today
                  </button>
                </div>

                {/* Inline Mood Selector */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginRight: '0.15rem' }}>Mood:</span>
                  {AVAILABLE_MOODS.map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => { setMood(mood === m.id ? '' : m.id); setIsDirty(true); }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        padding: '0.2rem 0.55rem',
                        fontSize: '0.78rem',
                        borderRadius: 'var(--radius-pill)',
                        border: '1px solid',
                        borderColor: mood === m.id ? 'var(--accent-primary)' : 'var(--border-light)',
                        backgroundColor: mood === m.id ? 'var(--accent-tint)' : 'var(--bg-secondary)',
                        color: mood === m.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        fontWeight: mood === m.id ? 600 : 400,
                        cursor: 'pointer'
                      }}
                      title={`Select mood: ${m.label}`}
                    >
                      <span style={{
                        width: '7px',
                        height: '7px',
                        borderRadius: '50%',
                        backgroundColor: m.color,
                        display: 'inline-block'
                      }} />
                      <span>{m.label}</span>
                    </button>
                  ))}
                </div>

                {/* Memory Box favorite star */}
                <button
                  type="button"
                  onClick={() => { setIsFavorite(!isFavorite); setIsDirty(true); }}
                  className="btn-ghost"
                  style={{
                    fontSize: '0.825rem',
                    color: isFavorite ? '#E11D48' : 'var(--text-muted)',
                    gap: '0.4rem',
                    borderRadius: 'var(--radius-pill)',
                    fontWeight: 500,
                    padding: '0.25rem 0.65rem'
                  }}
                  title={isFavorite ? "Saved in Memory Box" : "Save to Memory Box"}
                >
                  <IconHeart size={15} filled={isFavorite} />
                  <span>{isFavorite ? 'In Memory Box' : 'Memory Box'}</span>
                </button>
              </div>

              {/* Title Field - Consistently at the top of the writing surface */}
              <input
                type="text"
                placeholder="Title of this memory (optional)..."
                value={title}
                onChange={e => handleTitleChange(e.target.value)}
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: 'clamp(1.2rem, 3.5vw, 1.45rem)',
                  fontWeight: 600,
                  border: 'none',
                  borderBottom: '1px solid var(--border-light)',
                  padding: '0.5rem 0.15rem',
                  color: 'var(--text-primary)',
                  backgroundColor: 'transparent',
                  borderRadius: 0,
                  outline: 'none',
                  boxShadow: 'none',
                  width: '100%',
                  lineHeight: 1.3
                }}
              />
            </div>

            {/* Written Thoughts Area with Paper Styling - Starts directly below Title */}
            <div className={isRuled ? 'notebook-ruled' : `paper-${pageStyle}`} style={{
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-light)',
              padding: isRuled ? '1.25rem 1.25rem 1.25rem 3.25rem' : '1.25rem',
              marginBottom: '1.5rem',
              minHeight: '260px',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: 'var(--shadow-subtle)',
              backgroundColor: 'var(--paper)',
              color: 'var(--ink)'
            }}>
              <textarea
                ref={textareaRef}
                placeholder="Write your thoughts, reflections, or moments here..."
                value={content}
                onChange={e => handleContentChange(e.target.value)}
                style={{
                  width: '100%',
                  minHeight: '230px',
                  border: 'none',
                  background: 'transparent',
                  resize: 'none',
                  fontSize: '1.05rem',
                  lineHeight: isRuled ? '32px' : '1.8',
                  color: 'var(--ink)',
                  outline: 'none',
                  padding: 0,
                  boxShadow: 'none',
                  fontFamily: 'var(--font-serif)',
                  verticalAlign: 'top',
                  textAlign: 'left'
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

            {/* Artisanal Wax Seal Palette */}
            <div style={{
              marginBottom: '1.25rem',
              padding: '1rem 1.25rem',
              backgroundColor: 'var(--bg-secondary)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-light)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <IconWaxSeal size={16} />
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Artisanal Wax Seal Stamp
                  </span>
                </div>
                {waxSeal && (
                  <button
                    type="button"
                    onClick={() => { setWaxSeal(null); setIsDirty(true); }}
                    className="btn-ghost"
                    style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0.15rem 0.4rem' }}
                  >
                    Remove Seal
                  </button>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.5rem' }}>
                {WAX_SEAL_OPTIONS.map(seal => {
                  const isSelected = waxSeal === seal.id;
                  return (
                    <button
                      key={seal.id}
                      type="button"
                      onClick={() => {
                        setWaxSeal(isSelected ? null : seal.id);
                        setIsDirty(true);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.45rem 0.6rem',
                        borderRadius: 'var(--radius-sm)',
                        border: '1.5px solid',
                        borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-light)',
                        backgroundColor: isSelected ? 'var(--accent-tint)' : 'var(--bg-card)',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      <div
                        className={`wax-seal wax-seal-${seal.id} wax-seal-sm`}
                        style={{ width: '24px', height: '24px', flexShrink: 0 }}
                      >
                        <IconWaxSeal size={12} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {seal.label}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Time Capsule Seal Section */}
            <div style={{
              marginBottom: '1.5rem',
              padding: '1rem 1.25rem',
              backgroundColor: 'var(--bg-secondary)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-light)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  backgroundColor: '#991B1B',
                  color: '#FEF3C7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 8px rgba(153, 27, 27, 0.35)',
                  flexShrink: 0
                }}>
                  <IconWaxSeal size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Time Capsule Seal (Optional)
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {sealedUntil
                      ? `Sealed until ${sealedUntil}. Shows a locked wax seal with countdown timer.`
                      : 'Lock this memory in a digital time capsule. Unlocks automatically on your chosen date.'}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="date"
                  min={getTodayString()}
                  value={sealedUntil}
                  onChange={e => { setSealedUntil(e.target.value); setIsDirty(true); }}
                  style={{
                    padding: '0.35rem 0.65rem',
                    fontSize: '0.825rem',
                    borderRadius: 'var(--radius-sm)'
                  }}
                />
                {sealedUntil && (
                  <button
                    type="button"
                    onClick={() => { setSealedUntil(''); setIsDirty(true); }}
                    className="btn-ghost"
                    style={{ fontSize: '0.78rem', color: '#B23B3B', padding: '0.25rem 0.5rem' }}
                  >
                    Break Seal
                  </button>
                )}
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

          {/* Soft Ink-Drop Checkmark Overlay */}
          {saveStatus === 'saved' && (
            <div style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: 'var(--paper)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 100
            }}>
              <div className="ink-drop-anim" style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-text)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.75rem',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)'
              }}>
                ✓
              </div>
              <p style={{ marginTop: '0.85rem', fontFamily: 'var(--font-hand)', fontSize: '1.45rem', color: 'var(--ink)' }}>
                Preserved in your notebook
              </p>
            </div>
          )}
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
