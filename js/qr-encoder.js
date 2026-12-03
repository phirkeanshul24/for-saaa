/**
 * ============================================================================
 *  PURE-JS ISO/IEC 18004 QR CODE MATRIX ENCODER (VERSIONS 1–10, BYTE MODE)
 * ============================================================================
 *  Zero external dependencies — works both offline (file://) and online.
 *  Defaults to Error Correction Level H (30% recovery) so center heart
 *  emblems and rounded module aesthetics scan cleanly.
 */
(function () {
  "use strict";

  const ALIGN_COORDS = {
    1: [],
    2: [6, 18],
    3: [6, 22],
    4: [6, 26],
    5: [6, 30],
    6: [6, 34],
    7: [6, 22, 38],
    8: [6, 24, 42],
    9: [6, 26, 46],
    10: [6, 28, 50]
  };

  // [ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data]
  const EC_TABLES = {
    H: {
      1: [17, 1, 9, 0, 0],
      2: [28, 1, 16, 0, 0],
      3: [22, 2, 13, 0, 0],
      4: [16, 4, 9, 0, 0],
      5: [22, 2, 11, 2, 12],
      6: [28, 4, 15, 0, 0],
      7: [26, 4, 13, 1, 14],
      8: [26, 4, 14, 2, 15],
      9: [24, 4, 12, 4, 13],
      10: [28, 6, 15, 2, 16]
    },
    M: {
      1: [10, 1, 16, 0, 0],
      2: [16, 1, 28, 0, 0],
      3: [26, 1, 44, 0, 0],
      4: [18, 2, 32, 0, 0],
      5: [24, 2, 43, 0, 0],
      6: [16, 4, 27, 0, 0],
      7: [18, 4, 31, 0, 0],
      8: [22, 2, 38, 2, 39],
      9: [22, 3, 36, 2, 37],
      10: [26, 4, 43, 1, 44]
    }
  };

  // Format EC indicator bits: L=1, M=0, Q=3, H=2
  const EC_BITS = { L: 1, M: 0, Q: 3, H: 2 };

  // GF(256) with primitive polynomial 0x11D
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEC(dataBytes, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const work = new Uint8Array(dataBytes.length + ecCount);
    work.set(dataBytes);
    for (let i = 0; i < dataBytes.length; i++) {
      const coef = work[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          work[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return Array.from(work.slice(dataBytes.length));
  }

  function bchFormatInfo(ecLevel, maskId) {
    const data = (EC_BITS[ecLevel] << 3) | maskId;
    let rem = data << 10;
    const gen = 0x537;
    for (let bit = 14; bit >= 10; bit--) {
      if ((rem >> bit) & 1) {
        rem ^= gen << (bit - 10);
      }
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function bchVersionInfo(version) {
    let rem = version << 12;
    const gen = 0x1f25;
    for (let bit = 17; bit >= 12; bit--) {
      if ((rem >> bit) & 1) {
        rem ^= gen << (bit - 12);
      }
    }
    return (version << 12) | rem;
  }

  function encodeUtf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") {
      return Array.from(new TextEncoder().encode(str));
    }
    const bytes = [];
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      bytes.push(code & 0xff);
    }
    return bytes;
  }

  function chooseVersionAndLevel(byteLen, preferredLevel) {
    const levels = preferredLevel === "M" ? ["M"] : ["H", "M"];
    for (const lvl of levels) {
      const tbl = EC_TABLES[lvl];
      for (let v = 1; v <= 10; v++) {
        const [, b1, d1, b2, d2] = tbl[v];
        const totalDataBytes = b1 * d1 + b2 * d2;
        const headerBits = 4 + (v <= 9 ? 8 : 16);
        const neededBytes = Math.ceil((headerBits + byteLen * 8) / 8);
        if (neededBytes <= totalDataBytes) {
          return { version: v, level: lvl };
        }
      }
    }
    throw new Error("URL is too long for QR Versions 1–10 (max ~213 characters).");
  }

  function buildCodewords(bytes, version, level) {
    const [ecLen, b1, d1, b2, d2] = EC_TABLES[level][version];
    const totalDataBytes = b1 * d1 + b2 * d2;

    const bits = [];
    const pushBits = (val, count) => {
      for (let i = count - 1; i >= 0; i--) {
        bits.push((val >> i) & 1);
      }
    };

    // Mode 0100 = Byte mode
    pushBits(0b0100, 4);
    pushBits(bytes.length, version <= 9 ? 8 : 16);
    for (const b of bytes) pushBits(b, 8);

    // Terminator (up to 4 zero bits)
    const maxBits = totalDataBytes * 8;
    const termBits = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < termBits; i++) bits.push(0);

    // Pad to byte boundary
    while (bits.length % 8 !== 0) bits.push(0);

    // Pack bytes
    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      dataBytes.push(byte);
    }

    // Pad bytes 0xEC, 0x11 alternating
    let padToggle = 0;
    while (dataBytes.length < totalDataBytes) {
      dataBytes.push(padToggle % 2 === 0 ? 0xec : 0x11);
      padToggle++;
    }

    // Split into blocks & compute Reed-Solomon EC
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let i = 0; i < b1; i++) {
      const blk = dataBytes.slice(offset, offset + d1);
      dataBlocks.push(blk);
      ecBlocks.push(rsComputeEC(blk, ecLen));
      offset += d1;
    }
    for (let i = 0; i < b2; i++) {
      const blk = dataBytes.slice(offset, offset + d2);
      dataBlocks.push(blk);
      ecBlocks.push(rsComputeEC(blk, ecLen));
      offset += d2;
    }

    // Interleave data codewords, then EC codewords
    const stream = [];
    const maxDataLen = Math.max(d1, d2);
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) {
        if (i < blk.length) stream.push(blk[i]);
      }
    }
    for (let i = 0; i < ecLen; i++) {
      for (const ec of ecBlocks) {
        stream.push(ec[i]);
      }
    }

    // Convert codewords to bit array
    const finalBits = [];
    for (const byte of stream) {
      for (let i = 7; i >= 0; i--) {
        finalBits.push((byte >> i) & 1);
      }
    }
    return finalBits;
  }

  function createMatrixSkeleton(version) {
    const n = 4 * version + 17;
    const grid = Array.from({ length: n }, () => new Array(n).fill(0));
    const fixed = Array.from({ length: n }, () => new Array(n).fill(false));

    const setFixed = (r, c, val) => {
      if (r >= 0 && r < n && c >= 0 && c < n) {
        grid[r][c] = val;
        fixed[r][c] = true;
      }
    };

    const drawFinder = (top, left) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = top + dr;
          const c = left + dc;
          if (r < 0 || r >= n || c < 0 || c >= n) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const onOuterRing = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFixed(r, c, inOuter && (onOuterRing || inCore) ? 1 : 0);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    // Reserve format info cells
    for (let i = 0; i <= 8; i++) {
      fixed[8][i] = true;
      fixed[i][8] = true;
    }
    for (let i = n - 8; i < n; i++) {
      fixed[8][i] = true;
      if (i < n - 7 + 7) fixed[i][8] = true;
    }

    // Timing patterns
    for (let i = 8; i < n - 8; i++) {
      setFixed(6, i, i % 2 === 0 ? 1 : 0);
      setFixed(i, 6, i % 2 === 0 ? 1 : 0);
    }

    // Dark module
    setFixed(4 * version + 9, 8, 1);

    // Alignment patterns
    const coords = ALIGN_COORDS[version];
    for (const r0 of coords) {
      for (const c0 of coords) {
        const overlapsFinder =
          (r0 < 9 && c0 < 9) || (r0 < 9 && c0 >= n - 8) || (r0 >= n - 8 && c0 < 9);
        if (overlapsFinder) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1 ? 1 : 0;
            setFixed(r0 + dr, c0 + dc, dark);
          }
        }
      }
    }

    // Version info for >= 7
    if (version >= 7) {
      const vBits = bchVersionInfo(version);
      for (let i = 0; i < 18; i++) {
        const bit = (vBits >> i) & 1;
        const r = Math.floor(i / 3);
        const c = n - 11 + (i % 3);
        setFixed(r, c, bit);
        setFixed(c, r, bit);
      }
    }

    return { n, grid, fixed };
  }

  function maskCondition(maskId, r, c) {
    switch (maskId) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function applyFormatInfo(grid, n, ecLevel, maskId) {
    const fmt = bchFormatInfo(ecLevel, maskId);
    const tlCoords = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
      [8, 7], [8, 8], [7, 8],
      [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
    ];
    for (let i = 0; i < 15; i++) {
      const bit = (fmt >> (14 - i)) & 1;
      const [r1, c1] = tlCoords[i];
      grid[r1][c1] = bit;

      if (i < 7) {
        grid[n - 1 - i][8] = bit;
      } else {
        grid[8][n - 15 + i] = bit;
      }
    }
  }

  function scorePenalty(grid, n) {
    let penalty = 0;

    // Rule 1: 5+ consecutive same color in row or col
    for (let r = 0; r < n; r++) {
      let runLen = 1;
      for (let c = 1; c < n; c++) {
        if (grid[r][c] === grid[r][c - 1]) {
          runLen++;
          if (runLen === 5) penalty += 3;
          else if (runLen > 5) penalty += 1;
        } else {
          runLen = 1;
        }
      }
    }
    for (let c = 0; c < n; c++) {
      let runLen = 1;
      for (let r = 1; r < n; r++) {
        if (grid[r][c] === grid[r - 1][c]) {
          runLen++;
          if (runLen === 5) penalty += 3;
          else if (runLen > 5) penalty += 1;
        } else {
          runLen = 1;
        }
      }
    }

    // Rule 2: 2x2 same color blocks
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = grid[r][c];
        if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
          penalty += 3;
        }
      }
    }

    // Rule 3: Finder-like 1:1:3:1:1 patterns
    const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c <= n - 11; c++) {
        let m1 = true, m2 = true, m3 = true, m4 = true;
        for (let k = 0; k < 11; k++) {
          if (grid[r][c + k] !== p1[k]) m1 = false;
          if (grid[r][c + k] !== p2[k]) m2 = false;
          if (grid[c + k][r] !== p1[k]) m3 = false;
          if (grid[c + k][r] !== p2[k]) m4 = false;
        }
        if (m1 || m2) penalty += 40;
        if (m3 || m4) penalty += 40;
      }
    }

    // Rule 4: Dark balance
    let darkCount = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c] === 1) darkCount++;
      }
    }
    const pct = (darkCount * 100) / (n * n);
    const prev5 = Math.floor(pct / 5) * 5;
    const next5 = Math.ceil(pct / 5) * 5;
    penalty += Math.min(Math.abs(prev5 - 50) / 5, Math.abs(next5 - 50) / 5) * 10;

    return penalty;
  }

  function generateQRMatrix(text, preferredLevel = "H") {
    const bytes = encodeUtf8Bytes(text);
    const { version, level } = chooseVersionAndLevel(bytes.length, preferredLevel);
    const bits = buildCodewords(bytes, version, level);
    const { n, grid: baseGrid, fixed } = createMatrixSkeleton(version);

    // Place data bits in zig-zag order
    let bitIdx = 0;
    let dirUp = true;
    for (let col = n - 1; col > 0; col -= 2) {
      if (col === 6) col--; // Skip vertical timing column
      for (let step = 0; step < n; step++) {
        const r = dirUp ? n - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (!fixed[r][c]) {
            baseGrid[r][c] = bitIdx < bits.length ? bits[bitIdx++] : 0;
          }
        }
      }
      dirUp = !dirUp;
    }

    // Evaluate all 8 masks & pick lowest penalty
    let bestMask = 0;
    let bestPenalty = Infinity;
    let bestGrid = null;

    for (let maskId = 0; maskId < 8; maskId++) {
      const candidate = baseGrid.map((row) => row.slice());
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!fixed[r][c] && maskCondition(maskId, r, c)) {
            candidate[r][c] ^= 1;
          }
        }
      }
      applyFormatInfo(candidate, n, level, maskId);
      const pen = scorePenalty(candidate, n);
      if (pen < bestPenalty) {
        bestPenalty = pen;
        bestMask = maskId;
        bestGrid = candidate;
      }
    }

    return {
      version,
      level,
      mask: bestMask,
      size: n,
      modules: bestGrid
    };
  }

  window.QRCodeEncoder = { generate: generateQRMatrix };
})();
