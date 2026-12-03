/**
 * ============================================================================
 *  HEART-SHAPED QR CODE RENDERER & PRINTABLE CARD EXPORTER
 * ============================================================================
 */
(function () {
  "use strict";

  const PALETTES = {
    rose: {
      name: "Rose & Espresso",
      bg: "#FFFDF9",
      cardBg: "#FAF6F0",
      qrDark: "#3A1E24",
      eyeOuter: "#943440",
      eyeInner: "#B85D68",
      lobeColors: ["#D78992", "#E6B1B7", "#C49A5C", "#E8D3B0"],
      accent: "#B85D68",
      ink: "#2A201B",
      muted: "#68584F",
      gold: "#C49A5C"
    },
    crimson: {
      name: "Crimson Wax",
      bg: "#FFFDF9",
      cardBg: "#FAF5EE",
      qrDark: "#7D1E2A",
      eyeOuter: "#5E131D",
      eyeInner: "#A63240",
      lobeColors: ["#C85E6A", "#DF969E", "#B84755", "#E9BFC3"],
      accent: "#943440",
      ink: "#2A201B",
      muted: "#6E5552",
      gold: "#C49A5C"
    },
    classic: {
      name: "Classic High-Contrast",
      bg: "#FFFFFF",
      cardBg: "#FAF6F0",
      qrDark: "#1C1412",
      eyeOuter: "#1C1412",
      eyeInner: "#B85D68",
      lobeColors: ["#C87B84", "#DFAAAF", "#C49A5C", "#E6C7CA"],
      accent: "#B85D68",
      ink: "#1C1412",
      muted: "#5A4E49",
      gold: "#C49A5C"
    }
  };

  function drawHeartPath(ctx, cx, cy, size) {
    // Heart centered visually around (cx, cy) with width ~ size
    const s = size * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.78);
    ctx.bezierCurveTo(
      cx - s * 1.15, cy + s * 0.1,
      cx - s * 1.12, cy - s * 0.85,
      cx, cy - s * 0.34
    );
    ctx.bezierCurveTo(
      cx + s * 1.12, cy - s * 0.85,
      cx + s * 1.15, cy + s * 0.1,
      cx, cy + s * 0.78
    );
    ctx.closePath();
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function isFinderZone(r, c, n) {
    return (
      (r < 7 && c < 7) ||
      (r < 7 && c >= n - 7) ||
      (r >= n - 7 && c < 7)
    );
  }

  function seededRand(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function drawQRModules(ctx, qr, originX, originY, cell, palette, moduleStyle, badgeSymbol) {
    const n = qr.size;
    const mods = qr.modules;
    const center = (n - 1) / 2;
    const clearRadius = badgeSymbol ? (qr.level === "H" ? n * 0.115 : n * 0.075) : 0;

    // 1. Draw Finder Patterns with sleek rounded editorial frames
    const finders = [
      [0, 0],
      [0, n - 7],
      [n - 7, 0]
    ];
    for (const [fr, fc] of finders) {
      const fx = originX + fc * cell;
      const fy = originY + fr * cell;
      const outerSize = 7 * cell;

      ctx.fillStyle = palette.eyeOuter;
      drawRoundedRect(ctx, fx, fy, outerSize, outerSize, cell * 1.9);
      ctx.fill();

      ctx.fillStyle = palette.bg;
      drawRoundedRect(ctx, fx + cell, fy + cell, 5 * cell, 5 * cell, cell * 1.25);
      ctx.fill();

      ctx.fillStyle = palette.eyeInner;
      if (moduleStyle === "hearts") {
        drawHeartPath(ctx, fx + 3.5 * cell, fy + 3.5 * cell, cell * 3.15);
        ctx.fill();
      } else {
        drawRoundedRect(ctx, fx + 2 * cell, fy + 2 * cell, 3 * cell, 3 * cell, cell * 0.9);
        ctx.fill();
      }
    }

    // 2. Draw data + alignment + timing modules
    ctx.fillStyle = palette.qrDark;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!mods[r][c] || isFinderZone(r, c, n)) continue;

        if (clearRadius > 0) {
          const dist = Math.hypot(r - center, c - center);
          if (dist < clearRadius) continue;
        }

        const cx = originX + (c + 0.5) * cell;
        const cy = originY + (r + 0.5) * cell;

        if (moduleStyle === "hearts") {
          drawHeartPath(ctx, cx, cy, cell * 0.96);
          ctx.fill();
        } else if (moduleStyle === "rounded") {
          const pad = cell * 0.08;
          drawRoundedRect(
            ctx,
            originX + c * cell + pad,
            originY + r * cell + pad,
            cell - pad * 2,
            cell - pad * 2,
            cell * 0.34
          );
          ctx.fill();
        } else {
          // Dots
          ctx.beginPath();
          ctx.arc(cx, cy, cell * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 3. Center Heart Badge
    if (badgeSymbol) {
      const badgeCx = originX + (n * cell) / 2;
      const badgeCy = originY + (n * cell) / 2;
      const badgeR = clearRadius * cell * 1.1;

      ctx.fillStyle = palette.bg;
      ctx.beginPath();
      ctx.arc(badgeCx, badgeCy, badgeR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.accent;
      drawHeartPath(ctx, badgeCx, badgeCy + badgeR * 0.04, badgeR * 1.38);
      ctx.fill();

      if (badgeSymbol !== "♥") {
        ctx.fillStyle = "#FFFDF9";
        ctx.font = `600 ${Math.round(badgeR * 0.72)}px "Cormorant Garamond", Georgia, serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(badgeSymbol, badgeCx, badgeCy + badgeR * 0.02);
      }
    }
  }

  /**
   * Renders the 45-degree rotated QR matrix nested seamlessly inside a
   * pixel-mosaic heart silhouette with proper quiet-zone separation.
   */
  function renderHeartMosaicQR(canvas, qr, opts) {
    const size = canvas.width;
    const ctx = canvas.getContext("2d");
    const palette = PALETTES[opts.palette] || PALETTES.rose;

    ctx.clearRect(0, 0, size, size);
    if (!opts.transparent) {
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, size, size);
    }

    const n = qr.size;
    // Size of the rotated QR square so whole heart + lobes fit nicely with margin
    const qrSide = size * 0.465;
    const cell = qrSide / n;
    const halfSide = qrSide / 2;
    const diagHalf = halfSide * Math.SQRT2;

    // Heart center shifted slightly upward because the bottom tip extends down
    const hCx = size * 0.5;
    const hCy = size * 0.565;

    ctx.save();
    ctx.translate(hCx, hCy);

    // Subtle soft blush heart backdrop inside the mosaic silhouette
    ctx.save();
    ctx.rotate(Math.PI / 4);
    const quietPad = cell * 2.55;
    const lobeRadius = halfSide + quietPad * 0.55;

    // Draw decorative dot/heart mosaic in the two upper heart lobes
    // Keep strictly outside the rotated QR quiet zone!
    const rand = seededRand(n * 97 + 13);
    const step = cell * 1.18;
    const qrLimit = halfSide + quietPad;

    // Lobe 1 center sits along top edge (y = -halfSide, x = 0) in rotated coords
    // Lobe 2 center sits along left edge (x = -halfSide, y = 0) in rotated coords
    const lobe1 = { x: 0, y: -halfSide };
    const lobe2 = { x: -halfSide, y: 0 };
    const outerLobeR = halfSide * 1.03;

    // Subtle soft heart silhouette glow behind dots
    ctx.fillStyle = palette.bg === "#FFFFFF" ? "rgba(240, 215, 216, 0.22)" : "rgba(240, 215, 216, 0.34)";
    ctx.beginPath();
    ctx.arc(lobe1.x, lobe1.y, outerLobeR + cell * 1.2, Math.PI, 0, false);
    ctx.lineTo(halfSide + cell * 1.2, halfSide + cell * 1.2);
    ctx.lineTo(-halfSide - cell * 1.2, halfSide + cell * 1.2);
    ctx.arc(lobe2.x, lobe2.y, outerLobeR + cell * 1.2, Math.PI * 0.5, Math.PI * 1.5, false);
    ctx.closePath();
    ctx.fill();

    for (let x = -qrLimit - outerLobeR; x <= qrLimit + outerLobeR; x += step) {
      for (let y = -qrLimit - outerLobeR; y <= qrLimit + outerLobeR; y += step) {
        // Must be OUTSIDE the clean QR quiet zone box
        const insideQuietBox = Math.abs(x) < qrLimit && Math.abs(y) < qrLimit;
        if (insideQuietBox) continue;

        const inTopLobe = y <= -halfSide && Math.hypot(x - lobe1.x, y - lobe1.y) <= outerLobeR;
        const inLeftLobe = x <= -halfSide && Math.hypot(x - lobe2.x, y - lobe2.y) <= outerLobeR;
        // Also gentle soft side-edge framing along lower left/right tapers
        const inSideHalo =
          (x > halfSide && x < halfSide + cell * 2.1 && y > -halfSide * 0.8 && y < halfSide * 0.85) ||
          (y > halfSide && y < halfSide + cell * 2.1 && x > -halfSide * 0.8 && x < halfSide * 0.85);

        if (!inTopLobe && !inLeftLobe && !inSideHalo) continue;
        if (rand() < 0.16) continue;

        const col = palette.lobeColors[Math.floor(rand() * palette.lobeColors.length)];
        ctx.fillStyle = col;
        const radius = cell * (0.32 + rand() * 0.14);

        if (rand() > 0.72) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(-Math.PI / 4);
          drawHeartPath(ctx, 0, 0, radius * 2.3);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Crisp Quiet-Zone Backing Shield around the actual QR matrix
    ctx.fillStyle = palette.bg;
    drawRoundedRect(ctx, -qrLimit, -qrLimit, qrLimit * 2, qrLimit * 2, cell * 1.6);
    ctx.fill();

    // Draw the scannable QR matrix!
    drawQRModules(
      ctx,
      qr,
      -halfSide,
      -halfSide,
      cell,
      palette,
      opts.moduleStyle,
      opts.badgeSymbol
    );

    ctx.restore();
    ctx.restore();

    // Subtle tiny heart flourish below bottom tip
    ctx.fillStyle = palette.accent;
    drawHeartPath(ctx, hCx, hCy + diagHalf + cell * 2.1, cell * 2.2);
    ctx.fill();
  }

  /**
   * Renders an upright (0-degree) rounded QR inside a sculpted Heart Frame
   * for maximum compatibility with older scanner apps.
   */
  function renderHeartFrameQR(canvas, qr, opts) {
    const size = canvas.width;
    const ctx = canvas.getContext("2d");
    const palette = PALETTES[opts.palette] || PALETTES.rose;

    ctx.clearRect(0, 0, size, size);
    if (!opts.transparent) {
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, size, size);
    }

    const cx = size / 2;
    const cy = size * 0.51;

    // Outer Heart Silhouette Frame
    ctx.save();
    ctx.fillStyle = "rgba(240, 215, 216, 0.36)";
    drawHeartPath(ctx, cx, cy, size * 0.9);
    ctx.fill();

    ctx.lineWidth = size * 0.008;
    ctx.strokeStyle = palette.accent;
    drawHeartPath(ctx, cx, cy, size * 0.87);
    ctx.stroke();

    // Scattered tiny decorative hearts inside upper heart lobes
    const rand = seededRand(42);
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const hx = cx + side * (size * (0.14 + rand() * 0.18));
      const hy = cy - size * (0.19 + rand() * 0.11);
      ctx.fillStyle = palette.lobeColors[i % palette.lobeColors.length];
      drawHeartPath(ctx, hx, hy, size * (0.018 + rand() * 0.015));
      ctx.fill();
    }
    ctx.restore();

    // Upright crisp quiet-zone card in the center of the heart
    const qrSide = size * 0.43;
    const cell = qrSide / qr.size;
    const quiet = cell * 2.8;
    const qy = size * 0.485;

    ctx.fillStyle = palette.bg;
    drawRoundedRect(
      ctx,
      cx - qrSide / 2 - quiet,
      qy - qrSide / 2 - quiet,
      qrSide + quiet * 2,
      qrSide + quiet * 2,
      cell * 2
    );
    ctx.fill();

    ctx.strokeStyle = "rgba(196, 154, 92, 0.35)";
    ctx.lineWidth = size * 0.003;
    ctx.stroke();

    drawQRModules(
      ctx,
      qr,
      cx - qrSide / 2,
      qy - qrSide / 2,
      cell,
      palette,
      opts.moduleStyle,
      opts.badgeSymbol
    );
  }

  function renderPrintableCard(targetCanvas, qrCanvas, opts) {
    const w = 1400;
    const h = 1760;
    targetCanvas.width = w;
    targetCanvas.height = h;
    const ctx = targetCanvas.getContext("2d");
    const palette = PALETTES[opts.palette] || PALETTES.rose;

    // Warm cotton-paper background
    ctx.fillStyle = palette.cardBg;
    ctx.fillRect(0, 0, w, h);

    // Double editorial gold border
    ctx.strokeStyle = "rgba(196, 154, 92, 0.45)";
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 44, 44, w - 88, h - 88, 28);
    ctx.stroke();

    ctx.strokeStyle = "rgba(196, 154, 92, 0.25)";
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 64, 64, w - 128, h - 128, 20);
    ctx.stroke();

    // Header
    ctx.fillStyle = palette.accent;
    ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText((opts.eyebrow || "HAPPY BIRTHDAY • DECEMBER 7, 2026").toUpperCase(), w / 2, 165);

    ctx.fillStyle = palette.ink;
    ctx.font = 'italic 500 78px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(opts.title || "For My Motuuu ♥", w / 2, 255);

    // Heart QR in center
    const qrBox = 1040;
    ctx.drawImage(qrCanvas, (w - qrBox) / 2, 310, qrBox, qrBox);

    // Footer Note
    ctx.fillStyle = palette.ink;
    ctx.font = '500 56px "Caveat", Georgia, serif';
    ctx.fillText(opts.caption || "Scan me with your camera, Saaa", w / 2, 1465);

    ctx.fillStyle = palette.muted;
    ctx.font = '400 28px "Lora", Georgia, serif';
    ctx.fillText(opts.subcaption || "A little corner of the internet made just for you", w / 2, 1545);

    ctx.fillStyle = palette.accent;
    drawHeartPath(ctx, w / 2, 1620, 34);
    ctx.fill();
  }

  window.HeartQRRenderer = {
    render(canvas, text, opts = {}) {
      const qr = window.QRCodeEncoder.generate(text, "H");
      if (opts.layout === "frame") {
        renderHeartFrameQR(canvas, qr, opts);
      } else {
        renderHeartMosaicQR(canvas, qr, opts);
      }
      return qr;
    },
    renderPrintableCard
  };
})();
