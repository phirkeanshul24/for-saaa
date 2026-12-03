/**
 * ============================================================================
 *  FLOATING PETALS & CELEBRATION CONFETTI
 * ============================================================================
 */
(function () {
  "use strict";

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── 1. Gentle Hero Floating Petals & Golden Motes ──────────────────────────
  function initHeroPetals(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || prefersReducedMotion()) return;

    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let particles = [];

    const resize = () => {
      const parent = canvas.parentElement;
      width = canvas.width = parent ? parent.clientWidth : window.innerWidth;
      height = canvas.height = parent ? parent.clientHeight : window.innerHeight;
    };

    const makePetal = (randomY = false) => {
      const isMote = Math.random() < 0.42;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -20,
        size: isMote ? 2 + Math.random() * 2.4 : 6 + Math.random() * 6,
        speedY: isMote ? 0.22 + Math.random() * 0.35 : 0.38 + Math.random() * 0.52,
        speedX: (Math.random() - 0.5) * 0.45,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.015,
        swayPhase: Math.random() * Math.PI * 2,
        isMote,
        alpha: isMote ? 0.3 + Math.random() * 0.35 : 0.4 + Math.random() * 0.35,
        color: isMote
          ? "#d5ad6d"
          : Math.random() > 0.45
          ? "#dfb0b6"
          : "#edd3ce"
      };
    };

    resize();
    const count = Math.min(28, Math.max(14, Math.floor(width / 48)));
    for (let i = 0; i < count; i++) {
      particles.push(makePetal(true));
    }

    window.addEventListener("resize", resize);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.swayPhase += 0.015;
        p.x += p.speedX + Math.sin(p.swayPhase) * 0.35;
        p.y += p.speedY;
        p.angle += p.spin;

        if (p.y > height + 24) {
          particles[i] = makePetal(false);
          continue;
        }
        if (p.x > width + 24) p.x = -20;
        if (p.x < -24) p.x = width + 20;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;

        if (p.isMote) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Soft organic petal silhouette
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      window.requestAnimationFrame(draw);
    };

    window.requestAnimationFrame(draw);
  }

  // ── 2. Warm Rose-Gold Confetti Burst ───────────────────────────────────────
  class ConfettiBurst {
    constructor(canvasId) {
      this.canvas = document.getElementById(canvasId);
      this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
      this.pieces = [];
      this.running = false;
      this.colors = ["#b85d68", "#d4949c", "#c49a5c", "#ead2a8", "#7a8b74", "#c87b64"];

      if (this.canvas) {
        this.resize();
        window.addEventListener("resize", () => this.resize());
      }
    }

    resize() {
      if (!this.canvas) return;
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    }

    launch(options = {}) {
      if (!this.ctx || prefersReducedMotion()) return;
      const count = options.count || 75;
      const originX = (options.x ?? 0.5) * this.canvas.width;
      const originY = (options.y ?? 0.58) * this.canvas.height;

      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
        const velocity = 5 + Math.random() * 9.5;
        this.pieces.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity - 2,
          w: 6 + Math.random() * 6,
          h: 4 + Math.random() * 4,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.2,
          color: this.colors[Math.floor(Math.random() * this.colors.length)],
          alpha: 1,
          isCircle: Math.random() > 0.72
        });
      }

      if (!this.running) {
        this.running = true;
        this.animate();
      }
    }

    animate() {
      if (!this.ctx) return;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      for (let i = this.pieces.length - 1; i >= 0; i--) {
        const p = this.pieces[i];
        p.vy += 0.22; // gravity
        p.vx *= 0.99; // air drag
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;

        if (p.y > this.canvas.height * 0.85) {
          p.alpha -= 0.03;
        }

        if (p.alpha <= 0 || p.y > this.canvas.height + 30) {
          this.pieces.splice(i, 1);
          continue;
        }

        this.ctx.save();
        this.ctx.globalAlpha = Math.max(0, p.alpha);
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rotation);
        this.ctx.fillStyle = p.color;

        if (p.isCircle) {
          this.ctx.beginPath();
          this.ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
          this.ctx.fill();
        } else {
          this.ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        this.ctx.restore();
      }

      if (this.pieces.length > 0) {
        window.requestAnimationFrame(() => this.animate());
      } else {
        this.running = false;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    }
  }

  window.initHeroPetals = initHeroPetals;
  window.BirthdayConfetti = new ConfettiBurst("confetti-canvas");
})();
