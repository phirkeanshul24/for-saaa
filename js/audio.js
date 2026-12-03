/**
 * ============================================================================
 *  BIRTHDAY AUDIO & MUSIC BOX ENGINE
 * ============================================================================
 *  Provides:
 *  - A gentle, warm music-box synthesizer ("Happy Birthday" + soft chord loop)
 *  - Optional custom MP3/audio file playback with automatic synth fallback
 *  - Subtle tactile UI sound effects (wax seal, card flip, wish chimes)
 */
(function () {
  "use strict";

  const NOTE_FREQ = {
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
    C3: 130.81, F3: 174.61, G3: 196.0, A3: 220.0, E3: 164.81, D3: 146.83
  };

  // Gentle waltz tempo Happy Birthday melody + warm closing arpeggio
  const MELODY_SEQUENCE = [
    // "Happy birthday to you"
    { n: "G4", d: 0.42, bass: "C3" },
    { n: "G4", d: 0.25 },
    { n: "A4", d: 0.65 },
    { n: "G4", d: 0.65, bass: "E3" },
    { n: "C5", d: 0.65, bass: "G3" },
    { n: "B4", d: 1.25 },

    // "Happy birthday to you"
    { n: "G4", d: 0.42, bass: "G3" },
    { n: "G4", d: 0.25 },
    { n: "A4", d: 0.65 },
    { n: "G4", d: 0.65, bass: "D3" },
    { n: "D5", d: 0.65, bass: "G3" },
    { n: "C5", d: 1.25, bass: "C3" },

    // "Happy birthday dear..."
    { n: "G4", d: 0.42, bass: "C3" },
    { n: "G4", d: 0.25 },
    { n: "G5", d: 0.65, bass: "E3" },
    { n: "E5", d: 0.65 },
    { n: "C5", d: 0.65, bass: "F3" },
    { n: "B4", d: 0.65 },
    { n: "A4", d: 1.15, bass: "D3" },

    // "Happy birthday to you"
    { n: "F5", d: 0.42, bass: "F3" },
    { n: "F5", d: 0.25 },
    { n: "E5", d: 0.65, bass: "C3" },
    { n: "C5", d: 0.65, bass: "G3" },
    { n: "D5", d: 0.65 },
    { n: "C5", d: 1.65, bass: "C3" },

    // Soft romantic interlude chords before looping
    { n: "E5", d: 0.75, bass: "A3" },
    { n: "C5", d: 0.75 },
    { n: "B4", d: 0.9, bass: "E3" },
    { n: "A4", d: 0.75, bass: "F3" },
    { n: "C5", d: 0.75 },
    { n: "G4", d: 1.6, bass: "G3" }
  ];

  class BirthdayAudioManager {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.isPlaying = false;
      this.mode = "synth";
      this.audioEl = null;
      this.melodyTimer = null;
      this.stepIdx = 0;
      this.onStateChange = null;
    }

    init(musicConfig) {
      this.config = musicConfig || {};
      this.mode = this.config.mode || "synth";

      if (this.mode === "audio" && this.config.audioSrc) {
        this.audioEl = new Audio(this.config.audioSrc);
        this.audioEl.loop = true;
        this.audioEl.volume = 0.65;
        this.audioEl.addEventListener("error", () => {
          // Graceful fallback to built-in music box if custom MP3 isn't added yet
          this.mode = "synth";
          this.audioEl = null;
          if (this.isPlaying) {
            this.startSynthLoop();
          }
        });
      }
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.52;

        // Warm low-pass filter so music box sounds velvety, never harsh
        this.filter = this.ctx.createBiquadFilter();
        this.filter.type = "lowpass";
        this.filter.frequency.value = 2400;

        this.masterGain.connect(this.filter);
        this.filter.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    playTone(freq, duration, volume = 0.14, delay = 0, type = "sine") {
      const ctx = this.ensureContext();
      if (!ctx || !freq) return;

      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);

      // Gentle music-box harmonic shimmer an octave above
      overtone.type = "sine";
      overtone.frequency.setValueAtTime(freq * 2, start);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.18, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 1.45);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(this.masterGain);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + duration * 1.5);
      overtone.stop(start + duration * 1.5);
    }

    startSynthLoop() {
      this.stopSynthLoop();
      this.ensureContext();

      const tick = () => {
        if (!this.isPlaying || this.mode !== "synth") return;
        const step = MELODY_SEQUENCE[this.stepIdx];
        this.playTone(NOTE_FREQ[step.n], step.d, 0.14, 0, "triangle");
        if (step.bass && NOTE_FREQ[step.bass]) {
          this.playTone(NOTE_FREQ[step.bass], step.d * 2.1, 0.08, 0, "sine");
        }
        this.stepIdx = (this.stepIdx + 1) % MELODY_SEQUENCE.length;
        this.melodyTimer = window.setTimeout(tick, step.d * 1000);
      };

      tick();
    }

    stopSynthLoop() {
      if (this.melodyTimer) {
        window.clearTimeout(this.melodyTimer);
        this.melodyTimer = null;
      }
    }

    async play() {
      if (this.mode === "embed") return;
      this.isPlaying = true;
      this.notify();

      if (this.mode === "audio" && this.audioEl) {
        try {
          await this.audioEl.play();
          return;
        } catch (err) {
          // Fall back cleanly if file missing or blocked
          this.mode = "synth";
        }
      }
      this.startSynthLoop();
    }

    pause() {
      this.isPlaying = false;
      this.stopSynthLoop();
      if (this.audioEl) {
        this.audioEl.pause();
      }
      this.notify();
    }

    toggle() {
      if (this.isPlaying) {
        this.pause();
      } else {
        this.play();
      }
    }

    notify() {
      if (typeof this.onStateChange === "function") {
        this.onStateChange(this.isPlaying);
      }
    }

    // Subtle UI Sound Effects
    playSealBreak() {
      if (!this.ctx && !this.isPlaying) return;
      this.playTone(NOTE_FREQ.C5, 0.35, 0.11, 0, "sine");
      this.playTone(NOTE_FREQ.E5, 0.4, 0.11, 0.08, "sine");
      this.playTone(NOTE_FREQ.G5, 0.65, 0.12, 0.16, "sine");
    }

    playCardFlip() {
      if (!this.ctx && !this.isPlaying) return;
      this.playTone(NOTE_FREQ.A4, 0.18, 0.07, 0, "triangle");
      this.playTone(NOTE_FREQ.C5, 0.25, 0.07, 0.05, "sine");
    }

    playCandleBlow() {
      if (!this.ctx) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      // Soft airy puff using short filtered white noise
      const bufferSize = Math.floor(ctx.sampleRate * 0.18);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 650;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    }

    playWishSparkle() {
      if (!this.ctx && !this.isPlaying) return;
      const notes = ["C5", "E5", "G5", "B4", "D5", "G5", "C5"];
      notes.forEach((n, idx) => {
        this.playTone(NOTE_FREQ[n], 0.55, 0.09, idx * 0.085, "sine");
      });
    }
  }

  window.BirthdayAudio = new BirthdayAudioManager();
})();
