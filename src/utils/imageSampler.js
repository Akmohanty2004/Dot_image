/**
 * imageSampler.js
 * Full native 1:1 resolution sampler supporting responsive switching between:
 * - Desktop / Landscape (/kirti_vibes.jpg, 1024x576)
 * - Mobile / Portrait (/kirti_mobile.jpg, 576x1024)
 * Uses sub-pixel calibrated almond eye curves for super-realistic gaze tracking & blinking.
 */

export const IMAGE_PRESETS = {
  landscape: {
    key: 'landscape',
    src: '/kirti_vibes.jpg',
    colorSrc: '/kirti_vibes_color.jpg',
    naturalW: 1120,
    naturalH: 576,
    leftEye: {
      id: 1,
      x0: 129,
      y0: 210.5,
      x1: 241,
      y1: 215.5,
      hTop: 22.0,
      hBot: 11.5,
      topSkew: 1.08,
      botSkew: 1.02,
      cx: 191.5,
      cy: 205.5,
      rx: 22.5,
      ry: 20.5,
      maxDx: 21.0,
      maxDy: 8.5,
      scleraBrightness: 0.82,
      hlRadius: 3.9
    },
    rightEye: {
      id: 2,
      x0: 384,
      y0: 237.0,
      x1: 464,
      y1: 236.5,
      hTop: 18.2,
      hBot: 8.8,
      topSkew: 1.24,
      botSkew: 1.06,
      cx: 434.5,
      cy: 231.0,
      rx: 19.2,
      ry: 18.2,
      maxDx: 16.0,
      maxDy: 6.0,
      scleraBrightness: 0.76,
      hlRadius: 3.2
    }
  },
  portrait: {
    key: 'portrait',
    src: '/kirti_mobile.jpg',
    colorSrc: '/kirti_mobile_color.jpg',
    naturalW: 576,
    naturalH: 1024,
    leftEye: {
      id: 1,
      x0: 130,
      y0: 247.5,
      x1: 272,
      y1: 252.0,
      hTop: 25.5,
      hBot: 11.8,
      topSkew: 1.08,
      botSkew: 1.0,
      cx: 211.0,
      cy: 243.5,
      rx: 26.5,
      ry: 24.0,
      maxDx: 27.0,
      maxDy: 10.0,
      scleraBrightness: 0.84,
      hlRadius: 4.1
    },
    rightEye: {
      id: 2,
      x0: 400,
      y0: 271.5,
      x1: 527,
      y1: 270.5,
      hTop: 22.0,
      hBot: 8.8,
      topSkew: 1.24,
      botSkew: 1.05,
      cx: 474.0,
      cy: 265.0,
      rx: 24.5,
      ry: 22.0,
      maxDx: 22.0,
      maxDy: 7.5,
      scleraBrightness: 0.78,
      hlRadius: 3.4
    }
  }
};

export function selectPresetForViewport(viewWidth, viewHeight) {
  const aspect = viewWidth / Math.max(1, viewHeight);
  return aspect < 1.15 ? IMAGE_PRESETS.portrait : IMAGE_PRESETS.landscape;
}

export function evalEyeSocketAtX(eye, px) {
  if (px < eye.x0 || px > eye.x1) return null;
  const u = (px - eye.x0) / (eye.x1 - eye.x0);
  const ut = eye.topSkew ? Math.pow(u, eye.topSkew) : u;
  const ub = eye.botSkew ? Math.pow(u, eye.botSkew) : u;
  const sinU = Math.sin(u * Math.PI);
  const sinTop = Math.sin(ut * Math.PI);
  const sinBot = Math.sin(ub * Math.PI);
  const yBase = eye.y0 + u * (eye.y1 - eye.y0);
  const yTop = yBase - eye.hTop * Math.pow(sinTop, 0.85);
  const yBot = yBase + eye.hBot * Math.pow(sinBot, 0.9);
  return { u, sinU, yTop, yBot };
}

// 4x4 Bayer threshold matrix for stippled halftone texture matching the artwork
const BAYER_4X4 = [
  0 / 16,  8 / 16,  2 / 16, 10 / 16,
  12 / 16, 4 / 16, 14 / 16,  6 / 16,
  3 / 16, 11 / 16,  1 / 16,  9 / 16,
  15 / 16, 7 / 16, 13 / 16,  5 / 16
];

function pixelHash(x, y) {
  let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function getStippleOffset(px, py) {
  const h = pixelHash(px, py);
  return h - 0.5;
}

export function computeWorldMetrics(viewWidth, viewHeight, preset) {
  const { naturalW, naturalH, leftEye, rightEye } = preset;
  const frustumH = 466.3077; // 2 * 500 * tan(25 deg)
  const screenAspect = viewWidth / Math.max(1, viewHeight);
  const frustumW = frustumH * screenAspect;
  const imgAspect = naturalW / naturalH;

  let worldW, worldH;
  let offsetX = 0;

  if (preset.key === 'landscape') {
    // Always fill 100% vertical height (zero top/bottom space)
    worldH = frustumH * 1.015;
    if (screenAspect >= imgAspect) {
      worldW = worldH * imgAspect;
      // Anchor left edge flush to the left border so no vertical cut-off line appears on wide windows
      const gap = (frustumW - worldW) * 0.5;
      offsetX = -Math.min(gap + 1.5, frustumW * 0.09);
    } else {
      worldW = Math.max(frustumW * 1.01, Math.min(worldH * imgAspect, frustumW * 1.15));
    }
  } else {
    // Portrait / mobile: ALWAYS fill 100% height AND full mobile width
    worldH = frustumH * 1.015;
    if (screenAspect >= imgAspect) {
      worldW = worldH * imgAspect;
    } else {
      worldW = Math.max(frustumW * 1.008, Math.min(worldH * imgAspect, frustumW * 1.06));
    }
  }

  // Exact CSS pixels per image pixel for crisp 1:1 dot spacing
  const cssPixelsPerWorldUnit = viewHeight / frustumH;
  const dotCssSize = (worldW / naturalW) * cssPixelsPerWorldUnit;

  const toWorldX = (px) => ((px + 0.5) / naturalW - 0.5) * worldW + offsetX;
  const toWorldY = (py) => -(((py + 0.5) / naturalH - 0.5) * worldH);

  return {
    worldW,
    worldH,
    offsetX,
    dotCssSize,
    leftEyeWorld: { x: toWorldX(leftEye.cx), y: toWorldY(leftEye.cy) },
    rightEyeWorld: { x: toWorldX(rightEye.cx), y: toWorldY(rightEye.cy) }
  };
}

function getImagePixelData(imgElement) {
  if (!imgElement) return null;
  const w = imgElement.naturalWidth || imgElement.width;
  const h = imgElement.naturalHeight || imgElement.height;
  if (!w || !h) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(imgElement, 0, 0, w, h);
  return { w, h, data: ctx.getImageData(0, 0, w, h).data };
}

function sampleAlignedColorPixel(colorBuf, x, y, naturalW, naturalH, brightLum) {
  if (!colorBuf) return [brightLum, brightLum, brightLum];
  const cx = Math.min(colorBuf.w - 1, Math.max(0, Math.round((x / naturalW) * colorBuf.w)));
  const cy = Math.min(colorBuf.h - 1, Math.max(0, Math.round((y / naturalH) * colorBuf.h)));
  const idx = (cy * colorBuf.w + cx) * 4;
  const r = colorBuf.data[idx] / 255.0;
  const g = colorBuf.data[idx + 1] / 255.0;
  const b = colorBuf.data[idx + 2] / 255.0;
  const mx = Math.max(r, g, b);
  if (mx < 0.02) {
    return [brightLum, brightLum, brightLum];
  }
  const boost = Math.min(1.35, Math.max(1.0, brightLum / Math.max(0.08, mx)));
  return [
    Math.min(1.0, r * boost),
    Math.min(1.0, g * boost),
    Math.min(1.0, b * boost)
  ];
}

export function sampleFullImage(imgElement, viewWidth, viewHeight, preset, colorImg = null) {
  const naturalW = imgElement.naturalWidth || preset.naturalW;
  const naturalH = imgElement.naturalHeight || preset.naturalH;
  preset.naturalW = naturalW;
  preset.naturalH = naturalH;
  const { leftEye, rightEye } = preset;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  canvas.width = naturalW;
  canvas.height = naturalH;
  ctx.drawImage(imgElement, 0, 0, naturalW, naturalH);

  const imgData = ctx.getImageData(0, 0, naturalW, naturalH).data;
  const colorBuf = getImagePixelData(colorImg);
  const metrics = computeWorldMetrics(viewWidth, viewHeight, preset);
  const { worldW, worldH, offsetX } = metrics;

  const pTarget = [];
  const pStart = [];
  const pColor = [];
  const pRealColor = [];
  const pDelay = [];

  const eTarget = [];
  const eStart = [];
  const eColor = [];
  const eDelay = [];
  const eMeta = [];

  for (let y = 0; y < naturalH; y++) {
    for (let x = 0; x < naturalW; x++) {
      let inEye = null;
      let eyeBounds = null;

      if (x >= leftEye.x0 && x <= leftEye.x1) {
        const b = evalEyeSocketAtX(leftEye, x);
        if (b && y >= b.yTop && y <= b.yBot) {
          inEye = leftEye;
          eyeBounds = b;
        }
      }
      if (!inEye && x >= rightEye.x0 && x <= rightEye.x1) {
        const b = evalEyeSocketAtX(rightEye, x);
        if (b && y >= b.yTop && y <= b.yBot) {
          inEye = rightEye;
          eyeBounds = b;
        }
      }

      const idx = (y * naturalW + x) * 4;
      const rawR = imgData[idx] / 255.0;
      const rawG = imgData[idx + 1] / 255.0;
      const rawB = imgData[idx + 2] / 255.0;
      const lum = 0.299 * rawR + 0.587 * rawG + 0.114 * rawB;

      const targetX = ((x + 0.5) / naturalW - 0.5) * worldW + offsetX;
      const targetY = -(((y + 0.5) / naturalH - 0.5) * worldH);

      // Unique 4-Stream Choreographed Origins (Cosmic Heart + Opposing Galaxy Vortexes + Deep Tunnel)
      const stream = (x * 7 + y * 13) & 3;
      let sx, sy, sz;
      if (stream === 0) {
        // Stream 1: Glowing 3D Parametric Heart Halo
        const theta = ((x / naturalW) + (y / naturalH)) * Math.PI * 4.0 + Math.random() * 0.35;
        const hScale = preset.key === 'portrait' ? 11.5 : 15.0;
        const hx = 16.0 * Math.pow(Math.sin(theta), 3) * hScale;
        const hy = (13.0 * Math.cos(theta) - 5.0 * Math.cos(2 * theta) - 2.0 * Math.cos(3 * theta) - Math.cos(4 * theta)) * hScale;
        sx = hx + (Math.random() - 0.5) * 38.0 + offsetX;
        sy = hy + (Math.random() - 0.5) * 38.0;
        sz = 190.0 + (Math.random() - 0.5) * 180.0;
      } else if (stream === 1) {
        // Stream 2: Left Swirling Galaxy Ribbon
        sx = -worldW * 0.72 - Math.random() * 240.0 + offsetX;
        sy = (Math.random() - 0.35) * worldH * 1.45;
        sz = 200.0 + Math.random() * 420.0;
      } else if (stream === 2) {
        // Stream 3: Right Swirling Galaxy Ribbon
        sx = worldW * 0.72 + Math.random() * 240.0 + offsetX;
        sy = (Math.random() - 0.65) * worldH * 1.45;
        sz = -260.0 + Math.random() * 480.0;
      } else {
        // Stream 4: Golden-Angle Fibonacci Deep Space Tunnel
        const phi = (x * 13 + y * 29) * 2.3999632;
        const rad = 280.0 + Math.random() * 440.0;
        sx = Math.cos(phi) * rad + offsetX;
        sy = Math.sin(phi) * rad;
        sz = -640.0 + Math.random() * 420.0;
      }

      // Choreographed arrival wave: Eyes & Crown form first, sweeping across Just Vibes & Selfie
      const eyeDistNorm = Math.min(
        1.0,
        Math.hypot((x - leftEye.cx) / naturalW, (y - leftEye.cy) / naturalH) * 1.25
      );
      const delay = Math.min(0.56, eyeDistNorm * 0.42 + Math.random() * 0.16);

      if (inEye) {
        const targetZ = 4.0;
        const stipple = getStippleOffset(x, y);
        const initBright = Math.min(1.0, Math.pow(lum, 0.92) * 1.15);

        // Organic sub-pixel jitter breaks up uniform pixel lattice lines inside sclera
        const jx = (pixelHash(x * 1.7 + 3.1, y * 2.3 + 5.7) - 0.5) * 0.68 * eyeBounds.sinU;
        const jy = (pixelHash(x * 3.1 + 7.3, y * 1.9 + 2.9) - 0.5) * 0.68 * eyeBounds.sinU;
        const eyeTargetX = ((x + 0.5 + jx) / naturalW - 0.5) * worldW + offsetX;
        const eyeTargetY = -(((y + 0.5 + jy) / naturalH - 0.5) * worldH);

        eTarget.push(eyeTargetX, eyeTargetY, targetZ);
        eStart.push(sx, sy, sz);
        eColor.push(initBright, initBright, initBright);
        eDelay.push(delay);
        eMeta.push({
          px: x,
          py: y,
          eyeId: inEye.id,
          u: eyeBounds.u,
          sinU: eyeBounds.sinU,
          yTop: eyeBounds.yTop,
          yBot: eyeBounds.yBot,
          stipple
        });
      } else {
        if (lum < 0.045) continue;

        const gamma = preset.key === 'portrait' ? 0.78 : 0.88;
        const boost = preset.key === 'portrait' ? 1.32 : 1.20;
        const brightLum = Math.min(1.0, Math.pow(lum, gamma) * boost);
        const targetZ = (lum - 0.5) * 6.0;

        const [rr, rg, rb] = sampleAlignedColorPixel(colorBuf, x, y, naturalW, naturalH, brightLum);

        pTarget.push(targetX, targetY, targetZ);
        pStart.push(sx, sy, sz);
        pColor.push(brightLum, brightLum, brightLum);
        pRealColor.push(rr, rg, rb);
        pDelay.push(delay);
      }
    }
  }

  return {
    preset,
    naturalW,
    naturalH,
    metrics,
    portrait: {
      count: pTarget.length / 3,
      targets: new Float32Array(pTarget),
      starts: new Float32Array(pStart),
      colors: new Float32Array(pColor),
      realColors: new Float32Array(pRealColor),
      delays: new Float32Array(pDelay)
    },
    eyes: {
      count: eTarget.length / 3,
      targets: new Float32Array(eTarget),
      starts: new Float32Array(eStart),
      colors: new Float32Array(eColor),
      delays: new Float32Array(eDelay),
      meta: eMeta
    }
  };
}
