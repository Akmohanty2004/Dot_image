/**
 * imageSampler.js
 * Samples pixel colors and positions from an image to construct a 3D point cloud.
 * Supports caching so switching between story slides is silky smooth.
 */

const sampleCache = new Map();

export function sampleImagePixels(imgElement, totalTargetPoints = 50000, isMobile = false) {
  const cacheKey = `${imgElement.src}_${totalTargetPoints}_${isMobile}`;
  if (sampleCache.has(cacheKey)) {
    return sampleCache.get(cacheKey);
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const naturalW = imgElement.naturalWidth || imgElement.width || 400;
  const naturalH = imgElement.naturalHeight || imgElement.height || 400;
  const aspect = naturalW / naturalH;

  // Compute sample canvas dimensions to get close to totalTargetPoints
  // width * height ~= totalTargetPoints
  let sampleW = Math.round(Math.sqrt(totalTargetPoints * aspect));
  let sampleH = Math.round(sampleW / aspect);

  // Clamp limits for crispness and performance
  if (sampleW > 300) {
    sampleW = 300;
    sampleH = Math.round(sampleW / aspect);
  }
  if (sampleH > 320) {
    sampleH = 320;
    sampleW = Math.round(sampleH * aspect);
  }

  canvas.width = sampleW;
  canvas.height = sampleH;
  ctx.drawImage(imgElement, 0, 0, sampleW, sampleH);

  const imgData = ctx.getImageData(0, 0, sampleW, sampleH).data;

  const positions = [];
  const targetPositions = [];
  const colors = [];

  // World space sizing: adjust for mobile vs desktop
  // Base height in 3D scene
  const baseSize = isMobile ? 320 : 380;
  let worldW, worldH;

  if (aspect >= 1) {
    // Landscape
    worldW = baseSize * (isMobile ? 1.05 : 1.25);
    worldH = worldW / aspect;
  } else {
    // Portrait
    worldH = baseSize * (isMobile ? 1.05 : 1.15);
    worldW = worldH * aspect;
  }

  const halfW = worldW / 2;
  const halfH = worldH / 2;

  let count = 0;

  for (let y = 0; y < sampleH; y++) {
    for (let x = 0; x < sampleW; x++) {
      const idx = (y * sampleW + x) * 4;
      const r = imgData[idx] / 255.0;
      const g = imgData[idx + 1] / 255.0;
      const b = imgData[idx + 2] / 255.0;
      const a = imgData[idx + 3] / 255.0;

      if (a < 0.1) continue;

      // Luminance for 3D relief contour
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const targetZ = (lum - 0.5) * (isMobile ? 18.0 : 26.0);

      // Centered 3D coordinates (Y inverted for Three.js)
      const targetX = (x / sampleW) * worldW - halfW;
      const targetY = -((y / sampleH) * worldH - halfH);

      // Random scattered origin (deep space)
      const angle = Math.random() * Math.PI * 2;
      const dist = 400 + Math.random() * 800;
      const scatterX = Math.cos(angle) * dist + (Math.random() - 0.5) * 400;
      const scatterY = Math.sin(angle) * dist + (Math.random() - 0.5) * 400;
      const scatterZ = (Math.random() - 0.5) * 1200 + 350;

      positions.push(scatterX, scatterY, scatterZ);
      targetPositions.push(targetX, targetY, targetZ);
      colors.push(r, g, b);
      count++;
    }
  }

  const result = {
    count,
    sampleW,
    sampleH,
    aspect,
    positions: new Float32Array(positions),
    targetPositions: new Float32Array(targetPositions),
    colors: new Float32Array(colors)
  };

  sampleCache.set(cacheKey, result);
  return result;
}

/**
 * Generate 3D Text particle coordinates for "Ashis & Kirti ❤️"
 */
export function sampleTextPixels(totalCount, isMobile = false) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const w = isMobile ? 480 : 640;
  const h = isMobile ? 260 : 320;
  canvas.width = w;
  canvas.height = h;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Line 1: Ashis & Kirti
  ctx.font = `bold ${isMobile ? 42 : 58}px "Cinzel Decorative", serif, sans-serif`;
  ctx.fillText('Ashis & Kirti', w / 2, h / 2 - 35);

  // Line 2: Together Forever ❤️
  ctx.font = `italic ${isMobile ? 28 : 38}px "Great Vibes", cursive, serif`;
  ctx.fillText('Together Forever ❤️', w / 2, h / 2 + 45);

  const imgData = ctx.getImageData(0, 0, w, h).data;
  const textPoints = [];

  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const idx = (y * w + x) * 4;
      if (imgData[idx] > 120) {
        textPoints.push({
          x: (x - w / 2) * (isMobile ? 0.9 : 1.2),
          y: -(y - h / 2) * (isMobile ? 0.9 : 1.2),
          z: (Math.random() - 0.5) * 20
        });
      }
    }
  }

  const result = new Float32Array(totalCount * 3);
  const textLen = textPoints.length;

  for (let i = 0; i < totalCount; i++) {
    const pt = textLen > 0 ? textPoints[i % textLen] : { x: 0, y: 0, z: 0 };
    result[i * 3] = pt.x + (Math.random() - 0.5) * 3;
    result[i * 3 + 1] = pt.y + (Math.random() - 0.5) * 3;
    result[i * 3 + 2] = pt.z + (Math.random() - 0.5) * 15;
  }

  return result;
}

/**
 * Generate 3D Heart coordinates
 */
export function sampleHeartPixels(totalCount, isMobile = false) {
  const result = new Float32Array(totalCount * 3);
  const baseScale = isMobile ? 10.0 : 13.5;

  for (let i = 0; i < totalCount; i++) {
    const t = Math.PI * 2 * Math.random();
    const sinT = Math.sin(t);
    const cosT = Math.cos(t);
    const scale = baseScale * (0.4 + Math.random() * 0.6);

    const x = 16 * Math.pow(sinT, 3) * scale;
    const y = (13 * cosT - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale;
    const z = (Math.random() - 0.5) * 120 * (1 - Math.abs(sinT) * 0.5);

    result[i * 3] = x;
    result[i * 3 + 1] = y;
    result[i * 3 + 2] = z;
  }
  return result;
}
