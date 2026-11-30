/**
 * Procedural Web Audio API Sound Generator for Distraction-Free Writing Mode
 * Provides serene ambient soundscapes (Rain, Cafe, Fireplace) with ZERO external audio files or downloads.
 */

class AmbientAudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.currentType = null;
    this.isPlayingState = false;
    this.volume = 0.5;
    this.activeNodes = [];
    this.intervalId = null;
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

    // Pink noise approximation using Paul Kellet's filter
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

  play(type) {
    if (!this._initContext()) return;
    this.stop();

    if (!type || type === 'none') {
      this.currentType = null;
      this.isPlayingState = false;
      return;
    }

    this.currentType = type;
    this.isPlayingState = true;

    if (type === 'rain') {
      this._startRain();
    } else if (type === 'cafe') {
      this._startCafe();
    } else if (type === 'fireplace') {
      this._startFireplace();
    } else if (type === 'vinyl') {
      this._startVinyl();
    } else if (type === 'forest') {
      this._startForest();
    }
  }

  _startRain() {
    const buffer = this._createNoiseBuffer(6);
    if (!buffer) return;

    // Steady rain shower background
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    // Bandpass filter to sculpt rain hiss into soft soothing shower
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, this.ctx.currentTime);
    filter.Q.setValueAtTime(1.0, this.ctx.currentTime);

    const rainGain = this.ctx.createGain();
    rainGain.gain.setValueAtTime(0.7, this.ctx.currentTime);

    noiseSource.connect(filter);
    filter.connect(rainGain);
    rainGain.connect(this.masterGain);

    noiseSource.start();
    this.activeNodes.push(noiseSource, filter, rainGain);

    // Random gentle water droplets
    this.intervalId = setInterval(() => {
      if (!this.isPlayingState || this.currentType !== 'rain') return;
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
        dropGain.connect(this.masterGain);

        osc.start(now);
        osc.stop(now + 0.1);
      } catch (e) {
        // Ignore audio node race conditions
      }
    }, 450);
  }

  _startCafe() {
    const buffer = this._createNoiseBuffer(8);
    if (!buffer) return;

    // Warm, muffled low-frequency room murmur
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
    cafeGain.connect(this.masterGain);

    noiseSource.start();
    this.activeNodes.push(noiseSource, lowpass, peak1, cafeGain);
  }

  _startFireplace() {
    const buffer = this._createNoiseBuffer(5);
    if (!buffer) return;

    // Deep warm rumble of burning wood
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
    fireGain.connect(this.masterGain);

    noiseSource.start();
    this.activeNodes.push(noiseSource, lowpass, fireGain);

    // Occasional crackling wood pops & sparks
    this.intervalId = setInterval(() => {
      if (!this.isPlayingState || this.currentType !== 'fireplace') return;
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
        popGain.connect(this.masterGain);

        popOsc.start(now);
        popOsc.stop(now + popDuration);
      } catch (e) {
        // Ignore node race conditions
      }
    }, 280);
  }

  _startVinyl() {
    const buffer = this._createNoiseBuffer(6);
    if (!buffer) return;

    // Warm analog low-frequency tape warmth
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
    warmGain.connect(this.masterGain);

    noiseSource.start();
    this.activeNodes.push(noiseSource, lowpass, warmGain);

    // Subtle high-frequency vinyl needle hiss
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
    hissGain.connect(this.masterGain);

    hissSource.start();
    this.activeNodes.push(hissSource, highpass, hissGain);

    // Occasional gentle vinyl crackle / pop
    this.intervalId = setInterval(() => {
      if (!this.isPlayingState || this.currentType !== 'vinyl') return;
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
        clickGain.connect(this.masterGain);

        clickOsc.start(now);
        clickOsc.stop(now + clickDuration);
      } catch (e) {
        // Ignore node race conditions
      }
    }, 220);
  }

  _startForest() {
    const buffer = this._createNoiseBuffer(7);
    if (!buffer) return;

    // Night wind rustling gently through leaves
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
    windGain.connect(this.masterGain);

    windSource.start();
    this.activeNodes.push(windSource, windFilter, windGain);

    // Gentle night crickets in the distance
    this.intervalId = setInterval(() => {
      if (!this.isPlayingState || this.currentType !== 'forest') return;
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
        cricketGain.connect(this.masterGain);

        cricketOsc.start(now);
        cricketOsc.stop(now + 0.07);
      } catch (e) {
        // Ignore node race conditions
      }
    }, 380);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    for (const node of this.activeNodes) {
      try {
        if (node.stop) node.stop();
        if (node.disconnect) node.disconnect();
      } catch (e) {
        // Ignore already disconnected nodes
      }
    }
    this.activeNodes = [];
    this.currentType = null;
    this.isPlayingState = false;
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  getCurrentSound() {
    return this.currentType;
  }

  isPlaying() {
    return this.isPlayingState;
  }
}

export const ambientAudio = new AmbientAudioManager();
