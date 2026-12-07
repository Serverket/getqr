// Client-side ISO/IEC 18004 QR Code Encoder (Byte mode, EC Level H, Versions 1..25)
// + Visual Codes 3x3 sub-pixel background blending engine (Canvas + Vector SVG).
// Zero external dependencies — 100% offline.

export const BG_MODES = [
  { id: 'classic',  labelKey: 'bgModeClassic' },
  { id: 'pixel',    labelKey: 'bgModePixel' },
  { id: 'adaptive', labelKey: 'bgModeAdaptive' },
  { id: 'halo',     labelKey: 'bgModeHalo' },
  { id: 'duotone',  labelKey: 'bgModeDuotone' },
];

export const DEFAULT_BG_SETTINGS = {
  mode: 'classic',       // 'classic' | 'pixel' | 'adaptive' | 'halo' | 'duotone'
  zoom: 100,             // 50..250 (%)
  panX: 0,               // -100..100 (%)
  panY: 0,               // -100..100 (%)
  opacity: 100,          // 20..100 (%)
  brightness: 100,       // 40..160 (%)
  contrast: 105,         // 40..180 (%)
  dotSize: 35,           // 25..50 (% of module width)
  quietZone: 2,          // 1..4 modules
  protectPatterns: true, // keep Finder, Timing, Alignment, Format solid
  roundFinders: true,    // rounded corner finder frames (disabled in 'pixel')
  customColors: false,   // override auto light/dark/frame from isNegative
  darkColor: '#000000',
  lightColor: '#ffffff',
  frameColor: '#ffffff',
};

// =============================================================================
// 1. ISO/IEC 18004 QR CODE ENCODER (BYTE MODE, EC LEVEL H, VERSIONS 1..25)
// =============================================================================
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();

const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

const rsGenerator = (degree) => {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
};

const rsEncode = (data, ecLen) => {
  const gen = rsGenerator(ecLen);
  const rem = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecLen; j++) rem[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return rem;
};

// Alignment pattern coordinates for Versions 1..25 (ISO/IEC 18004 Annex E)
const ALIGN_POS = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
  [6, 26, 48, 70],
  [6, 26, 50, 74],
  [6, 30, 54, 78],
  [6, 30, 56, 82],
  [6, 30, 58, 86],
  [6, 34, 62, 90],
  [6, 28, 50, 72, 94],
  [6, 26, 50, 74, 98],
  [6, 30, 54, 78, 102],
  [6, 28, 54, 80, 106],
  [6, 32, 58, 84, 110],
];

// EC Level H block parameters for Versions 1..25 (ISO/IEC 18004 Table 9)
// [ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data]
const EC_H = [
  null,
  [17,  1,  9,  0,  0], // v1
  [28,  1, 16,  0,  0], // v2
  [22,  2, 13,  0,  0], // v3
  [16,  4,  9,  0,  0], // v4
  [22,  2, 11,  2, 12], // v5
  [28,  4, 15,  0,  0], // v6
  [26,  4, 13,  1, 14], // v7
  [26,  4, 14,  2, 15], // v8
  [24,  4, 12,  4, 13], // v9
  [28,  6, 15,  2, 16], // v10
  [24,  3, 12,  8, 13], // v11
  [28,  7, 14,  4, 15], // v12
  [22, 12, 11,  4, 12], // v13
  [24, 11, 12,  5, 13], // v14
  [24, 11, 12,  7, 13], // v15
  [30,  3, 15, 13, 16], // v16
  [28,  2, 14, 17, 15], // v17
  [28,  2, 14, 19, 15], // v18
  [26,  9, 13, 16, 14], // v19
  [28, 15, 15, 10, 16], // v20
  [30, 19, 16,  6, 17], // v21
  [24, 34, 13,  0,  0], // v22
  [30, 16, 15, 14, 16], // v23
  [30, 30, 16,  2, 17], // v24
  [30, 22, 15, 13, 16], // v25
];

// Compute 18-bit BCH(18,6) version info dynamically for any version >= 7
const getVersionBits = (version) => {
  let d = version << 12;
  const poly = 0x1f25;
  for (let i = 5; i >= 0; i--) {
    if (d & (1 << (i + 12))) d ^= poly << i;
  }
  return (version << 12) | d;
};

// Format info 15-bit BCH codes for EC Level H (indicator 0b10), masks 0..7
const FORMAT_BITS_H = [
  0x1689, 0x13be, 0x1ce7, 0x19d0, 0x0762, 0x0255, 0x0d0c, 0x083b,
];

const maskFn = (mask, r, c) => {
  switch (mask) {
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
};

export function encodeQRMatrix(text) {
  const bytes = new TextEncoder().encode(text || '');
  let version = -1;
  for (let v = 1; v < EC_H.length; v++) {
    const [, g1b, g1d, g2b, g2d] = EC_H[v];
    const dataCapBytes = g1b * g1d + g2b * g2d;
    const headerBits = 4 + (v <= 9 ? 8 : 16);
    const maxPayloadBytes = Math.floor((dataCapBytes * 8 - headerBits) / 8);
    if (bytes.length <= maxPayloadBytes) {
      version = v;
      break;
    }
  }
  if (version === -1) {
    throw new Error('QR payload exceeds EC Level H capacity (max 535 bytes)');
  }

  const [ecPerBlock, g1b, g1d, g2b, g2d] = EC_H[version];
  const totalDataBytes = g1b * g1d + g2b * g2d;

  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
  const maxBits = totalDataBytes * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  const pads = [0xec, 0x11];
  let padIdx = 0;
  while (bits.length < maxBits) {
    pushBits(pads[padIdx & 1], 8);
    padIdx++;
  }

  const dataCodewords = new Uint8Array(totalDataBytes);
  for (let i = 0; i < totalDataBytes; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
    dataCodewords[i] = b;
  }

  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let b = 0; b < g1b; b++) {
    const blk = dataCodewords.slice(offset, offset + g1d);
    offset += g1d;
    dataBlocks.push(blk);
    ecBlocks.push(rsEncode(blk, ecPerBlock));
  }
  for (let b = 0; b < g2b; b++) {
    const blk = dataCodewords.slice(offset, offset + g2d);
    offset += g2d;
    dataBlocks.push(blk);
    ecBlocks.push(rsEncode(blk, ecPerBlock));
  }

  const finalBytes = [];
  const maxDataLen = Math.max(g1d, g2d);
  for (let i = 0; i < maxDataLen; i++) {
    for (let b = 0; b < dataBlocks.length; b++) {
      if (i < dataBlocks[b].length) finalBytes.push(dataBlocks[b][i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (let b = 0; b < ecBlocks.length; b++) finalBytes.push(ecBlocks[b][i]);
  }

  const size = version * 4 + 17;
  const base = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  const roles = Array.from({ length: size }, () => new Array(size).fill('data'));
  const setMod = (r, c, val, role) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      base[r][c] = val;
      roles[r][c] = role;
    }
  };

  // 1. Finder patterns (7x7) + separators
  const drawFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        if (dr === -1 || dr === 7 || dc === -1 || dc === 7) {
          setMod(r, c, 0, 'separator');
        } else {
          const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setMod(r, c, onBorder || inCenter ? 1 : 0, 'finder');
        }
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // 2. Alignment patterns (5x5)
  const centers = ALIGN_POS[version];
  for (let i = 0; i < centers.length; i++) {
    for (let j = 0; j < centers.length; j++) {
      const cr = centers[i];
      const cc = centers[j];
      if ((cr <= 8 && cc <= 8) || (cr <= 8 && cc >= size - 9) || (cr >= size - 9 && cc <= 8)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setMod(cr + dr, cc + dc, dist === 1 ? 0 : 1, 'alignment');
        }
      }
    }
  }

  // 3. Timing patterns + dark module
  for (let i = 8; i < size - 8; i++) {
    if (roles[6][i] === 'data') setMod(6, i, i % 2 === 0 ? 1 : 0, 'timing');
    if (roles[i][6] === 'data') setMod(i, 6, i % 2 === 0 ? 1 : 0, 'timing');
  }
  setMod(size - 8, 8, 1, 'dark');

  // 4. Reserve format info
  for (let i = 0; i <= 8; i++) {
    if (roles[8][i] === 'data') setMod(8, i, 0, 'format');
    if (roles[i][8] === 'data') setMod(i, 8, 0, 'format');
  }
  for (let i = size - 8; i < size; i++) {
    if (roles[8][i] === 'data') setMod(8, i, 0, 'format');
    if (roles[i][8] === 'data') setMod(i, 8, 0, 'format');
  }

  // 5. Version info (versions >= 7)
  if (version >= 7) {
    const vBits = getVersionBits(version);
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >> i) & 1;
      const r = Math.floor(i / 3);
      const c = size - 11 + (i % 3);
      setMod(r, c, bit, 'version');
      setMod(c, r, bit, 'version');
    }
  }

  // 6. Place data bits
  const bitList = [];
  for (let i = 0; i < finalBytes.length; i++) {
    for (let b = 7; b >= 0; b--) bitList.push((finalBytes[i] >> b) & 1);
  }
  let bitIdx = 0;
  let upward = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const row = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (roles[row][c] === 'data') {
          base[row][c] = bitIdx < bitList.length ? bitList[bitIdx++] : 0;
        }
      }
    }
    upward = !upward;
  }

  const applyMaskAndFormat = (mask) => {
    const m = base.map((row) => Int8Array.from(row));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (roles[r][c] === 'data' && maskFn(mask, r, c)) m[r][c] ^= 1;
      }
    }
    const fBits = FORMAT_BITS_H[mask];
    const topLeftCoords = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
    ];
    for (let i = 0; i < 15; i++) {
      const [r, c] = topLeftCoords[i];
      m[r][c] = (fBits >> (14 - i)) & 1;
    }
    for (let i = 0; i < 7; i++) m[size - 1 - i][8] = (fBits >> (14 - i)) & 1;
    for (let i = 0; i < 8; i++) m[8][size - 8 + i] = (fBits >> (7 - i)) & 1;
    return m;
  };

  const penalty = (m) => {
    let score = 0;
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 1; c < size; c++) {
        if (m[r][c] === m[r][c - 1]) run++;
        else { if (run >= 5) score += 3 + (run - 5); run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let c = 0; c < size; c++) {
      let run = 1;
      for (let r = 1; r < size; r++) {
        if (m[r][c] === m[r - 1][c]) run++;
        else { if (run >= 5) score += 3 + (run - 5); run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = m[r][c];
        if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
      }
    }
    const matchPat = (arr) => {
      let cnt = 0;
      for (let i = 0; i <= arr.length - 11; i++) {
        if (
          (arr[i]===1&&arr[i+1]===0&&arr[i+2]===1&&arr[i+3]===1&&arr[i+4]===1&&arr[i+5]===0&&arr[i+6]===1&&arr[i+7]===0&&arr[i+8]===0&&arr[i+9]===0&&arr[i+10]===0) ||
          (arr[i]===0&&arr[i+1]===0&&arr[i+2]===0&&arr[i+3]===0&&arr[i+4]===1&&arr[i+5]===0&&arr[i+6]===1&&arr[i+7]===1&&arr[i+8]===1&&arr[i+9]===0&&arr[i+10]===1)
        ) cnt++;
      }
      return cnt * 40;
    };
    for (let r = 0; r < size; r++) score += matchPat(m[r]);
    for (let c = 0; c < size; c++) {
      const colArr = new Int8Array(size);
      for (let r = 0; r < size; r++) colArr[r] = m[r][c];
      score += matchPat(colArr);
    }
    let dark = 0;
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) dark += m[r][c];
    score += Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10;
    return score;
  };

  let bestMask = 0;
  let bestScore = Infinity;
  let bestMatrix = null;
  for (let mask = 0; mask < 8; mask++) {
    const m = applyMaskAndFormat(mask);
    const s = penalty(m);
    if (s < bestScore) {
      bestScore = s;
      bestMask = mask;
      bestMatrix = m;
    }
  }

  return { version, size, mask: bestMask, matrix: bestMatrix, roles };
}

// =============================================================================
// 2. COLOR & IMAGE UTILITIES
// =============================================================================
const hexToRgb = (hex) => {
  const clean = (hex || '#000000').replace('#', '');
  const n = parseInt(clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const rgbaStr = (hex, alpha) => {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
};

const drawRoundedRect = (ctx, x, y, w, h, r) => {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
};

export const loadImageFromDataUrl = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

// Downscale large uploaded images client-side (max 1400px) so canvas stays 60fps & IndexedDB stays small
export const optimizeUploadedImage = (file, maxSide = 1400) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const dataUrl = reader.result;
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (Math.max(w, h) <= maxSide) {
          resolve(dataUrl);
          return;
        }
        const ratio = maxSide / Math.max(w, h);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, 0.9));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });

// Resolve effective dark/light/frame colors (respects GetQR's isNegative toggle unless customColors is enabled)
export const resolveColors = (settings, isNegative) => {
  if (settings.customColors) {
    return {
      darkColor: settings.darkColor,
      lightColor: settings.lightColor,
      frameColor: settings.frameColor,
    };
  }
  return isNegative
    ? { darkColor: '#ffffff', lightColor: '#000000', frameColor: '#000000' }
    : { darkColor: '#000000', lightColor: '#ffffff', frameColor: '#ffffff' };
};

// Prepare framed/filtered/duotone background offscreen canvas for QR matrix area
const prepareBackgroundCanvas = (img, qSize, settings, colors) => {
  const off = document.createElement('canvas');
  off.width = qSize;
  off.height = qSize;
  const octx = off.getContext('2d');

  octx.fillStyle = colors.lightColor;
  octx.fillRect(0, 0, qSize, qSize);

  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) return off;

  const baseScale = Math.max(qSize / srcW, qSize / srcH);
  const scale = baseScale * (settings.zoom / 100);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const dx = (qSize - drawW) / 2 + (settings.panX / 100) * (qSize * 0.5);
  const dy = (qSize - drawH) / 2 + (settings.panY / 100) * (qSize * 0.5);

  octx.save();
  octx.globalAlpha = settings.opacity / 100;
  octx.filter = `brightness(${settings.brightness}%) contrast(${settings.contrast}%)`;
  octx.drawImage(img, dx, dy, drawW, drawH);
  octx.restore();

  if (settings.mode === 'duotone') {
    const imgData = octx.getImageData(0, 0, qSize, qSize);
    const px = imgData.data;
    const [dr, dg, db] = hexToRgb(colors.darkColor);
    const [lr, lg, lb] = hexToRgb(colors.lightColor);
    const mix = 0.68;
    for (let i = 0; i < px.length; i += 4) {
      const lum = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
      const t = Math.min(1, Math.max(0, 0.14 + lum * 0.72));
      const tr = dr + (lr - dr) * t;
      const tg = dg + (lg - dg) * t;
      const tb = db + (lb - db) * t;
      px[i]     = px[i] * (1 - mix) + tr * mix;
      px[i + 1] = px[i + 1] * (1 - mix) + tg * mix;
      px[i + 2] = px[i + 2] * (1 - mix) + tb * mix;
    }
    octx.putImageData(imgData, 0, 0);
  }

  return off;
};

// =============================================================================
// 3. CANVAS RENDERER (PREVIEW, PNG EXPORT, COPY, SHARE)
// =============================================================================
export function renderBackgroundQRCanvas(canvas, {
  rawData,
  bgImage,
  settings = DEFAULT_BG_SETTINGS,
  isNegative = false,
  qrRounded = false,
  gradientStops = null,
  logoImage = null,
}) {
  const s = { ...DEFAULT_BG_SETTINGS, ...settings };
  const qr = encodeQRMatrix(rawData);
  const colors = resolveColors(s, isNegative);

  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  ctx.save();
  if (qrRounded) {
    drawRoundedRect(ctx, 0, 0, W, H, W * 0.085);
    ctx.clip();
  }

  const quiet = s.quietZone;
  const totalMods = qr.size + quiet * 2;
  const mod = W / totalMods;
  const qOffset = quiet * mod;
  const qSize = Math.max(1, Math.round(qr.size * mod));

  // 1. Quiet Zone Frame
  ctx.fillStyle = colors.frameColor;
  ctx.fillRect(0, 0, W, H);

  // 2. Background Image Layer
  const bgLayer = prepareBackgroundCanvas(bgImage, qSize, s, colors);
  ctx.drawImage(bgLayer, qOffset, qOffset, qr.size * mod, qr.size * mod);

  // Prepare dark fill style (solid color OR GetQR gradient preset!)
  let darkFill = colors.darkColor;
  if (gradientStops && gradientStops.length >= 2) {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    gradientStops.forEach((c, i) => grad.addColorStop(i / (gradientStops.length - 1), c));
    darkFill = grad;
  }

  // Pixel data for adaptive luminance sampling
  const bgPixels = s.mode === 'adaptive'
    ? bgLayer.getContext('2d').getImageData(0, 0, qSize, qSize).data
    : null;

  const sampleLumAt = (r, c) => {
    if (!bgPixels) return 128;
    const px = Math.min(qSize - 1, Math.max(0, Math.floor((c + 0.5) * mod)));
    const py = Math.min(qSize - 1, Math.max(0, Math.floor((r + 0.5) * mod)));
    const idx = (py * qSize + px) * 4;
    return 0.299 * bgPixels[idx] + 0.587 * bgPixels[idx + 1] + 0.114 * bgPixels[idx + 2];
  };

  const isProtected = (role) => {
    if (role === 'finder' || role === 'separator' || role === 'dark') return true;
    if (s.protectPatterns && (role === 'timing' || role === 'alignment' || role === 'format' || role === 'version')) {
      return true;
    }
    return false;
  };

  const dotFrac = s.dotSize / 100;
  const useRoundedFinders = s.roundFinders && s.mode !== 'pixel';

  // 3. Render modules
  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      const val = qr.matrix[r][c];
      const role = qr.roles[r][c];
      const x = qOffset + c * mod;
      const y = qOffset + r * mod;
      const cx = x + mod / 2;
      const cy = y + mod / 2;

      if (useRoundedFinders && (role === 'finder' || role === 'separator')) continue;

      const fillStyle = val === 1 ? darkFill : colors.lightColor;
      const flatHex = val === 1 ? (gradientStops?.[1] ?? colors.darkColor) : colors.lightColor;

      if (isProtected(role)) {
        ctx.fillStyle = fillStyle;
        ctx.fillRect(x - 0.25, y - 0.25, mod + 0.5, mod + 0.5);
        continue;
      }

      if (s.mode === 'classic' || s.mode === 'duotone') {
        const rad = (mod * dotFrac) / 2;
        ctx.fillStyle = fillStyle;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.mode === 'pixel') {
        const side = mod * dotFrac;
        ctx.fillStyle = fillStyle;
        ctx.fillRect(cx - side / 2, cy - side / 2, side, side);
      } else if (s.mode === 'adaptive') {
        const lum = sampleLumAt(r, c) / 255;
        const clash = val === 1 ? lum : (1 - lum);
        const dynFrac = Math.min(0.56, Math.max(0.22, dotFrac * (0.72 + 0.56 * clash)));
        const rad = (mod * dynFrac) / 2;
        if (clash > 0.62) {
          ctx.fillStyle = rgbaStr(flatHex, (clash - 0.55) * 0.48);
          ctx.beginPath();
          ctx.arc(cx, cy, rad * 1.38, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = fillStyle;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.mode === 'halo') {
        const pad = mod * 0.08;
        ctx.fillStyle = rgbaStr(flatHex, 0.24);
        drawRoundedRect(ctx, x + pad, y + pad, mod - pad * 2, mod - pad * 2, mod * 0.24);
        ctx.fill();

        const rad = (mod * Math.max(dotFrac, 0.34)) / 2;
        ctx.fillStyle = fillStyle;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 4. Rounded Finder Patterns pass
  if (useRoundedFinders) {
    const origins = [[0, 0], [0, qr.size - 7], [qr.size - 7, 0]];
    origins.forEach(([fr, fc]) => {
      const sx = qOffset + Math.max(0, fc - 1) * mod;
      const sy = qOffset + Math.max(0, fr - 1) * mod;
      const ex = qOffset + Math.min(qr.size, fc + 8) * mod;
      const ey = qOffset + Math.min(qr.size, fr + 8) * mod;
      ctx.fillStyle = colors.lightColor;
      drawRoundedRect(ctx, sx, sy, ex - sx, ey - sy, mod * 1.15);
      ctx.fill();

      const fx = qOffset + fc * mod;
      const fy = qOffset + fr * mod;
      ctx.fillStyle = darkFill;
      drawRoundedRect(ctx, fx, fy, 7 * mod, 7 * mod, mod * 1.55);
      ctx.fill();

      ctx.fillStyle = colors.lightColor;
      drawRoundedRect(ctx, fx + mod, fy + mod, 5 * mod, 5 * mod, mod * 1.0);
      ctx.fill();

      ctx.fillStyle = darkFill;
      drawRoundedRect(ctx, fx + 2 * mod, fy + 2 * mod, 3 * mod, 3 * mod, mod * 0.72);
      ctx.fill();
    });
  }

  // 5. Optional Center Logo (drawn on top with clean backing pad, safe within EC Level H 30%)
  if (logoImage) {
    const logoSize = W * 0.2;
    const pad = logoSize * 0.1;
    const bx = (W - logoSize - pad * 2) / 2;
    const by = (H - logoSize - pad * 2) / 2;
    ctx.fillStyle = colors.lightColor;
    drawRoundedRect(ctx, bx, by, logoSize + pad * 2, logoSize + pad * 2, logoSize * 0.18);
    ctx.fill();
    const lx = (W - logoSize) / 2;
    const ly = (H - logoSize) / 2;
    ctx.drawImage(logoImage, lx, ly, logoSize, logoSize);
  }

  ctx.restore();
  return qr;
}

// =============================================================================
// 4. VECTOR SVG GENERATOR (WITH EMBEDDED FRAMED BACKGROUND + VECTOR MODULES)
// =============================================================================
export function generateBackgroundQRSVG({
  rawData,
  bgImage,
  settings = DEFAULT_BG_SETTINGS,
  isNegative = false,
  qrRounded = false,
  gradientStops = null,
  logoData = null,
  size = 500,
}) {
  const s = { ...DEFAULT_BG_SETTINGS, ...settings };
  const qr = encodeQRMatrix(rawData);
  const colors = resolveColors(s, isNegative);

  const quiet = s.quietZone;
  const totalMods = qr.size + quiet * 2;
  const mod = size / totalMods;
  const qOffset = quiet * mod;
  const qSize = Math.round(qr.size * mod);

  // Rasterize framed/filtered background once at 2x resolution for sharp embedded SVG <image>
  const bgCanvas = prepareBackgroundCanvas(bgImage, qSize * 2, s, colors);
  const bgHref = bgCanvas.toDataURL('image/png');

  const bgPixels = s.mode === 'adaptive'
    ? bgCanvas.getContext('2d').getImageData(0, 0, qSize * 2, qSize * 2).data
    : null;

  const sampleLumAt = (r, c) => {
    if (!bgPixels) return 128;
    const dim = qSize * 2;
    const px = Math.min(dim - 1, Math.max(0, Math.floor(((c + 0.5) / qr.size) * dim)));
    const py = Math.min(dim - 1, Math.max(0, Math.floor(((r + 0.5) / qr.size) * dim)));
    const idx = (py * dim + px) * 4;
    return 0.299 * bgPixels[idx] + 0.587 * bgPixels[idx + 1] + 0.114 * bgPixels[idx + 2];
  };

  const f = (n) => Number(n.toFixed(2));
  const darkFill = gradientStops && gradientStops.length >= 2 ? 'url(#qrbggrad)' : colors.darkColor;
  const dotFrac = s.dotSize / 100;
  const useRoundedFinders = s.roundFinders && s.mode !== 'pixel';

  const isProtected = (role) => {
    if (role === 'finder' || role === 'separator' || role === 'dark') return true;
    if (s.protectPatterns && (role === 'timing' || role === 'alignment' || role === 'format' || role === 'version')) {
      return true;
    }
    return false;
  };

  let defs = '';
  if (gradientStops && gradientStops.length >= 2) {
    const stops = gradientStops
      .map((c, i) => `<stop offset="${Math.round((i / (gradientStops.length - 1)) * 100)}%" stop-color="${c}"/>`)
      .join('');
    defs += `<linearGradient id="qrbggrad" x1="0" y1="0" x2="${size}" y2="${size}" gradientUnits="userSpaceOnUse">${stops}</linearGradient>`;
  }
  if (qrRounded) {
    const rx = f(size * 0.085);
    defs += `<clipPath id="qrround"><rect width="${size}" height="${size}" rx="${rx}" ry="${rx}"/></clipPath>`;
  }

  const shapes = [];
  shapes.push(`<rect width="${size}" height="${size}" fill="${colors.frameColor}"/>`);
  shapes.push(`<image x="${f(qOffset)}" y="${f(qOffset)}" width="${f(qr.size * mod)}" height="${f(qr.size * mod)}" href="${bgHref}" preserveAspectRatio="none"/>`);

  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      const val = qr.matrix[r][c];
      const role = qr.roles[r][c];
      if (useRoundedFinders && (role === 'finder' || role === 'separator')) continue;

      const x = qOffset + c * mod;
      const y = qOffset + r * mod;
      const cx = x + mod / 2;
      const cy = y + mod / 2;
      const fill = val === 1 ? darkFill : colors.lightColor;
      const flatHex = val === 1 ? (gradientStops?.[1] ?? colors.darkColor) : colors.lightColor;

      if (isProtected(role)) {
        shapes.push(`<rect x="${f(x - 0.15)}" y="${f(y - 0.15)}" width="${f(mod + 0.3)}" height="${f(mod + 0.3)}" fill="${fill}"/>`);
        continue;
      }

      if (s.mode === 'classic' || s.mode === 'duotone') {
        shapes.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f((mod * dotFrac) / 2)}" fill="${fill}"/>`);
      } else if (s.mode === 'pixel') {
        const side = mod * dotFrac;
        shapes.push(`<rect x="${f(cx - side / 2)}" y="${f(cy - side / 2)}" width="${f(side)}" height="${f(side)}" fill="${fill}"/>`);
      } else if (s.mode === 'adaptive') {
        const lum = sampleLumAt(r, c) / 255;
        const clash = val === 1 ? lum : (1 - lum);
        const dynFrac = Math.min(0.56, Math.max(0.22, dotFrac * (0.72 + 0.56 * clash)));
        const rad = (mod * dynFrac) / 2;
        if (clash > 0.62) {
          shapes.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rad * 1.38)}" fill="${flatHex}" fill-opacity="${f((clash - 0.55) * 0.48)}"/>`);
        }
        shapes.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rad)}" fill="${fill}"/>`);
      } else if (s.mode === 'halo') {
        const pad = mod * 0.08;
        shapes.push(`<rect x="${f(x + pad)}" y="${f(y + pad)}" width="${f(mod - pad * 2)}" height="${f(mod - pad * 2)}" rx="${f(mod * 0.24)}" fill="${flatHex}" fill-opacity="0.24"/>`);
        shapes.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f((mod * Math.max(dotFrac, 0.34)) / 2)}" fill="${fill}"/>`);
      }
    }
  }

  if (useRoundedFinders) {
    const origins = [[0, 0], [0, qr.size - 7], [qr.size - 7, 0]];
    origins.forEach(([fr, fc]) => {
      const sx = qOffset + Math.max(0, fc - 1) * mod;
      const sy = qOffset + Math.max(0, fr - 1) * mod;
      const ex = qOffset + Math.min(qr.size, fc + 8) * mod;
      const ey = qOffset + Math.min(qr.size, fr + 8) * mod;
      shapes.push(`<rect x="${f(sx)}" y="${f(sy)}" width="${f(ex - sx)}" height="${f(ey - sy)}" rx="${f(mod * 1.15)}" fill="${colors.lightColor}"/>`);

      const fx = qOffset + fc * mod;
      const fy = qOffset + fr * mod;
      shapes.push(`<rect x="${f(fx)}" y="${f(fy)}" width="${f(7 * mod)}" height="${f(7 * mod)}" rx="${f(mod * 1.55)}" fill="${darkFill}"/>`);
      shapes.push(`<rect x="${f(fx + mod)}" y="${f(fy + mod)}" width="${f(5 * mod)}" height="${f(5 * mod)}" rx="${f(mod)}" fill="${colors.lightColor}"/>`);
      shapes.push(`<rect x="${f(fx + 2 * mod)}" y="${f(fy + 2 * mod)}" width="${f(3 * mod)}" height="${f(3 * mod)}" rx="${f(mod * 0.72)}" fill="${darkFill}"/>`);
    });
  }

  if (logoData) {
    const logoSize = size * 0.2;
    const pad = logoSize * 0.1;
    const bx = (size - logoSize - pad * 2) / 2;
    const by = (size - logoSize - pad * 2) / 2;
    shapes.push(`<rect x="${f(bx)}" y="${f(by)}" width="${f(logoSize + pad * 2)}" height="${f(logoSize + pad * 2)}" rx="${f(logoSize * 0.18)}" fill="${colors.lightColor}"/>`);
    const lx = (size - logoSize) / 2;
    const ly = (size - logoSize) / 2;
    shapes.push(`<image x="${f(lx)}" y="${f(ly)}" width="${f(logoSize)}" height="${f(logoSize)}" href="${logoData}" preserveAspectRatio="xMidYMid meet"/>`);
  }

  const body = shapes.join('');
  const wrapped = qrRounded ? `<g clip-path="url(#qrround)">${body}</g>` : body;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${defs ? `<defs>${defs}</defs>` : ''}${wrapped}</svg>`;
}
