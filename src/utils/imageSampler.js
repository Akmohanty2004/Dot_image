/**
 * imageSampler.js
 * Samples pixel colors and positions from an image to construct a 3D point cloud.
 * Also generates alternative target formations (e.g. "Ashis & Kirti" text and 3D Heart shape).
 */

export function sampleImagePixels(imgElement, maxDimension = 260, step = 1) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  let width = imgElement.naturalWidth || imgElement.width || 400;
  let height = imgElement.naturalHeight || imgElement.height || 300;

  // Scale down to maintain high performance and sharp density (~40,000 - 65,000 points)
  const aspect = width / height;
  if (width > height) {
    if (width > maxDimension) {
      width = maxDimension;
      height = Math.round(width / aspect);
    }
  } else {
    if (height > maxDimension) {
      height = maxDimension;
      width = Math.round(height * aspect);
    }
  }

  canvas.width = width;
  canvas.height = height;

  // Draw image to canvas
  ctx.drawImage(imgElement, 0, 0, width, height);

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  const positions = [];
  const targetPositions = [];
  const colors = [];
  const originalColors = [];
  const delays = [];
  const sizes = [];

  const scaleFactor = 1.6; // World space scaling
  const halfW = (width * scaleFactor) / 2;
  const halfH = (height * scaleFactor) / 2;

  let count = 0;

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4;
      const r = data[idx] / 255.0;
      const g = data[idx + 1] / 255.0;
      const b = data[idx + 2] / 255.0;
      const a = data[idx + 3] / 255.0;

      // Skip fully transparent pixels
      if (a < 0.1) continue;

      // Calculate luminance for subtle 3D embossed depth
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const zTarget = (lum - 0.5) * 24.0; // 3D contour based on brightness

      // Target position in 2D/3D photo plane (Y inverted for WebGL)
      const targetX = x * scaleFactor - halfW;
      const targetY = -(y * scaleFactor - halfH);
      const targetZ = zTarget;

      // Initial scatter position (scattered far in 3D space from all directions)
      const angle = Math.random() * Math.PI * 2;
      const radius = 400 + Math.random() * 800;
      const scatterX = Math.cos(angle) * radius + (Math.random() - 0.5) * 500;
      const scatterY = Math.sin(angle) * radius + (Math.random() - 0.5) * 500;
      const scatterZ = (Math.random() - 0.5) * 1000 + 300;

      positions.push(scatterX, scatterY, scatterZ);
      targetPositions.push(targetX, targetY, targetZ);
      colors.push(r, g, b);
      originalColors.push(r, g, b);
      delays.push(Math.random());
      sizes.push(1.5 + lum * 1.2);

      count++;
    }
  }

  return {
    count,
    width,
    height,
    positions: new Float32Array(positions),
    targetPositions: new Float32Array(targetPositions),
    colors: new Float32Array(colors),
    originalColors: new Float32Array(originalColors),
    delays: new Float32Array(delays),
    sizes: new Float32Array(sizes)
  };
}

/**
 * Generate 3D Text particle coordinates for "Ashis & Kirti ❤️"
 */
export function sampleTextPixels(totalCount, text = 'Ashis & Kirti') {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const w = 600;
  const h = 300;
  canvas.width = w;
  canvas.height = h;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  // Line 1: Ashis & Kirti
  ctx.font = 'bold 54px "Cinzel Decorative", serif, sans-serif';
  ctx.fillText('Ashis & Kirti', w / 2, h / 2 - 35);

  // Line 2: Together Forever ❤️
  ctx.font = 'italic 34px "Great Vibes", cursive, serif';
  ctx.fillText('Together Forever ❤️', w / 2, h / 2 + 45);

  const imgData = ctx.getImageData(0, 0, w, h).data;
  const textPoints = [];

  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const idx = (y * w + x) * 4;
      if (imgData[idx] > 120) {
        textPoints.push({
          x: (x - w / 2) * 1.5,
          y: -(y - h / 2) * 1.5,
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
export function sampleHeartPixels(totalCount) {
  const result = new Float32Array(totalCount * 3);
  for (let i = 0; i < totalCount; i++) {
    // Mathematical 3D Parametric Heart
    const t = Math.PI * 2 * Math.random();
    const u = Math.PI * (Math.random() - 0.5);
    
    // Heart 2D equation scaled to 3D
    const sinT = Math.sin(t);
    const cosT = Math.cos(t);
    const scale = 14.0 * (0.4 + Math.random() * 0.6);

    const x = 16 * Math.pow(sinT, 3) * scale;
    const y = (13 * cosT - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale;
    const z = (Math.random() - 0.5) * 120 * (1 - Math.abs(sinT) * 0.5);

    result[i * 3] = x;
    result[i * 3 + 1] = y;
    result[i * 3 + 2] = z;
  }
  return result;
}
