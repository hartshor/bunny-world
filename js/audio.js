// js/audio.js — Procedural Web Audio SFX & Quirky Cartoon Music for BunnyWorld
(function () {
  const AudioEngine = {
    ctx: null,
    sfxEnabled: true,
    musicEnabled: true,
    musicTimer: null,
    musicStep: 0,
    currentMood: 'playground',

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },

    setMood(mood) {
      this.currentMood = mood || 'playground';
    },

    startMusic() {
      this.init();
      if (this.musicTimer) return;
      this.musicStep = 0;
      // Quirky LucasArts-style bouncy bass + marimba/lead loop
      const themes = {
        playground: {
          tempoMs: 240,
          lead: [523.25, 0, 659.25, 587.33, 523.25, 0, 392.0, 440.0, 523.25, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 0],
          bass: [130.81, 0, 196.0, 0, 146.83, 0, 196.0, 0, 130.81, 0, 196.0, 0, 164.81, 146.83, 130.81, 0]
        },
        house: {
          tempoMs: 250,
          lead: [440.0, 523.25, 0, 587.33, 659.25, 0, 587.33, 523.25, 440.0, 0, 392.0, 440.0, 493.88, 0, 440.0, 0],
          bass: [110.0, 0, 164.81, 0, 130.81, 0, 196.0, 0, 110.0, 0, 146.83, 0, 164.81, 0, 110.0, 0]
        },
        cave: {
          tempoMs: 300,
          lead: [329.63, 0, 392.0, 0, 466.16, 440.0, 0, 392.0, 329.63, 0, 293.66, 0, 329.63, 0, 0, 0],
          bass: [82.41, 0, 0, 98.0, 82.41, 0, 110.0, 0, 82.41, 0, 73.42, 0, 82.41, 0, 98.0, 0]
        },
        shop: {
          tempoMs: 225,
          lead: [587.33, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 0, 493.88, 587.33, 659.25, 0, 587.33, 0, 493.88, 0],
          bass: [196.0, 0, 146.83, 0, 130.81, 0, 196.0, 0, 146.83, 0, 196.0, 0, 164.81, 146.83, 196.0, 0]
        },
        dungeon: {
          tempoMs: 205,
          lead: [293.66, 0, 349.23, 329.63, 293.66, 0, 440.0, 415.3, 392.0, 0, 349.23, 329.63, 293.66, 261.63, 293.66, 0],
          bass: [73.42, 73.42, 0, 87.31, 73.42, 0, 110.0, 0, 98.0, 0, 87.31, 0, 73.42, 65.41, 73.42, 0]
        },
        slide_dungeon: {
          tempoMs: 195,
          lead: [392.0, 0, 466.16, 440.0, 392.0, 0, 587.33, 523.25, 466.16, 0, 440.0, 392.0, 349.23, 392.0, 466.16, 0],
          bass: [98.0, 98.0, 0, 116.54, 98.0, 0, 146.83, 0, 130.81, 0, 116.54, 0, 98.0, 87.31, 98.0, 0]
        },
        savannah: {
          tempoMs: 230,
          lead: [440.0, 523.25, 0, 659.25, 587.33, 523.25, 440.0, 0, 392.0, 440.0, 523.25, 659.25, 587.33, 0, 440.0, 0],
          bass: [110.0, 0, 164.81, 0, 146.83, 0, 110.0, 0, 98.0, 0, 130.81, 0, 146.83, 130.81, 110.0, 0]
        },
        savannah_dungeon: {
          tempoMs: 190,
          lead: [329.63, 0, 349.23, 415.3, 440.0, 0, 415.3, 349.23, 329.63, 0, 293.66, 329.63, 415.3, 349.23, 329.63, 0],
          bass: [82.41, 82.41, 0, 98.0, 82.41, 0, 110.0, 0, 103.83, 0, 98.0, 0, 82.41, 73.42, 82.41, 0]
        },
        forest: {
          tempoMs: 245,
          lead: [392.0, 493.88, 587.33, 0, 523.25, 493.88, 440.0, 0, 392.0, 440.0, 493.88, 587.33, 659.25, 587.33, 493.88, 0],
          bass: [98.0, 0, 146.83, 0, 130.81, 0, 146.83, 0, 98.0, 0, 123.47, 0, 130.81, 146.83, 98.0, 0]
        },
        forest_dungeon: {
          tempoMs: 185,
          lead: [261.63, 0, 311.13, 293.66, 261.63, 0, 392.0, 369.99, 349.23, 0, 311.13, 293.66, 261.63, 233.08, 261.63, 0],
          bass: [65.41, 65.41, 0, 77.78, 65.41, 0, 98.0, 0, 87.31, 0, 77.78, 0, 65.41, 58.27, 65.41, 0]
        },
        workbench_dungeon: {
          tempoMs: 175,
          lead: [329.63, 0, 392.0, 440.0, 493.88, 0, 440.0, 392.0, 329.63, 0, 293.66, 329.63, 392.0, 493.88, 523.25, 0],
          bass: [82.41, 82.41, 0, 110.0, 98.0, 0, 123.47, 0, 82.41, 82.41, 73.42, 0, 98.0, 110.0, 82.41, 0]
        },
        final_boss: {
          tempoMs: 160,
          lead: [293.66, 349.23, 440.0, 0, 415.3, 392.0, 349.23, 329.63, 293.66, 0, 440.0, 523.25, 587.33, 523.25, 440.0, 0],
          bass: [73.42, 73.42, 87.31, 0, 110.0, 103.83, 98.0, 87.31, 73.42, 73.42, 110.0, 0, 146.83, 130.81, 110.0, 0]
        }
      };

      const tick = () => {
        if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') {
          this.musicTimer = setTimeout(tick, 300);
          return;
        }
        const theme = themes[this.currentMood] || themes.playground;
        const idx = this.musicStep % theme.lead.length;
        const leadNote = theme.lead[idx];
        const bassNote = theme.bass[idx];
        const now = this.ctx.currentTime;

        if (leadNote > 0) {
          this._playTone(leadNote, 'triangle', 0.045, 0.16, now);
        }
        if (bassNote > 0) {
          this._playTone(bassNote, 'sine', 0.06, 0.2, now);
        }
        this.musicStep++;
        this.musicTimer = setTimeout(tick, theme.tempoMs);
      };
      this.musicTimer = setTimeout(tick, 220);
    },

    toggleMusic() {
      this.musicEnabled = !this.musicEnabled;
      return this.musicEnabled;
    },

    toggleSfx() {
      this.sfxEnabled = !this.sfxEnabled;
      return this.sfxEnabled;
    },

    _playTone(freq, type, vol, dur, startTime, freqEnd) {
      if (!this.ctx) return;
      try {
        const t0 = Math.max(this.ctx.currentTime, startTime || this.ctx.currentTime);
        const safeDur = Math.max(0.03, dur || 0.1);
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(Math.max(20, freq), t0);
        if (freqEnd) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + safeDur);
        }
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + safeDur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t0);
        osc.stop(t0 + safeDur + 0.02);
      } catch (e) {}
    },

    _playNoise(vol, dur, filterFreq) {
      if (!this.ctx || !this.sfxEnabled) return;
      try {
        const safeDur = Math.max(0.03, dur || 0.1);
        const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * safeDur));
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = filterFreq || 900;
        const gain = this.ctx.createGain();
        const now = this.ctx.currentTime;
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + safeDur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        src.start(now);
      } catch (e) {}
    },

    play(name) {
      if (!this.sfxEnabled) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      switch (name) {
        case 'click':
          this._playTone(540, 'triangle', 0.08, 0.06, now, 720);
          break;
        case 'step':
          this._playTone(170 + Math.random() * 40, 'sine', 0.03, 0.04, now, 110);
          break;
        case 'hop':
          this._playTone(320, 'sine', 0.045, 0.09, now, 540);
          break;
        case 'slide':
          this._playTone(880, 'sine', 0.1, 0.9, now, 260);
          break;
        case 'crack':
          this._playNoise(0.22, 0.14, 1800);
          this._playTone(420, 'square', 0.08, 0.08, now + 0.03, 180);
          break;
        case 'mama':
          // Cute two-syllable chirpy "Ma-ma!"
          this._playTone(580, 'triangle', 0.12, 0.14, now, 740);
          this._playTone(620, 'triangle', 0.13, 0.18, now + 0.17, 880);
          break;
        case 'pickup':
          this._playTone(440, 'triangle', 0.11, 0.09, now, 660);
          this._playTone(660, 'triangle', 0.11, 0.14, now + 0.08, 880);
          break;
        case 'thump':
          this._playTone(150, 'square', 0.14, 0.14, now, 55);
          this._playNoise(0.14, 0.1, 450);
          break;
        case 'sap':
          this._playTone(260, 'sine', 0.12, 0.14, now, 520);
          this._playTone(460, 'sine', 0.08, 0.1, now + 0.1, 310);
          break;
        case 'bonk':
          this._playTone(320, 'sawtooth', 0.16, 0.12, now, 90);
          this._playTone(680, 'sine', 0.08, 0.25, now + 0.1, 520);
          this._playTone(580, 'sine', 0.08, 0.25, now + 0.22, 460);
          break;
        case 'heal':
          this._playTone(440, 'sine', 0.1, 0.1, now, 554);
          this._playTone(554, 'sine', 0.1, 0.1, now + 0.09, 659);
          this._playTone(659, 'sine', 0.12, 0.18, now + 0.18, 880);
          break;
        case 'zap':
          for (let i = 0; i < 6; i++) {
            this._playTone(250 + (i % 2) * 550 + i * 70, 'sawtooth', 0.1, 0.08, now + i * 0.06, 980);
          }
          this._playNoise(0.18, 0.35, 2200);
          break;
        case 'minecart':
          this._playNoise(0.2, 0.5, 320);
          this._playTone(130, 'sawtooth', 0.12, 0.45, now, 75);
          this._playTone(210, 'square', 0.16, 0.18, now + 0.42, 60);
          break;
        case 'push':
          this._playTone(220, 'triangle', 0.12, 0.16, now, 340);
          this._playNoise(0.1, 0.12, 650);
          break;
        case 'potion':
          [392, 493.88, 587.33, 783.99, 987.77].forEach((n, idx) => {
            this._playTone(n, 'triangle', 0.12, 0.18, now + idx * 0.09, n * 1.05);
          });
          break;
        case 'victory':
          [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((n, idx) => {
            this._playTone(n, 'triangle', 0.14, 0.24, now + idx * 0.13);
          });
          break;
        case 'talk':
          this._playTone(280 + Math.random() * 140, 'triangle', 0.04, 0.05, now);
          break;
        case 'door':
          this._playTone(240, 'triangle', 0.08, 0.1, now, 340);
          break;
        case 'evil':
          [311.13, 293.66, 277.18, 220, 146.83].forEach((n, idx) => {
            this._playTone(n, 'sawtooth', 0.14, 0.19, now + idx * 0.12, n * 0.88);
          });
          this._playNoise(0.2, 0.4, 700);
          break;
        case 'chop':
          this._playNoise(0.22, 0.14, 700);
          this._playTone(190, 'square', 0.15, 0.12, now, 65);
          this._playTone(120, 'triangle', 0.14, 0.22, now + 0.12, 48);
          break;
        case 'spear':
          this._playTone(680, 'sawtooth', 0.12, 0.12, now, 220);
          this._playNoise(0.2, 0.14, 1600);
          break;
        case 'slash':
          this._playNoise(0.18, 0.11, 2100);
          this._playTone(540, 'triangle', 0.12, 0.11, now, 180);
          break;
        case 'block':
          this._playTone(880, 'square', 0.12, 0.09, now, 1180);
          this._playTone(660, 'triangle', 0.11, 0.14, now + 0.04, 480);
          break;
        case 'enemy_hit':
          this._playTone(220, 'sawtooth', 0.14, 0.12, now, 95);
          this._playNoise(0.16, 0.1, 900);
          break;
        case 'enemy_die':
          this._playTone(340, 'sawtooth', 0.13, 0.12, now, 180);
          this._playTone(180, 'square', 0.13, 0.22, now + 0.1, 60);
          break;
        case 'mine':
          this._playTone(920, 'triangle', 0.14, 0.1, now, 1320);
          this._playNoise(0.18, 0.12, 2400);
          break;
        case 'buy':
          this._playTone(587.33, 'triangle', 0.12, 0.09, now);
          this._playTone(880, 'triangle', 0.13, 0.16, now + 0.08);
          break;
        case 'roar':
          this._playTone(115, 'sawtooth', 0.18, 0.4, now, 52);
          this._playNoise(0.22, 0.36, 380);
          break;
        case 'arrow':
          this._playTone(480, 'triangle', 0.11, 0.08, now, 920);
          this._playNoise(0.14, 0.12, 2600);
          break;
        case 'freeze':
          [880, 1174.66, 1318.5, 1046.5].forEach((n, idx) => {
            this._playTone(n, 'sine', 0.12, 0.14, now + idx * 0.055, n * 0.94);
          });
          break;
        case 'spider':
          this._playTone(760, 'square', 0.08, 0.06, now, 520);
          this._playTone(640, 'square', 0.08, 0.06, now + 0.05, 880);
          break;
        case 'stomp':
          this._playTone(95, 'sawtooth', 0.2, 0.28, now, 36);
          this._playNoise(0.24, 0.26, 220);
          break;
        case 'shield_break':
          this._playTone(360, 'sawtooth', 0.16, 0.16, now, 90);
          this._playNoise(0.22, 0.18, 1200);
          break;
        case 'dart':
          this._playTone(920, 'triangle', 0.11, 0.08, now, 1420);
          this._playNoise(0.12, 0.08, 3200);
          break;
        case 'chest':
          [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => {
            this._playTone(n, 'triangle', 0.13, 0.16, now + idx * 0.08);
          });
          break;
        case 'zombie':
          this._playTone(145, 'sawtooth', 0.1, 0.24, now, 105);
          break;
        case 'skeleton':
          this._playTone(840, 'square', 0.08, 0.05, now, 420);
          this._playTone(720, 'square', 0.08, 0.05, now + 0.06, 380);
          break;
        case 'slime':
          this._playTone(220, 'sine', 0.12, 0.14, now, 520);
          this._playTone(460, 'sine', 0.09, 0.1, now + 0.09, 180);
          break;
        case 'curse':
          [622.25, 554.37, 466.16, 311.13].forEach((n, idx) => {
            this._playTone(n, 'sawtooth', 0.13, 0.15, now + idx * 0.09, n * 0.9);
          });
          break;
        case 'sleep':
          [523.25, 440.0, 392.0, 329.63].forEach((n, idx) => {
            this._playTone(n, 'sine', 0.1, 0.24, now + idx * 0.18, n * 0.96);
          });
          break;
        case 'secret':
          [220.0, 277.18, 329.63, 440.0, 554.37, 659.25].forEach((n, idx) => {
            this._playTone(n, 'triangle', 0.13, 0.2, now + idx * 0.09);
          });
          this._playNoise(0.22, 0.45, 280);
          break;
        case 'hyena':
          this._playTone(420, 'sawtooth', 0.1, 0.08, now, 620);
          this._playTone(460, 'sawtooth', 0.1, 0.09, now + 0.09, 690);
          break;
        case 'scorpion':
          this._playTone(880, 'square', 0.08, 0.06, now, 420);
          this._playNoise(0.14, 0.1, 2400);
          break;
        case 'fox':
          this._playTone(720, 'triangle', 0.1, 0.08, now, 980);
          this._playTone(860, 'triangle', 0.08, 0.08, now + 0.08, 640);
          break;
        case 'reflect':
          this._playTone(660, 'sine', 0.14, 0.09, now, 1320);
          this._playTone(1046.5, 'triangle', 0.13, 0.16, now + 0.05, 1760);
          this._playNoise(0.12, 0.08, 3200);
          break;
        case 'boomerang':
          this._playTone(360, 'triangle', 0.11, 0.12, now, 580);
          this._playTone(540, 'triangle', 0.09, 0.12, now + 0.1, 340);
          break;
        case 'climb':
          for (let i = 0; i < 4; i++) {
            this._playTone(180 + i * 70, 'square', 0.09, 0.07, now + i * 0.07, 240 + i * 80);
          }
          break;
        case 'water':
          this._playNoise(0.2, 0.16, 2600);
          this._playTone(460, 'sine', 0.12, 0.12, now, 980);
          this._playTone(720, 'triangle', 0.08, 0.1, now + 0.06, 420);
          break;
        case 'bedbug':
          this._playTone(980, 'square', 0.07, 0.04, now, 620);
          this._playTone(840, 'square', 0.07, 0.04, now + 0.045, 1120);
          break;
        case 'dragon':
          this._playTone(92, 'sawtooth', 0.2, 0.42, now, 46);
          this._playNoise(0.24, 0.36, 520);
          this._playTone(185, 'triangle', 0.12, 0.28, now + 0.06, 110);
          break;
        default:
          this._playTone(440, 'sine', 0.06, 0.08, now);
      }
    }
  };

  window.BunnyAudio = AudioEngine;
})();
