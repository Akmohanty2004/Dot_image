import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  sampleFullImage,
  computeWorldMetrics,
  selectPresetForViewport
} from '../utils/imageSampler';

const VERTEX_SHADER = `
  attribute vec3 aStart;
  attribute vec3 aColor;
  attribute vec3 aRealColor;
  attribute float aDelay;

  uniform float uProgress;
  uniform float uPointSize;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uMouseActive;
  uniform float uMouseSpeed;
  uniform float uRippleTime;
  uniform vec2 uRippleCenter;
  uniform float uIsEye;

  varying vec3 vColor;
  varying vec3 vRealColor;
  varying vec2 vLocalPos;
  varying float vDisturb;
  varying float vFlight;
  varying float vDelaySeed;

  void main() {
    vColor = aColor;
    vRealColor = aRealColor;
    vLocalPos = position.xy;
    vDisturb = 0.0;
    vDelaySeed = aDelay;

    // Choreographed 4-stream orbital ribbon arrival
    float t = clamp((uProgress - aDelay) / (1.0 - aDelay), 0.0, 1.0);
    float inv = 1.0 - t;
    float ease = 1.0 - inv * inv * inv * inv;
    float flight = 1.0 - ease;
    vFlight = flight;

    vec3 pos = mix(aStart, position, ease);
    if (flight > 0.0005) {
      float phase = aDelay * 18.0 + ease * 7.5;
      float arcAmp = sin(ease * 3.14159265) * 95.0;
      pos.x += cos(phase) * arcAmp;
      pos.y += sin(phase * 1.15) * arcAmp * 0.75;
      pos.z += sin(ease * 3.14159265) * 140.0 * cos(aDelay * 25.0);
    }

    // Unique Star-Heart Vortex Dot Separation while moving cursor (eyes stay locked & clear)
    if (uIsEye < 0.5 && ease > 0.95 && uMouseActive > 0.001) {
      vec2 delta = pos.xy - uMouse;
      float dist = length(delta);

      float angle = atan(delta.y, delta.x);
      // Unique rotating 5-petal crystalline star + soft heart contour
      float shapeMod = 1.0 + 0.24 * cos(5.0 * angle - uTime * 2.2) + 0.14 * sin(angle);
      float fieldRadius = (52.0 + min(42.0, uMouseSpeed * 1.5)) * shapeMod;

      if (dist < fieldRadius && dist > 0.001) {
        float normDist = dist / fieldRadius;
        float strength = pow(1.0 - normDist, 1.45) * uMouseActive;

        vec2 radDir = delta / dist;
        vec2 tanDir = vec2(-radDir.y, radDir.x);

        // Per-dot unique dispersion seeds so particles visibly separate into individual dots
        float seedA = sin(aDelay * 137.5 + position.x * 0.31 + position.y * 0.47);
        float seedB = cos(aDelay * 213.7 - position.x * 0.19 + position.y * 0.29);

        float pushOut = strength * (26.0 + 20.0 * seedA);
        float swirl = strength * (16.0 + 12.0 * seedB);
        float zLift = strength * (20.0 + 24.0 * seedA);

        pos.xy += radDir * pushOut + tanDir * swirl;
        pos.z += zLift;

        vDisturb = clamp(strength * (1.1 + 0.35 * seedA), 0.0, 1.0);
      }
    }

    // Click ripple pulse across portrait
    if (uIsEye < 0.5 && uRippleTime > 0.0 && uRippleTime < 1.2) {
      float dist = distance(pos.xy, uRippleCenter);
      float waveRadius = uRippleTime * 260.0;
      float ring = exp(-pow((dist - waveRadius) / 26.0, 2.0));
      float fade = 1.0 - (uRippleTime / 1.2);
      vec2 dir = dist > 0.01 ? normalize(pos.xy - uRippleCenter) : vec2(0.0);
      pos.xy += dir * ring * fade * 16.0;
      pos.z += ring * fade * 26.0;
      vDisturb = max(vDisturb, ring * fade * 0.85);
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float perspSize = uPointSize * (500.0 / max(60.0, -mvPosition.z));
    perspSize *= (1.0 + vDisturb * 0.55 + vFlight * 0.90);
    gl_PointSize = clamp(perspSize, 1.0, uPointSize * 3.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform float uFullColor;
  uniform float uFullColorWave;
  uniform float uFullColorFeather;
  uniform vec2 uFullColorCenter;
  uniform float uIsEye;

  varying vec3 vColor;
  varying vec3 vRealColor;
  varying vec2 vLocalPos;
  varying float vDisturb;
  varying float vFlight;
  varying float vDelaySeed;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;

    // Solid inner core for portrait dots; softer overlapping blend for eye dots so sclera has zero grid
    float alpha = uIsEye > 0.5 ? smoothstep(0.5, 0.24, dist) : smoothstep(0.5, 0.36, dist);

    // Golden-champagne & rose-pink stardust glow while dots fly in, settling cleanly to exact vColor
    vec3 flightGlow = mix(vec3(1.0, 0.84, 0.56), vec3(1.0, 0.68, 0.86), fract(vDelaySeed * 7.3));
    vec3 baseCol = mix(vColor, max(vColor, flightGlow), smoothstep(0.0, 0.75, vFlight) * 0.85);

    // Localized soft-feathered double-click watercolor bloom + cursor separation color reveal
    float fullWaveDist = distance(vLocalPos, uFullColorCenter);
    float edge0 = max(0.0, uFullColorWave - uFullColorFeather);
    float edge1 = max(0.001, uFullColorWave + uFullColorFeather * 0.4);
    float radialFalloff = 1.0 - smoothstep(edge0, edge1, fullWaveDist);
    float fullWaveMask = uFullColor * radialFalloff;
    float colorFactor = uIsEye > 0.5 ? 0.0 : max(smoothstep(0.02, 0.36, vDisturb), fullWaveMask);

    vec3 finalColor = mix(baseCol, vRealColor, clamp(colorFactor, 0.0, 1.0));

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

const updateEyeColors = (
  eyeData,
  leftGaze,
  rightGaze,
  blink,
  leftSpec,
  rightSpec,
  leftColorMix = 0.0,
  rightColorMix = 0.0
) => {
  const { count, colors, meta } = eyeData;

  for (let i = 0; i < count; i++) {
    const m = meta[i];
    const isLeft = m.eyeId === 1;
    const eye = isLeft ? leftSpec : rightSpec;
    const gx = isLeft ? leftGaze.x : rightGaze.x;
    const gy = isLeft ? leftGaze.y : rightGaze.y;
    const colorMix = isLeft ? leftColorMix : rightColorMix;

    const h = m.yBot - m.yTop;
    const yLidTop = m.yTop + blink * h * 0.94;
    const yLidBot = m.yBot - blink * h * 0.06;

    let val = 0.0;
    let mono = 0.0;
    let cr = 0.0;
    let cg = 0.0;
    let cb = 0.0;

    if (m.py < yLidTop) {
      const distFromLash = yLidTop - m.py;
      if (distFromLash <= 3.0) {
        val = 0.018;
        mono = Math.max(0.0, Math.min(1.0, val + m.stipple * 0.16));
        cr = mono * 0.7;
        cg = mono * 0.55;
        cb = mono * 0.5;
      } else {
        const dome = 0.45 + 0.55 * m.sinU;
        const rimCatch = distFromLash < 6.2 ? 0.09 : 0.0;
        const creaseY = m.yTop + blink * h * 0.25;
        const creaseBand = Math.abs(m.py - creaseY) < 2.0 ? 0.55 : 1.0;
        const topFade = Math.max(0.42, 1.0 - (distFromLash - 3.0) * 0.025);
        val = (0.32 * dome * topFade + rimCatch) * creaseBand;
        mono = Math.max(0.0, Math.min(1.0, val + m.stipple * 0.30));
        // Warm glowing terracotta eyelid skin tone matching kirti_vibes_color & kirti_mobile_color
        cr = Math.max(0.0, Math.min(1.0, 0.92 * val * 2.5 + m.stipple * 0.14));
        cg = Math.max(0.0, Math.min(1.0, 0.49 * val * 2.5 + m.stipple * 0.08));
        cb = Math.max(0.0, Math.min(1.0, 0.30 * val * 2.5 + m.stipple * 0.05));
      }
    } else if (m.py > yLidBot) {
      val = 0.03;
      mono = Math.max(0.0, Math.min(1.0, val + m.stipple * 0.18));
      cr = mono * 0.8;
      cg = mono * 0.65;
      cb = mono * 0.55;
    } else {
      const shadowDist = 2.2 + blink * 2.5;
      const lidShadow = Math.min(1.0, Math.max(0.45, (m.py - yLidTop) / shadowDist));
      const botShadow = Math.min(1.0, Math.max(0.68, (yLidBot - m.py) / 1.8));
      const uOutStart = isLeft ? 0.76 : 0.68;
      const uOutEnd = isLeft ? 0.98 : 0.96;
      const ut = Math.max(0.0, Math.min(1.0, (m.u - uOutStart) / (uOutEnd - uOutStart)));
      const outerShade = 1.0 - (isLeft ? 0.35 : 0.62) * ut * ut * (3.0 - 2.0 * ut);
      const cornerShade = (0.45 + 0.55 * Math.pow(m.sinU, 0.72)) * outerShade;

      const ndx = (m.px - gx) / eye.rx;
      const ndy = (m.py - gy) / eye.ry;
      const d = Math.sqrt(ndx * ndx + ndy * ndy);

      if (d > 1.02) {
        val = eye.scleraBrightness * cornerShade * lidShadow * botShadow;
        mono = Math.max(0.0, Math.min(1.0, val + m.stipple * (0.14 + val * 0.50)));
        cr = mono;
        cg = mono * 0.96;
        cb = mono * 0.92;
      } else if (d > 0.85) {
        val = 0.015 * lidShadow;
        mono = Math.max(0.0, Math.min(1.0, val + m.stipple * 0.08));
        cr = mono * 0.85;
        cg = mono * 0.55;
        cb = mono * 0.4;
      } else if (d > 0.42) {
        const angle = Math.atan2(ndy, ndx);
        const radial = 0.5 + 0.5 * Math.sin(angle * 20.0 + d * 6.0) * Math.cos(angle * 11.0);
        // Deep espresso-charcoal iris in monochrome matching kirti_vibes.jpg
        val = (0.018 + radial * 0.048) * lidShadow;
        mono = Math.max(0.0, Math.min(1.0, val + m.stipple * (0.06 + val * 0.40)));
        // Rich chestnut-brown iris matching color_eyes.jpg
        const fiber = (0.65 + radial * 0.7) * lidShadow;
        cr = Math.max(0.0, Math.min(1.0, 0.44 * fiber + m.stipple * 0.10));
        cg = Math.max(0.0, Math.min(1.0, 0.20 * fiber + m.stipple * 0.045));
        cb = Math.max(0.0, Math.min(1.0, 0.08 * fiber + m.stipple * 0.018));
      } else {
        val = 0.006;
        mono = Math.max(0.0, Math.min(1.0, val + m.stipple * 0.05));
        cr = mono * 0.7;
        cg = mono * 0.55;
        cb = mono * 0.5;
      }

      const hlCenterX = gx * 0.78 + eye.cx * 0.22 - eye.rx * 0.25;
      const hlCenterY = gy * 0.78 + eye.cy * 0.22 - eye.ry * 0.24;
      const hl1d = Math.hypot(m.px - hlCenterX, m.py - hlCenterY);
      if (hl1d < eye.hlRadius) {
        const hlStrength = 1.0 - hl1d / eye.hlRadius;
        const hlVal = 0.99 * hlStrength * lidShadow;
        if (hlVal > val) {
          val = hlVal;
          mono = Math.max(mono, Math.min(1.0, hlVal + m.stipple * 0.12));
          cr = Math.max(cr, hlVal);
          cg = Math.max(cg, hlVal * 0.99);
          cb = Math.max(cb, hlVal * 0.96);
        }
      }

      const hl2d = Math.hypot(m.px - (gx + eye.rx * 0.26), m.py - (gy + eye.ry * 0.22));
      if (hl2d < eye.hlRadius * 0.52) {
        const hl2Val = 0.62 * lidShadow;
        if (hl2Val > val) {
          val = hl2Val;
          mono = Math.max(mono, Math.min(1.0, hl2Val + m.stipple * 0.15));
          cr = Math.max(cr, hl2Val);
          cg = Math.max(cg, hl2Val * 0.99);
          cb = Math.max(cb, hl2Val * 0.96);
        }
      }
    }

    const i3 = i * 3;
    colors[i3]     = mono + (cr - mono) * colorMix;
    colors[i3 + 1] = mono + (cg - mono) * colorMix;
    colors[i3 + 2] = mono + (cb - mono) * colorMix;
  }
}

const ParticleCanvas = () => {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const getViewportSize = () => ({
      w: container.clientWidth || window.innerWidth,
      h: container.clientHeight || window.innerHeight
    });

    let { w: width, h: height } = getViewportSize();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);

    const camera = new THREE.PerspectiveCamera(50, width / Math.max(1, height), 1, 3000);
    camera.position.set(0, 0, 500);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    const pixelRatio = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    container.appendChild(renderer.domElement);

    let portraitMesh = null;
    let eyeMesh = null;
    let portraitMat = null;
    let eyeMat = null;
    let eyeData = null;
    let activePreset = selectPresetForViewport(width, height);
    let initMetrics = null;
    let currentMetrics = null;
    let loadGeneration = 0;

    let startTime = performance.now();
    let rippleStartTime = -1000;
    const rippleCenter = new THREE.Vector2(0, 0);
    let fullColorStartTime = -10000;
    let bloomMode = 'local'; // 'local' (double-click part) | 'full' (triple-click whole artwork)
    let bloomFromWave = 20.0;
    let bloomFromVal = 0.0;
    let currentBloomWave = 0.0;
    let currentBloomVal = 0.0;
    const fullColorCenter = new THREE.Vector2(0, 0);
    let clickTimes = [];
    let tapTimes = [];

    // Cursor tracking + smooth separation state
    const mouseWorld = new THREE.Vector2(0, 0);
    const smoothMouseWorld = new THREE.Vector2(0, 0);
    const prevMouseWorld = new THREE.Vector2(0, 0);
    let lastMoveTime = 0;
    let mouseActive = 0.0;
    let mouseSpeed = 0.0;
    let hasMouseMoved = false;

    const targetLeftNorm = new THREE.Vector2(0.0, 0.0);
    const targetRightNorm = new THREE.Vector2(0.0, 0.0);
    const currentLeftNorm = new THREE.Vector2(0.0, 0.0);
    const currentRightNorm = new THREE.Vector2(0.0, 0.0);

    let nextBlinkAt = performance.now() + 2600;
    let blinkState = 'idle';
    let blinkPhaseStart = 0;
    let doubleBlinkQueued = false;

    const computePointSize = (metrics, preset, pr) => {
      const mult = preset.key === 'portrait' ? 1.42 : 1.24;
      const minSize = preset.key === 'portrait' ? 1.20 * pr : 1.15 * pr;
      return Math.max(minSize, metrics.dotCssSize * pr * mult);
    };

    const disposeMeshes = () => {
      if (portraitMesh) {
        scene.remove(portraitMesh);
        portraitMesh.geometry.dispose();
        portraitMesh = null;
      }
      if (eyeMesh) {
        scene.remove(eyeMesh);
        eyeMesh.geometry.dispose();
        eyeMesh = null;
      }
      if (portraitMat) {
        portraitMat.dispose();
        portraitMat = null;
      }
      if (eyeMat) {
        eyeMat.dispose();
        eyeMat = null;
      }
      eyeData = null;
    };

    const loadImg = (src) =>
      new Promise((resolve) => {
        const im = new Image();
        im.crossOrigin = 'Anonymous';
        im.onload = () => resolve(im);
        im.onerror = () => resolve(null);
        im.src = src;
      });

    const loadPreset = (preset, animateIntro = true) => {
      activePreset = preset;
      const gen = ++loadGeneration;

      Promise.all([loadImg(preset.src), loadImg(preset.colorSrc)]).then(
        ([img, colorImg]) => {
          if (!img || gen !== loadGeneration) return;
          disposeMeshes();

          const sample = sampleFullImage(img, width, height, preset, colorImg);
          initMetrics = sample.metrics;
          currentMetrics = sample.metrics;
          eyeData = sample.eyes;

          const currentPR = renderer.getPixelRatio();
          const pointSize = computePointSize(initMetrics, preset, currentPR);

          // 1. Main Portrait Mesh
          const pGeo = new THREE.BufferGeometry();
          pGeo.setAttribute('position', new THREE.BufferAttribute(sample.portrait.targets, 3));
          pGeo.setAttribute('aStart', new THREE.BufferAttribute(sample.portrait.starts, 3));
          pGeo.setAttribute('aColor', new THREE.BufferAttribute(sample.portrait.colors, 3));
          pGeo.setAttribute('aRealColor', new THREE.BufferAttribute(sample.portrait.realColors, 3));
          pGeo.setAttribute('aDelay', new THREE.BufferAttribute(sample.portrait.delays, 1));

          portraitMat = new THREE.ShaderMaterial({
            vertexShader: VERTEX_SHADER,
            fragmentShader: FRAGMENT_SHADER,
            transparent: true,
            depthWrite: false,
            uniforms: {
              uProgress: { value: animateIntro ? 0.0 : 1.0 },
              uPointSize: { value: pointSize },
              uTime: { value: 0.0 },
              uMouse: { value: new THREE.Vector2(0, 0) },
              uMouseActive: { value: 0.0 },
              uMouseSpeed: { value: 0.0 },
              uRippleTime: { value: -1.0 },
              uRippleCenter: { value: new THREE.Vector2(0, 0) },
              uFullColor: { value: 0.0 },
              uFullColorWave: { value: 0.0 },
              uFullColorFeather: { value: preset.key === 'portrait' ? 75.0 : 105.0 },
              uFullColorCenter: { value: new THREE.Vector2(0, 0) },
              uIsEye: { value: 0.0 }
            }
          });

          portraitMesh = new THREE.Points(pGeo, portraitMat);
          scene.add(portraitMesh);

          // 2. Dynamic Eye Socket Mesh
          updateEyeColors(
            eyeData,
            { x: preset.leftEye.cx, y: preset.leftEye.cy },
            { x: preset.rightEye.cx, y: preset.rightEye.cy },
            0.0,
            preset.leftEye,
            preset.rightEye,
            0.0,
            0.0
          );

          const eGeo = new THREE.BufferGeometry();
          eGeo.setAttribute('position', new THREE.BufferAttribute(eyeData.targets, 3));
          eGeo.setAttribute('aStart', new THREE.BufferAttribute(eyeData.starts, 3));
          eGeo.setAttribute('aColor', new THREE.BufferAttribute(eyeData.colors, 3));
          eGeo.setAttribute('aRealColor', new THREE.BufferAttribute(eyeData.colors, 3));
          eGeo.setAttribute('aDelay', new THREE.BufferAttribute(eyeData.delays, 1));

          eyeMat = new THREE.ShaderMaterial({
            vertexShader: VERTEX_SHADER,
            fragmentShader: FRAGMENT_SHADER,
            transparent: true,
            depthWrite: false,
            uniforms: {
              uProgress: { value: animateIntro ? 0.0 : 1.0 },
              uPointSize: { value: preset.key === 'portrait' ? pointSize * 1.28 : pointSize * 1.42 },
              uTime: { value: 0.0 },
              uMouse: { value: new THREE.Vector2(0, 0) },
              uMouseActive: { value: 0.0 },
              uMouseSpeed: { value: 0.0 },
              uRippleTime: { value: -1.0 },
              uRippleCenter: { value: new THREE.Vector2(0, 0) },
              uFullColor: { value: 0.0 },
              uFullColorWave: { value: 0.0 },
              uFullColorFeather: { value: preset.key === 'portrait' ? 75.0 : 105.0 },
              uFullColorCenter: { value: new THREE.Vector2(0, 0) },
              uIsEye: { value: 1.0 }
            }
          });

          eyeMesh = new THREE.Points(eGeo, eyeMat);
          scene.add(eyeMesh);

          startTime = animateIntro ? performance.now() : performance.now() - 3500;
          nextBlinkAt = performance.now() + 3600;
        }
      );
    };

    loadPreset(activePreset, true);

    const updateMouseGaze = (clientX, clientY) => {
      if (!currentMetrics) return;
      hasMouseMoved = true;
      lastMoveTime = performance.now();

      const rect = container.getBoundingClientRect();
      const vw = rect.width || width || window.innerWidth;
      const vh = rect.height || height || window.innerHeight;
      const nx = ((clientX - rect.left) / Math.max(1, vw)) * 2 - 1;
      const ny = -(((clientY - rect.top) / Math.max(1, vh)) * 2 - 1);

      const vec = new THREE.Vector3(nx, ny, 0.5);
      vec.unproject(camera);
      const dir = vec.sub(camera.position).normalize();
      const distToPlane = -camera.position.z / dir.z;
      const worldPt = camera.position.clone().add(dir.multiplyScalar(distToPlane));

      mouseWorld.set(worldPt.x, worldPt.y);

      const zDepth = 165.0;

      const ldx = worldPt.x - currentMetrics.leftEyeWorld.x;
      const ldy = worldPt.y - currentMetrics.leftEyeWorld.y;
      const lLen = Math.sqrt(ldx * ldx + ldy * ldy + zDepth * zDepth);
      targetLeftNorm.set(ldx / lLen, ldy / lLen);

      const rdx = worldPt.x - currentMetrics.rightEyeWorld.x;
      const rdy = worldPt.y - currentMetrics.rightEyeWorld.y;
      const rLen = Math.sqrt(rdx * rdx + rdy * rdy + zDepth * zDepth);
      targetRightNorm.set(rdx / rLen, rdy / rLen);
    };

    let lastTouchAt = -1000;

    const triggerColorBloom = (clientX, clientY, mode = 'local') => {
      updateMouseGaze(clientX, clientY);
      const invScaleX = portraitMesh && portraitMesh.scale.x ? 1.0 / portraitMesh.scale.x : 1.0;
      const invScaleY = portraitMesh && portraitMesh.scale.y ? 1.0 / portraitMesh.scale.y : 1.0;
      const meshPosX = portraitMesh ? portraitMesh.position.x : 0.0;
      fullColorCenter.set((mouseWorld.x - meshPosX) * invScaleX, mouseWorld.y * invScaleY);

      if (mode === 'full' && bloomMode === 'local' && currentBloomVal > 0.0) {
        bloomFromWave = Math.max(24.0, currentBloomWave);
        bloomFromVal = currentBloomVal;
      } else {
        bloomFromWave = 20.0;
        bloomFromVal = currentBloomVal > 0.02 ? currentBloomVal * 0.5 : 0.0;
      }
      bloomMode = mode;
      fullColorStartTime = performance.now();
    };

    const handleMouseMove = (e) => updateMouseGaze(e.clientX, e.clientY);
    const handleTouchStart = (e) => {
      if (e.touches.length > 0) {
        const tx = e.touches[0].clientX;
        const ty = e.touches[0].clientY;
        const nowTap = performance.now();
        lastTouchAt = nowTap;
        updateMouseGaze(tx, ty);
        smoothMouseWorld.copy(mouseWorld);
        prevMouseWorld.copy(mouseWorld);

        tapTimes = tapTimes.filter((t) => nowTap - t < 620);
        tapTimes.push(nowTap);

        if (tapTimes.length === 2) {
          triggerColorBloom(tx, ty, 'local');
        } else if (tapTimes.length >= 3) {
          triggerColorBloom(tx, ty, 'full');
          tapTimes = [];
        }
      }
    };
    const handleTouchMove = (e) => {
      if (e.touches.length > 0) {
        updateMouseGaze(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const handleTouchEnd = () => {
      lastMoveTime = 0;
    };
    const handleMouseLeave = () => {
      hasMouseMoved = false;
      lastMoveTime = 0;
      targetLeftNorm.set(0.0, 0.0);
      targetRightNorm.set(0.0, 0.0);
    };

    const handleClick = (e) => {
      updateMouseGaze(e.clientX, e.clientY);
      rippleCenter.copy(mouseWorld);
      const nowClick = performance.now();
      rippleStartTime = nowClick;

      if (nowClick - lastTouchAt < 500) return;

      clickTimes = clickTimes.filter((t) => nowClick - t < 620);
      clickTimes.push(nowClick);

      if (e.detail >= 3 || clickTimes.length >= 3) {
        triggerColorBloom(e.clientX, e.clientY, 'full');
        clickTimes = [];
      } else if (e.detail === 2 || clickTimes.length === 2) {
        triggerColorBloom(e.clientX, e.clientY, 'local');
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('click', handleClick);
    document.addEventListener('mouseleave', handleMouseLeave);

    const handleResize = () => {
      const next = getViewportSize();
      if (!next.w || !next.h) return;
      width = next.w;
      height = next.h;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);

      const nextPreset = selectPresetForViewport(width, height);
      if (nextPreset.key !== activePreset.key) {
        loadPreset(nextPreset, false);
        return;
      }

      if (initMetrics && portraitMesh && eyeMesh) {
        currentMetrics = computeWorldMetrics(width, height, activePreset);
        const sx = currentMetrics.worldW / initMetrics.worldW;
        const sy = currentMetrics.worldH / initMetrics.worldH;
        const posOffsetX = currentMetrics.offsetX - initMetrics.offsetX * sx;
        portraitMesh.scale.set(sx, sy, 1);
        eyeMesh.scale.set(sx, sy, 1);
        portraitMesh.position.x = posOffsetX;
        eyeMesh.position.x = posOffsetX;

        const newSize = computePointSize(currentMetrics, activePreset, renderer.getPixelRatio());
        if (portraitMat) portraitMat.uniforms.uPointSize.value = newSize;
        if (eyeMat) eyeMat.uniforms.uPointSize.value = activePreset.key === 'portrait' ? newSize * 1.28 : newSize * 1.42;
      }
    };

    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    if (resizeObserver) resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', handleResize);

    // 4. Animation Loop
    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const sec = now * 0.001;

      if (portraitMat && eyeMat && eyeData) {
        const progress = Math.min(1.0, (now - startTime) / 3400);
        portraitMat.uniforms.uProgress.value = progress;
        eyeMat.uniforms.uProgress.value = progress;
        portraitMat.uniforms.uTime.value = sec;

        // Smooth cursor tracking & velocity-driven dot separation
        smoothMouseWorld.lerp(mouseWorld, 0.28);
        const frameDelta = smoothMouseWorld.distanceTo(prevMouseWorld);
        prevMouseWorld.copy(smoothMouseWorld);

        const isMovingRecently = hasMouseMoved && now - lastMoveTime < 260;
        const targetActive = isMovingRecently ? 1.0 : 0.0;
        mouseActive += (targetActive - mouseActive) * (isMovingRecently ? 0.24 : 0.08);
        mouseSpeed += (Math.min(35.0, frameDelta * 2.4) - mouseSpeed) * 0.18;

        // Convert world coordinates to local unscaled mesh space so separation matches scaled bounds
        const invScaleX = portraitMesh && portraitMesh.scale.x ? 1.0 / portraitMesh.scale.x : 1.0;
        const invScaleY = portraitMesh && portraitMesh.scale.y ? 1.0 / portraitMesh.scale.y : 1.0;
        const meshPosX = portraitMesh ? portraitMesh.position.x : 0.0;
        portraitMat.uniforms.uMouse.value.set(
          (smoothMouseWorld.x - meshPosX) * invScaleX,
          smoothMouseWorld.y * invScaleY
        );
        portraitMat.uniforms.uMouseActive.value = mouseActive;
        portraitMat.uniforms.uMouseSpeed.value = mouseSpeed;

        if (rippleStartTime > 0) {
          const rTime = (now - rippleStartTime) / 1000;
          portraitMat.uniforms.uRippleTime.value = rTime < 1.2 ? rTime : -1.0;
          portraitMat.uniforms.uRippleCenter.value.set(
            (rippleCenter.x - meshPosX) * invScaleX,
            rippleCenter.y * invScaleY
          );
        }

        // Double-click (local part) & Triple-click (full artwork) smooth color bloom & return
        const isFullMode = bloomMode === 'full';
        const maxBloomRadius = isFullMode ? 1280.0 : (activePreset.key === 'portrait' ? 140.0 : 210.0);
        const bloomFeather = isFullMode ? 220.0 : (activePreset.key === 'portrait' ? 75.0 : 105.0);
        const bloomInDur = isFullMode ? 1.55 : 1.3;
        const bloomHoldEnd = isFullMode ? 4.15 : 2.6;
        const bloomOutDur = isFullMode ? 1.95 : 1.6;
        const bloomTotal = bloomHoldEnd + bloomOutDur;

        let fullColorVal = 0.0;
        let fullColorWave = 0.0;
        if (fullColorStartTime > 0) {
          const fcElapsed = (now - fullColorStartTime) / 1000;
          if (fcElapsed >= 0 && fcElapsed < bloomTotal) {
            if (fcElapsed < bloomInDur) {
              const wt = fcElapsed / bloomInDur;
              const easeIn = 0.5 - 0.5 * Math.cos(wt * Math.PI);
              fullColorWave = bloomFromWave + easeIn * (maxBloomRadius - bloomFromWave);
              const valCurve = isFullMode ? Math.sin(Math.min(1.0, wt * 1.45) * Math.PI * 0.5) : easeIn;
              fullColorVal = bloomFromVal + (1.0 - bloomFromVal) * valCurve;
            } else if (fcElapsed < bloomHoldEnd) {
              fullColorWave = maxBloomRadius;
              fullColorVal = 1.0;
            } else {
              const ft = (fcElapsed - bloomHoldEnd) / bloomOutDur;
              const easeOut = 0.5 + 0.5 * Math.cos(ft * Math.PI);
              fullColorWave = maxBloomRadius * (0.28 + 0.72 * easeOut);
              fullColorVal = easeOut;
            }
          } else {
            fullColorStartTime = -10000;
            bloomFromVal = 0.0;
            bloomFromWave = 20.0;
          }
        }
        currentBloomVal = fullColorVal;
        currentBloomWave = fullColorWave;
        portraitMat.uniforms.uFullColor.value = fullColorVal;
        portraitMat.uniforms.uFullColorWave.value = fullColorWave;
        portraitMat.uniforms.uFullColorFeather.value = bloomFeather;
        portraitMat.uniforms.uFullColorCenter.value.copy(fullColorCenter);

        const microX = Math.sin(sec * 2.3) * 0.008 + Math.sin(sec * 5.7) * 0.004;
        const microY = Math.cos(sec * 1.9) * 0.006;

        if (!hasMouseMoved && progress >= 1.0) {
          const idleDrift = Math.sin(sec * 0.65) * 0.10;
          targetLeftNorm.set(idleDrift, Math.sin(sec * 0.4) * 0.035);
          targetRightNorm.set(idleDrift, Math.sin(sec * 0.4) * 0.035);
        }

        currentLeftNorm.x += (targetLeftNorm.x + microX - currentLeftNorm.x) * 0.22;
        currentLeftNorm.y += (targetLeftNorm.y + microY - currentLeftNorm.y) * 0.22;

        currentRightNorm.x += (targetRightNorm.x + microX - currentRightNorm.x) * 0.22;
        currentRightNorm.y += (targetRightNorm.y + microY - currentRightNorm.y) * 0.22;

        // Asymmetrical Human Blink Timeline
        let blink = 0.0;
        if (progress > 0.85) {
          if (blinkState === 'idle' && now >= nextBlinkAt) {
            blinkState = 'closing';
            blinkPhaseStart = now;
          }
          if (blinkState === 'closing') {
            const t = (now - blinkPhaseStart) / 68;
            if (t >= 1.0) {
              blink = 1.0;
              blinkState = 'hold';
              blinkPhaseStart = now;
            } else {
              blink = t * t;
            }
          } else if (blinkState === 'hold') {
            blink = 1.0;
            if (now - blinkPhaseStart >= 28) {
              blinkState = 'opening';
              blinkPhaseStart = now;
            }
          } else if (blinkState === 'opening') {
            const t = (now - blinkPhaseStart) / 145;
            if (t >= 1.0) {
              blink = 0.0;
              blinkState = 'idle';
              if (doubleBlinkQueued) {
                doubleBlinkQueued = false;
                nextBlinkAt = now + 220;
              } else {
                doubleBlinkQueued = Math.random() < 0.22;
                nextBlinkAt = now + (doubleBlinkQueued ? 200 : 3200 + Math.random() * 2800);
              }
            } else {
              blink = 1.0 - Math.pow(t, 0.75);
            }
          }
        }

        const { leftEye, rightEye } = activePreset;
        const blinkDip = blink * 2.5;

        const leftGaze = {
          x: leftEye.cx + currentLeftNorm.x * leftEye.maxDx,
          y: leftEye.cy - currentLeftNorm.y * leftEye.maxDy + blinkDip
        };
        const rightGaze = {
          x: rightEye.cx + currentRightNorm.x * rightEye.maxDx,
          y: rightEye.cy - currentRightNorm.y * rightEye.maxDy + blinkDip
        };

        const eyeRadius = 120.0;
        const lEyeDist = currentMetrics
          ? Math.hypot(smoothMouseWorld.x - currentMetrics.leftEyeWorld.x, smoothMouseWorld.y - currentMetrics.leftEyeWorld.y)
          : 9999;
        const rEyeDist = currentMetrics
          ? Math.hypot(smoothMouseWorld.x - currentMetrics.rightEyeWorld.x, smoothMouseWorld.y - currentMetrics.rightEyeWorld.y)
          : 9999;

        const smoothStep = (e0, e1, v) => {
          const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
          return t * t * (3 - 2 * t);
        };
        const lWaveDist = currentMetrics
          ? Math.hypot(
              (currentMetrics.leftEyeWorld.x - meshPosX) * invScaleX - fullColorCenter.x,
              currentMetrics.leftEyeWorld.y * invScaleY - fullColorCenter.y
            )
          : 9999;
        const rWaveDist = currentMetrics
          ? Math.hypot(
              (currentMetrics.rightEyeWorld.x - meshPosX) * invScaleX - fullColorCenter.x,
              currentMetrics.rightEyeWorld.y * invScaleY - fullColorCenter.y
            )
          : 9999;

        const bloomEdge0 = Math.max(0.0, fullColorWave - bloomFeather);
        const bloomEdge1 = Math.max(0.001, fullColorWave + bloomFeather * 0.4);
        const lEyeFull = fullColorVal * (1.0 - smoothStep(bloomEdge0, bloomEdge1, lWaveDist));
        const rEyeFull = fullColorVal * (1.0 - smoothStep(bloomEdge0, bloomEdge1, rWaveDist));

        const leftColorMix = Math.max(
          lEyeFull,
          mouseActive * Math.max(0.0, Math.min(1.0, 1.0 - lEyeDist / eyeRadius))
        );
        const rightColorMix = Math.max(
          rEyeFull,
          mouseActive * Math.max(0.0, Math.min(1.0, 1.0 - rEyeDist / eyeRadius))
        );

        updateEyeColors(
          eyeData,
          leftGaze,
          rightGaze,
          blink,
          leftEye,
          rightEye,
          leftColorMix,
          rightColorMix
        );
        eyeMesh.geometry.attributes.aColor.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('click', handleClick);
      document.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', handleResize);
      if (resizeObserver) resizeObserver.disconnect();
      disposeMeshes();
      renderer.dispose();
    };
  }, []);

  return <div ref={containerRef} className="fixed inset-0 w-full h-full overflow-hidden bg-black" />;
};

export default ParticleCanvas;
