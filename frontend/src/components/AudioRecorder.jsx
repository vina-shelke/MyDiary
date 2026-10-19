import React, { useState, useEffect, useRef } from 'react';
import { IconMicrophone, IconPlay, IconPause, IconTrash, IconClose } from './Icons';

function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function AudioRecorder({ isOpen, onClose, onSaveRecording }) {
  // State: 'idle' | 'recording' | 'paused' | 'stopped'
  const [recordState, setRecordState] = useState('idle');
  const [duration, setDuration] = useState(0);
  const [recordingBlob, setRecordingBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [title, setTitle] = useState('Voice Note');
  const [caption, setCaption] = useState('');
  const [detectedMimeType, setDetectedMimeType] = useState('');
  const [error, setError] = useState(null);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const timerRef = useRef(null);

  // Determine best supported audio format in user's browser
  const getSupportedMimeType = () => {
    if (typeof MediaRecorder === 'undefined') return '';
    const types = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
      'audio/wav'
    ];
    for (const t of types) {
      if (MediaRecorder.isTypeSupported(t)) {
        return t;
      }
    }
    return '';
  };

  // Reset state when modal opens or closes
  useEffect(() => {
    if (!isOpen) {
      cleanupStream();
      setRecordState('idle');
      setDuration(0);
      setRecordingBlob(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      setError(null);
    }
  }, [isOpen]);

  const cleanupStream = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
  };

  const startRecording = async () => {
    setError(null);
    audioChunksRef.current = [];

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Your browser does not support audio recording.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = getSupportedMimeType();
      setDetectedMimeType(mimeType || 'audio/webm');

      const options = mimeType ? { mimeType } : {};
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const actualType = mimeType || mediaRecorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: actualType });
        setRecordingBlob(blob);
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        setRecordState('stopped');
        cleanupStream();
      };

      mediaRecorder.start(250); // Slice chunks every 250ms
      setRecordState('recording');
      setDuration(0);

      const startTime = Date.now();
      timerRef.current = setInterval(() => {
        setDuration(Math.floor((Date.now() - startTime) / 1000));
      }, 500);

    } catch (err) {
      console.error('Microphone error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError('Microphone access was denied. Please allow microphone permissions in your browser.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setError('No microphone found on this device.');
      } else {
        setError('Could not access microphone: ' + err.message);
      }
      setRecordState('idle');
    }
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      setRecordState('paused');
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const resumeRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      setRecordState('recording');
      timerRef.current = setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && (mediaRecorderRef.current.state === 'recording' || mediaRecorderRef.current.state === 'paused')) {
      mediaRecorderRef.current.stop();
    }
  };

  const handleDiscard = () => {
    if (recordState !== 'idle' && !window.confirm('Discard this audio recording?')) {
      return;
    }
    cleanupStream();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setRecordingBlob(null);
    setRecordState('idle');
    setDuration(0);
    onClose();
  };

  const handleSave = () => {
    if (!recordingBlob) return;

    onSaveRecording({
      blob: recordingBlob,
      previewUrl,
      title: title.trim() || 'Voice Note',
      caption: caption.trim(),
      mimeType: detectedMimeType || recordingBlob.type || 'audio/webm',
      duration: duration
    });

    // Reset without revoking the previewUrl because it is now transferred
    cleanupStream();
    setRecordState('idle');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleDiscard} style={{ zIndex: 1100 }}>
      <div
        className="modal-content"
        style={{
          maxWidth: '520px',
          width: '92vw',
          padding: '1.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem'
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <IconMicrophone size={20} />
            <span style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              Record Voice Memory
            </span>
          </div>
          <button type="button" onClick={handleDiscard} className="btn-ghost" aria-label="Close recording">
            <IconClose size={20} />
          </button>
        </div>

        {error && (
          <div style={{
            padding: '0.75rem 1rem',
            backgroundColor: 'rgba(178, 59, 59, 0.1)',
            border: '1px solid rgba(178, 59, 59, 0.3)',
            borderRadius: 'var(--radius-md)',
            color: '#B23B3B',
            fontSize: '0.85rem'
          }}>
            {error}
          </div>
        )}

        {/* Recording Visual Area */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem 1.5rem',
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-light)',
          textAlign: 'center',
          gap: '1rem'
        }}>
          {recordState === 'idle' && (
            <>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Speak your thoughts freely. Your voice recording will be encrypted client-side with <strong>AES-256-GCM</strong> before saving.
              </p>
              <button
                type="button"
                onClick={startRecording}
                className="btn-primary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem 1.75rem',
                  fontSize: '1rem'
                }}
              >
                <IconMicrophone size={20} /> Start Recording
              </button>
            </>
          )}

          {(recordState === 'recording' || recordState === 'paused') && (
            <>
              {/* Pulsing indicator */}
              <div style={{
                width: '72px',
                height: '72px',
                borderRadius: '50%',
                backgroundColor: recordState === 'recording' ? 'rgba(239, 68, 68, 0.15)' : 'var(--accent-tint)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative'
              }}>
                <div style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  backgroundColor: recordState === 'recording' ? '#ef4444' : 'var(--accent-primary)',
                  boxShadow: recordState === 'recording' ? '0 0 16px rgba(239, 68, 68, 0.6)' : 'none'
                }} />
              </div>

              {/* Timer */}
              <div style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '2rem',
                fontWeight: 600,
                color: 'var(--text-primary)'
              }}>
                {formatDuration(duration)}
              </div>

              <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                {recordState === 'recording' ? 'Recording in progress...' : 'Recording paused'}
              </div>

              {/* Control Buttons */}
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                {recordState === 'recording' ? (
                  <button type="button" onClick={pauseRecording} className="btn-secondary" style={{ gap: '0.4rem' }}>
                    <IconPause size={16} /> Pause
                  </button>
                ) : (
                  <button type="button" onClick={resumeRecording} className="btn-secondary" style={{ gap: '0.4rem' }}>
                    <IconPlay size={16} /> Resume
                  </button>
                )}

                <button
                  type="button"
                  onClick={stopRecording}
                  className="btn-primary"
                  style={{ backgroundColor: '#ef4444', borderColor: '#ef4444' }}
                >
                  ■ Stop & Preview
                </button>
              </div>
            </>
          )}

          {recordState === 'stopped' && previewUrl && (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.85rem',
                color: 'var(--text-muted)'
              }}>
                <span>Recording ready</span>
                <span>Duration: {formatDuration(duration)}</span>
              </div>

              {/* Audio preview playback */}
              <audio controls src={previewUrl} style={{ width: '100%', height: '40px' }} />

              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Record again? Current recording will be discarded.')) {
                    startRecording();
                  }
                }}
                className="btn-ghost"
                style={{ fontSize: '0.8rem', textDecoration: 'underline' }}
              >
                Record again
              </button>
            </div>
          )}
        </div>

        {/* Title & Caption Inputs */}
        {recordState === 'stopped' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.35rem', fontWeight: 600 }}>
                Recording title:
              </label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Evening reflection, thoughts..."
                style={{ width: '100%', fontSize: '0.875rem', padding: '0.45rem 0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.35rem', fontWeight: 500 }}>
                Caption <span className="text-muted">(Optional)</span>:
              </label>
              <input
                type="text"
                value={caption}
                onChange={e => setCaption(e.target.value)}
                placeholder="Add notes or thoughts about this recording..."
                style={{ width: '100%', fontSize: '0.85rem', padding: '0.55rem 1rem', borderRadius: 'var(--radius-pill)', border: '1px solid var(--border-light)' }}
              />
            </div>
          </div>
        )}

        {/* Action Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
          <button type="button" onClick={handleDiscard} className="btn-secondary" style={{ padding: '0.55rem 1.3rem' }}>
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={recordState !== 'stopped' || !recordingBlob}
            className="btn-primary"
            style={{ padding: '0.55rem 1.5rem' }}
          >
            Attach Voice Note
          </button>
        </div>
      </div>
    </div>
  );
}
