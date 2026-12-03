/**
 * ============================================================================
 *  INTERACTIVE BIRTHDAY CAKE & CANDLE BLOWING (TAP OR MICROPHONE)
 * ============================================================================
 */
(function () {
  "use strict";

  class BirthdayCakeController {
    constructor(config) {
      this.config = config || {};
      this.count = Math.min(10, Math.max(1, Number(this.config.candleCount) || 5));
      this.litStates = new Array(this.count).fill(true);
      this.celebrated = false;

      // Mic state
      this.micActive = false;
      this.micStream = null;
      this.micAudioCtx = null;
      this.micRaf = null;
      this.blowCooldown = 0;

      // DOM elements
      this.candlesRow = document.getElementById("candles-row");
      this.statusEl = document.getElementById("candle-status");
      this.blowAllBtn = document.getElementById("blow-all-btn");
      this.micBtn = document.getElementById("mic-blow-btn");
      this.relightBtn = document.getElementById("relight-btn");
      this.micMeterWrap = document.getElementById("mic-meter-wrap");
      this.micBarFill = document.getElementById("mic-bar-fill");
      this.micFeedback = document.getElementById("mic-feedback");
      this.wishReveal = document.getElementById("wish-reveal");
    }

    init() {
      if (!this.candlesRow) return;
      this.renderCandles();
      this.updateStatus();
      this.bindEvents();
    }

    renderCandles() {
      this.candlesRow.innerHTML = "";
      for (let i = 0; i < this.count; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "candle-btn";
        btn.dataset.index = String(i);
        btn.setAttribute("aria-label", `Blow out candle ${i + 1}`);
        btn.setAttribute("aria-pressed", "false");

        btn.innerHTML = `
          <span class="candle-smoke" aria-hidden="true"></span>
          <span class="candle-flame-wrap" aria-hidden="true">
            <span class="candle-glow"></span>
            <span class="candle-flame"></span>
          </span>
          <span class="candle-wick" aria-hidden="true"></span>
          <span class="candle-stick" aria-hidden="true"></span>
        `;

        btn.addEventListener("click", () => this.extinguishCandle(i));
        this.candlesRow.appendChild(btn);
      }
    }

    bindEvents() {
      if (this.blowAllBtn) {
        this.blowAllBtn.addEventListener("click", () => this.blowOutAllSequentially());
      }
      if (this.relightBtn) {
        this.relightBtn.addEventListener("click", () => this.relightAll());
      }
      if (this.micBtn) {
        this.micBtn.addEventListener("click", () => this.toggleMicrophone());
      }
    }

    extinguishCandle(index) {
      if (!this.litStates[index]) return;
      this.litStates[index] = false;

      const btn = this.candlesRow.querySelector(`.candle-btn[data-index="${index}"]`);
      if (btn) {
        btn.classList.add("is-blown", "just-blown");
        btn.setAttribute("aria-pressed", "true");
        btn.setAttribute("aria-label", `Candle ${index + 1} blown out`);
      }

      if (window.BirthdayAudio) {
        window.BirthdayAudio.playCandleBlow();
      }

      this.updateStatus();
      this.checkAllBlownOut();
    }

    blowOutAllSequentially() {
      const litIndices = [];
      this.litStates.forEach((lit, idx) => {
        if (lit) litIndices.push(idx);
      });
      if (litIndices.length === 0) return;

      this.candlesRow.classList.add("is-windy");
      litIndices.forEach((candleIdx, step) => {
        window.setTimeout(() => {
          this.extinguishCandle(candleIdx);
          if (step === litIndices.length - 1) {
            this.candlesRow.classList.remove("is-windy");
          }
        }, step * 120);
      });
    }

    relightAll() {
      this.litStates.fill(true);
      this.celebrated = false;

      const buttons = this.candlesRow.querySelectorAll(".candle-btn");
      buttons.forEach((btn, idx) => {
        btn.classList.remove("is-blown", "just-blown");
        btn.setAttribute("aria-pressed", "false");
        btn.setAttribute("aria-label", `Blow out candle ${idx + 1}`);
      });

      if (this.wishReveal) this.wishReveal.classList.add("hidden");
      if (this.relightBtn) this.relightBtn.classList.add("hidden");
      if (this.blowAllBtn) this.blowAllBtn.classList.remove("hidden");
      this.updateStatus();
    }

    updateStatus() {
      if (!this.statusEl) return;
      const remaining = this.litStates.filter(Boolean).length;
      if (remaining === 0) {
        this.statusEl.textContent = "All candles blown out ✨";
      } else if (remaining === 1) {
        this.statusEl.textContent = "1 candle left — make your wish count!";
      } else {
        this.statusEl.textContent = `${remaining} candles glowing • Tap a flame or blow them out`;
      }
    }

    checkAllBlownOut() {
      const remaining = this.litStates.filter(Boolean).length;
      if (remaining > 0 || this.celebrated) return;

      this.celebrated = true;
      this.stopMicrophone();

      if (this.blowAllBtn) this.blowAllBtn.classList.add("hidden");
      if (this.relightBtn) this.relightBtn.classList.remove("hidden");

      if (this.wishReveal) {
        this.wishReveal.classList.remove("hidden");
      }

      if (window.BirthdayAudio) {
        window.BirthdayAudio.playWishSparkle();
      }

      if (window.BirthdayConfetti) {
        window.BirthdayConfetti.launch({ count: 95, x: 0.5, y: 0.55 });
        window.setTimeout(() => {
          window.BirthdayConfetti.launch({ count: 55, x: 0.3, y: 0.62 });
          window.BirthdayConfetti.launch({ count: 55, x: 0.7, y: 0.62 });
        }, 280);
      }
    }

    async toggleMicrophone() {
      if (this.micActive) {
        this.stopMicrophone();
        return;
      }

      if (this.micFeedback) this.micFeedback.classList.add("hidden");

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        this.showMicMessage(
          "Microphone access isn't supported in this browser context. Tap the candles or click 'Blow Out All Candles' instead!"
        );
        return;
      }

      try {
        this.micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
          }
        });

        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.micAudioCtx = new AudioCtx();
        const source = this.micAudioCtx.createMediaStreamSource(this.micStream);
        const analyser = this.micAudioCtx.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        this.micActive = true;

        if (this.micBtn) {
          this.micBtn.classList.add("is-active");
          this.micBtn.textContent = "Stop Microphone";
        }
        if (this.micMeterWrap) this.micMeterWrap.classList.remove("hidden");

        const monitor = () => {
          if (!this.micActive) return;

          analyser.getByteTimeDomainData(dataArray);
          let sumSquares = 0;
          for (let i = 0; i < dataArray.length; i++) {
            const norm = (dataArray[i] - 128) / 128;
            sumSquares += norm * norm;
          }
          const rms = Math.sqrt(sumSquares / dataArray.length);
          const meterPct = Math.min(100, Math.round(rms * 380));

          if (this.micBarFill) {
            this.micBarFill.style.width = `${meterPct}%`;
          }

          if (rms > 0.085) {
            this.candlesRow.classList.add("is-windy");
          } else {
            this.candlesRow.classList.remove("is-windy");
          }

          const now = Date.now();
          if (rms > 0.13 && now - this.blowCooldown > 175) {
            this.blowCooldown = now;
            const nextLit = this.litStates.findIndex(Boolean);
            if (nextLit !== -1) {
              this.extinguishCandle(nextLit);
            }
          }

          this.micRaf = window.requestAnimationFrame(monitor);
        };

        monitor();
      } catch (err) {
        this.stopMicrophone();
        this.showMicMessage(
          "Couldn't access the microphone—no worries, tap the candles or click 'Blow Out All Candles'!"
        );
      }
    }

    stopMicrophone() {
      this.micActive = false;
      this.candlesRow.classList.remove("is-windy");

      if (this.micRaf) {
        window.cancelAnimationFrame(this.micRaf);
        this.micRaf = null;
      }
      if (this.micStream) {
        this.micStream.getTracks().forEach((track) => track.stop());
        this.micStream = null;
      }
      if (this.micAudioCtx) {
        this.micAudioCtx.close().catch(() => {});
        this.micAudioCtx = null;
      }
      if (this.micMeterWrap) this.micMeterWrap.classList.add("hidden");
      if (this.micBarFill) this.micBarFill.style.width = "0%";
      if (this.micBtn) {
        this.micBtn.classList.remove("is-active");
        this.micBtn.textContent = "🎙️ Use Microphone to Blow";
      }
    }

    showMicMessage(msg) {
      if (!this.micFeedback) return;
      this.micFeedback.textContent = msg;
      this.micFeedback.classList.remove("hidden");
    }
  }

  window.BirthdayCakeController = BirthdayCakeController;
})();
