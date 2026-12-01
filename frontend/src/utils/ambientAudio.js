/**
 * Procedural Web Audio API Sound Generator & Dual-Channel Mixer for Writing Mode.
 * Supports mixing up to 2 ambient channels simultaneously (e.g. Rain + Fireplace)
 * with independent channel volumes and a gentle writing timer chime.
 */

class AmbientAudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.5;
    // Active channels map: type -> { gainNode, nodes: [], intervalId, volume }
    this.channels = new Map();
  }

  _initContext() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        console.warn('Web Audio API not supported in this environment');
        return false;
      }
      this.ctx = new AudioContextClass();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return true;
  }

  _createNoiseBuffer(seconds = 5) {
    if (!this.ctx) return null;
    const sampleRate = this.ctx.sampleRate;
    const bufferSize = sampleRate * seconds;
    const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  /**
   * Single-channel play (backward compatible): stops all others and plays `type`.
   */
  play(type) {
    this.stop();
    if (!type || type === 'none') return;
    this.startChannel(type, 1.0);
  }

  /**
   * Mixer API: starts an individual channel alongside existing ones (up to 2).
   */
  startChannel(type, channelVol = 0.8) {
    if (!type || type === 'none') return;
    if (!this._initContext()) return;
    if (this.channels.has(type)) return;

    // Limit to 2 simultaneous channels for serene clarity
    if (this.channels.size >= 2) {
      const oldestKey = this.channels.keys().next().value;
      this.stopChannel(oldestKey);
    }

    const channelGain = this.ctx.createGain();
    channelGain.gain.setValueAtTime(Math.max(0, Math.min(1, channelVol)), this.ctx.currentTime);
    channelGain.connect(this.masterGain);

    const record = {
      gainNode: channelGain,
      nodes: [channelGain],
      intervalId: null,
      volume: channelVol
    };
    this.channels.set(type, record);

    if (type === 'rain') this._startRain(record);
    else if (type === 'cafe') this._startCafe(record);
    else if (type === 'fireplace') this._startFireplace(record);
    else if (type === 'vinyl') this._startVinyl(record);
    else if (type === 'forest') this._startForest(record);
  }

  stopChannel(type) {
    const record = this.channels.get(type);
    if (!record) return;
    if (record.intervalId) {
      clearInterval(record.intervalId);
    }
    for (const node of record.nodes) {
      try {
        if (node.stop) node.stop();
        if (node.disconnect) node.disconnect();
      } catch {
        // Ignore already disconnected nodes
      }
    }
    this.channels.delete(type);
  }

  toggleChannel(type, channelVol = 0.8) {
    if (type === 'none') {
      this.stop();
      return [];
    }
    if (this.channels.has(type)) {
      this.stopChannel(type);
    } else {
      this.startChannel(type, channelVol);
    }
    return this.getActiveChannels();
  }

  setChannelVolume(type, vol) {
    const clamped = Math.max(0, Math.min(1, vol));
    const record = this.channels.get(type);
    if (record && this.ctx) {
      record.volume = clamped;
      record.gainNode.gain.setValueAtTime(clamped, this.ctx.currentTime);
    }
  }

  _startRain(record) {
    const buffer = this._createNoiseBuffer(6);
    if (!buffer) return;

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, this.ctx.currentTime);
    filter.Q.setValueAtTime(1.0, this.ctx.currentTime);

    const rainGain = this.ctx.createGain();
    rainGain.gain.setValueAtTime(0.7, this.ctx.currentTime);

    noiseSource.connect(filter);
    filter.connect(rainGain);
    rainGain.connect(record.gainNode);

    noiseSource.start();
    record.nodes.push(noiseSource, filter, rainGain);

    record.intervalId = setInterval(() => {
      if (!this.channels.has('rain')) return;
      try {
        const osc = this.ctx.createOscillator();
        const dropGain = this.ctx.createGain();
        const now = this.ctx.currentTime;
        const freq = 400 + Math.random() * 500;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.6, now + 0.08);

        dropGain.gain.setValueAtTime(0.015 * Math.random(), now);
        dropGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

        osc.connect(dropGain);
        dropGain.connect(record.gainNode);

        osc.start(now);
        osc.stop(now + 0.1);
      } catch {}
    }, 450);
  }

  _startCafe(record) {
    const buffer = this._createNoiseBuffer(8);
    if (!buffer) return;

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(420, this.ctx.currentTime);

    const peak1 = this.ctx.createBiquadFilter();
    peak1.type = 'peaking';
    peak1.frequency.setValueAtTime(260, this.ctx.currentTime);
    peak1.Q.setValueAtTime(2.0, this.ctx.currentTime);
    peak1.gain.setValueAtTime(6.0, this.ctx.currentTime);

    const cafeGain = this.ctx.createGain();
    cafeGain.gain.setValueAtTime(0.65, this.ctx.currentTime);

    noiseSource.connect(lowpass);
    lowpass.connect(peak1);
    peak1.connect(cafeGain);
    cafeGain.connect(record.gainNode);

    noiseSource.start();
    record.nodes.push(noiseSource, lowpass, peak1, cafeGain);
  }

  _startFireplace(record) {
    const buffer = this._createNoiseBuffer(5);
    if (!buffer) return;

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(280, this.ctx.currentTime);

    const fireGain = this.ctx.createGain();
    fireGain.gain.setValueAtTime(0.8, this.ctx.currentTime);

    noiseSource.connect(lowpass);
    lowpass.connect(fireGain);
    fireGain.connect(record.gainNode);

    noiseSource.start();
    record.nodes.push(noiseSource, lowpass, fireGain);

    record.intervalId = setInterval(() => {
      if (!this.channels.has('fireplace')) return;
      if (Math.random() > 0.45) return;

      try {
        const now = this.ctx.currentTime;
        const popDuration = 0.015 + Math.random() * 0.02;
        const popOsc = this.ctx.createOscillator();
        const popGain = this.ctx.createGain();

        popOsc.type = 'triangle';
        popOsc.frequency.setValueAtTime(150 + Math.random() * 800, now);
        popGain.gain.setValueAtTime(0.04 * Math.random(), now);
        popGain.gain.exponentialRampToValueAtTime(0.0001, now + popDuration);

        popOsc.connect(popGain);
        popGain.connect(record.gainNode);

        popOsc.start(now);
        popOsc.stop(now + popDuration);
      } catch {}
    }, 280);
  }

  _startVinyl(record) {
    const buffer = this._createNoiseBuffer(6);
    if (!buffer) return;

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(320, this.ctx.currentTime);

    const warmGain = this.ctx.createGain();
    warmGain.gain.setValueAtTime(0.45, this.ctx.currentTime);

    noiseSource.connect(lowpass);
    lowpass.connect(warmGain);
    warmGain.connect(record.gainNode);

    noiseSource.start();
    record.nodes.push(noiseSource, lowpass, warmGain);

    const hissSource = this.ctx.createBufferSource();
    hissSource.buffer = buffer;
    hissSource.loop = true;

    const highpass = this.ctx.createBiquadFilter();
    highpass.type = 'bandpass';
    highpass.frequency.setValueAtTime(3500, this.ctx.currentTime);
    highpass.Q.setValueAtTime(0.8, this.ctx.currentTime);

    const hissGain = this.ctx.createGain();
    hissGain.gain.setValueAtTime(0.08, this.ctx.currentTime);

    hissSource.connect(highpass);
    highpass.connect(hissGain);
    hissGain.connect(record.gainNode);

    hissSource.start();
    record.nodes.push(hissSource, highpass, hissGain);

    record.intervalId = setInterval(() => {
      if (!this.channels.has('vinyl')) return;
      if (Math.random() > 0.5) return;

      try {
        const now = this.ctx.currentTime;
        const clickDuration = 0.003 + Math.random() * 0.005;
        const clickOsc = this.ctx.createOscillator();
        const clickGain = this.ctx.createGain();

        clickOsc.type = 'sawtooth';
        clickOsc.frequency.setValueAtTime(1200 + Math.random() * 2500, now);
        clickGain.gain.setValueAtTime(0.02 * Math.random(), now);
        clickGain.gain.exponentialRampToValueAtTime(0.0001, now + clickDuration);

        clickOsc.connect(clickGain);
        clickGain.connect(record.gainNode);

        clickOsc.start(now);
        clickOsc.stop(now + clickDuration);
      } catch {}
    }, 220);
  }

  _startForest(record) {
    const buffer = this._createNoiseBuffer(7);
    if (!buffer) return;

    const windSource = this.ctx.createBufferSource();
    windSource.buffer = buffer;
    windSource.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.setValueAtTime(450, this.ctx.currentTime);

    const windGain = this.ctx.createGain();
    windGain.gain.setValueAtTime(0.55, this.ctx.currentTime);

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(record.gainNode);

    windSource.start();
    record.nodes.push(windSource, windFilter, windGain);

    record.intervalId = setInterval(() => {
      if (!this.channels.has('forest')) return;
      if (Math.random() > 0.4) return;

      try {
        const now = this.ctx.currentTime;
        const cricketOsc = this.ctx.createOscillator();
        const cricketGain = this.ctx.createGain();

        cricketOsc.type = 'sine';
        cricketOsc.frequency.setValueAtTime(4600 + Math.random() * 400, now);

        cricketGain.gain.setValueAtTime(0.008, now);
        cricketGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

        cricketOsc.connect(cricketGain);
        cricketGain.connect(record.gainNode);

        cricketOsc.start(now);
        cricketOsc.stop(now + 0.07);
      } catch {}
    }, 380);
  }

  playTimerChime() {
    if (!this._initContext()) return;
    try {
      const now = this.ctx.currentTime;
      [523.25, 659.25].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.18);
        g.gain.setValueAtTime(0.08, now + idx * 0.18);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.18 + 0.8);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now + idx * 0.18);
        osc.stop(now + idx * 0.18 + 0.85);
      });
    } catch {}
  }

  stop() {
    for (const key of Array.from(this.channels.keys())) {
      this.stopChannel(key);
    }
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  getActiveChannels() {
    return Array.from(this.channels.entries()).map(([type, rec]) => ({
      type,
      volume: rec.volume
    }));
  }

  getCurrentSound() {
    const keys = Array.from(this.channels.keys());
    return keys[0] || null;
  }

  isPlaying() {
    return this.channels.size > 0;
  }
}

export const ambientAudio = new AmbientAudioManager();
