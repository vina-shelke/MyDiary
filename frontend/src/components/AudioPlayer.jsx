import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { useVault } from '../contexts/VaultContext';
import { IconPlay, IconPause, IconVolume, IconVolumeMute, IconMicrophone } from './Icons';

function formatTime(seconds) {
  if (isNaN(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function AudioPlayer({ src = null, attachment = null, caption = '', title = 'Voice Recording' }) {
  const { isUnlocked, decryptAttachment } = useVault();

  const [audioUrl, setAudioUrl] = useState(src);
  const [resolvedCaption, setResolvedCaption] = useState(caption);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const audioRef = useRef(null);

  useEffect(() => {
    let active = true;
    let createdUrl = null;

    if (src) {
      setAudioUrl(src);
      return;
    }

    if (!attachment) return;

    if (attachment.isEncrypted && !isUnlocked) {
      setAudioUrl(null);
      setError('Encrypted voice recording. Unlock vault to listen.');
      return;
    }

    async function loadAudio() {
      setLoading(true);
      setError(null);
      try {
        const meta = await api.resolveAttachmentMetadata(attachment);
        const mimeType = meta?.mimeType || attachment.mimeType || 'audio/webm';
        if (active && !caption && meta?.caption) {
          setResolvedCaption(meta.caption);
        }

        let buffer;
        if (attachment.url?.startsWith('local://') || attachment.url?.startsWith('/api/photos/') || attachment.storageKey) {
          buffer = await api.loadAttachmentBytes(attachment);
        } else {
          const token = localStorage.getItem('mydiary_token');
          const headers = token ? { Authorization: `Bearer ${token}` } : {};
          const res = await fetch(attachment.url, { headers });
          if (!res.ok) throw new Error(`Failed to load audio (${res.status})`);
          buffer = await res.arrayBuffer();
        }

        const blob = attachment.isEncrypted
          ? await decryptAttachment(buffer, attachment.nonce, mimeType)
          : new Blob([buffer], { type: mimeType });

        if (active) {
          createdUrl = URL.createObjectURL(blob);
          setAudioUrl(createdUrl);
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to decrypt audio');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAudio();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [src, attachment, caption, isUnlocked, decryptAttachment]);

  const togglePlay = () => {
    if (!audioRef.current || !audioUrl) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(e => setError('Playback error: ' + e.message));
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (e) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const displayCaption = caption || resolvedCaption;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '0.45rem',
      padding: '0.85rem 1.15rem',
      backgroundColor: 'var(--bg-card)',
      border: '1px solid var(--border-light)',
      borderRadius: 'var(--radius-sm)',
      boxShadow: 'var(--shadow-subtle)'
    }}>
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={handleEnded}
          onError={() => setError('Audio format unsupported or corrupt')}
          preload="metadata"
        />
      )}

      {/* Title & Caption */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <IconMicrophone size={15} className="text-muted" />
          <span style={{
            fontWeight: 600,
            fontSize: '0.9rem',
            color: 'var(--text-primary)'
          }}>
            {title || 'Voice Note'}
          </span>
        </div>

        <div style={{
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
          fontFamily: 'var(--font-sans)',
          fontWeight: 500
        }}>
          {formatTime(currentTime)} / {formatTime(duration)}
        </div>
      </div>

      {displayCaption && (
        <p style={{
          fontSize: '0.8rem',
          color: 'var(--text-secondary)',
          fontFamily: 'var(--font-serif)',
          fontStyle: 'italic',
          margin: '0.1rem 0 0.3rem 0'
        }}>
          "{displayCaption}"
        </p>
      )}

      {error ? (
        <div style={{ fontSize: '0.775rem', color: '#B23B3B', fontStyle: 'italic' }}>
          {error}
        </div>
      ) : loading ? (
        <div style={{ fontSize: '0.775rem', color: 'var(--accent-primary)', fontStyle: 'italic' }}>
          Decrypting audio memory...
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={togglePlay}
            disabled={!audioUrl}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: 'var(--accent-primary)',
              color: '#FFFFFF',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              boxShadow: 'var(--shadow-sm)'
            }}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <IconPause size={14} /> : <IconPlay size={14} />}
          </button>

          <input
            type="range"
            min="0"
            max={duration || 100}
            step="0.1"
            value={currentTime}
            onChange={handleSeek}
            disabled={!audioUrl || !duration}
            style={{
              flex: 1,
              accentColor: 'var(--accent-primary)',
              cursor: 'pointer',
              height: '4px'
            }}
          />

          <button
            type="button"
            onClick={toggleMute}
            className="btn-ghost"
            style={{ padding: '0.3rem', color: 'var(--text-muted)' }}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <IconVolumeMute size={16} /> : <IconVolume size={16} />}
          </button>
        </div>
      )}
    </div>
  );
}
