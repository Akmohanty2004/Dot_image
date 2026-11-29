import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { sampleImagePixels, sampleTextPixels, sampleHeartPixels } from '../utils/imageSampler';

// Generates smooth circular point texture with soft radial falloff
function createCircleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.35, 'rgba(255, 255, 255, 0.95)');
  gradient.addColorStop(0.8, 'rgba(255, 255, 255, 0.45)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export default function ParticleCanvas({
  imageUrl,
  activeShape = 'photo', // 'photo' | 'text' | 'heart' | 'disperse'
  particleSize = 2.4,
  isAutoRotating = false,
  onAssembled
}) {
  const containerRef = useRef(null);
  const [loading, setLoading] = useState(true);

  const engineRef = useRef({
    scene: null,
    camera: null,
    renderer: null,
    points: null,
    geometry: null,
    material: null,
    currentPos: null,
    targetPos: null,
    targetColors: null,
    velocities: null,
    textPos: null,
    textColors: null,
    heartPos: null,
    heartColors: null,
    scatterPos: null,
    mouse: new THREE.Vector2(9999, 9999),
    targetRotation: new THREE.Vector2(0, 0),
    currentRotation: new THREE.Vector2(0, 0),
    mouseWorldPos: new THREE.Vector3(9999, 9999, 0),
    pointCount: 0,
    time: 0,
    isTransitioning: true,
    initialized: false
  });

  // 1. Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 1, 4000);
    camera.position.set(0, 0, 520);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    container.appendChild(renderer.domElement);

    const circleTexture = createCircleTexture();
    const material = new THREE.PointsMaterial({
      size: particleSize,
      vertexColors: true,
      map: circleTexture,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    engineRef.current.scene = scene;
    engineRef.current.camera = camera;
    engineRef.current.renderer = renderer;
    engineRef.current.material = material;

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth || window.innerWidth;
      const h = containerRef.current.clientHeight || window.innerHeight;
      const eng = engineRef.current;
      if (eng.camera && eng.renderer) {
        eng.camera.aspect = w / h;
        eng.camera.updateProjectionMatrix();
        eng.renderer.setSize(w, h);
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  // 2. Load and morph to current imageUrl
  const loadNewImage = useCallback((url) => {
    setLoading(true);
    const isMobile = window.innerWidth < 640;
    const TARGET_POINTS = isMobile ? 42000 : 54000;

    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.src = url;

    img.onload = () => {
      const eng = engineRef.current;
      if (!eng.scene) return;

      const sample = sampleImagePixels(img, TARGET_POINTS, isMobile);
      const count = sample.count;

      // Text & Heart coordinates
      const textPos = sampleTextPixels(count, isMobile);
      const heartPos = sampleHeartPixels(count, isMobile);

      const textColors = new Float32Array(count * 3);
      const heartColors = new Float32Array(count * 3);

      for (let i = 0; i < count; i++) {
        const ratio = (i % 200) / 200;
        textColors[i * 3] = 1.0;
        textColors[i * 3 + 1] = 0.78 + ratio * 0.18;
        textColors[i * 3 + 2] = 0.45 + ratio * 0.35;

        heartColors[i * 3] = 1.0;
        heartColors[i * 3 + 1] = 0.15 + (i % 60) / 100;
        heartColors[i * 3 + 2] = 0.4 + (i % 80) / 160;
      }

      if (!eng.initialized || !eng.points || eng.pointCount !== count) {
        // Initial setup or different point count
        if (eng.points) eng.scene.remove(eng.points);

        const geometry = new THREE.BufferGeometry();
        const initialPositions = new Float32Array(sample.positions);
        const initialColors = new Float32Array(sample.colors);
        const velocities = new Float32Array(count * 3);

        geometry.setAttribute('position', new THREE.BufferAttribute(initialPositions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(initialColors, 3));

        const points = new THREE.Points(geometry, eng.material);
        eng.scene.add(points);

        eng.points = points;
        eng.geometry = geometry;
        eng.currentPos = initialPositions;
        eng.targetPos = new Float32Array(sample.targetPositions);
        eng.targetColors = new Float32Array(sample.colors);
        eng.scatterPos = new Float32Array(sample.positions);
        eng.velocities = velocities;
        eng.pointCount = count;
        eng.textPos = textPos;
        eng.textColors = textColors;
        eng.heartPos = heartPos;
        eng.heartColors = heartColors;
        eng.initialized = true;
      } else {
        // Smooth morphing to new photo!
        eng.targetPos = new Float32Array(sample.targetPositions);
        eng.targetColors = new Float32Array(sample.colors);
        eng.textPos = textPos;
        eng.textColors = textColors;
        eng.heartPos = heartPos;
        eng.heartColors = heartColors;

        // Give existing particles an energetic transition wave
        for (let i = 0; i < count; i++) {
          const i3 = i * 3;
          eng.velocities[i3] += (Math.random() - 0.5) * 8;
          eng.velocities[i3 + 1] += (Math.random() - 0.5) * 8;
          eng.velocities[i3 + 2] += (Math.random() - 0.5) * 12;
        }
      }

      eng.isTransitioning = true;
      setLoading(false);
    };

    img.onerror = () => {
      console.error('Error loading image', url);
      setLoading(false);
    };
  }, []);

  // Trigger loading when imageUrl changes
  useEffect(() => {
    if (imageUrl) {
      loadNewImage(imageUrl);
    }
  }, [imageUrl, loadNewImage]);

  // Adjust particle size
  useEffect(() => {
    if (engineRef.current.material) {
      engineRef.current.material.size = particleSize;
    }
  }, [particleSize]);

  // Mouse / Touch Interactivity
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      const eng = engineRef.current;
      eng.mouse.set(x, y);

      // 3D Parallax tilt
      eng.targetRotation.x = y * 0.25;
      eng.targetRotation.y = x * 0.35;

      if (eng.camera) {
        const vector = new THREE.Vector3(x, y, 0.5);
        vector.unproject(eng.camera);
        const dir = vector.sub(eng.camera.position).normalize();
        const distance = -eng.camera.position.z / dir.z;
        const pos = eng.camera.position.clone().add(dir.multiplyScalar(distance));
        eng.mouseWorldPos.copy(pos);
      }
    };

    const handlePointerLeave = () => {
      const eng = engineRef.current;
      eng.mouseWorldPos.set(9999, 9999, 0);
      eng.targetRotation.set(0, 0);
    };

    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  // Render & Animation Loop (60 FPS)
  useEffect(() => {
    let animId;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const eng = engineRef.current;
      if (!eng.points || !eng.geometry) return;

      eng.time += 0.015;

      // 3D Rotation
      if (isAutoRotating) {
        eng.points.rotation.y += 0.003;
        eng.points.rotation.x = Math.sin(eng.time * 0.5) * 0.04;
      } else {
        eng.currentRotation.x += (eng.targetRotation.x - eng.currentRotation.x) * 0.08;
        eng.currentRotation.y += (eng.targetRotation.y - eng.currentRotation.y) * 0.08;
        eng.points.rotation.x = eng.currentRotation.x;
        eng.points.rotation.y = eng.currentRotation.y;
      }

      const posAttr = eng.geometry.attributes.position;
      const colorAttr = eng.geometry.attributes.color;
      const posArray = posAttr.array;
      const colorArray = colorAttr.array;
      const velocities = eng.velocities;
      const mousePos = eng.mouseWorldPos;

      // Determine active target buffer
      let targetPosBuffer = eng.targetPos;
      let targetColorBuffer = eng.targetColors;

      if (activeShape === 'text' && eng.textPos) {
        targetPosBuffer = eng.textPos;
        targetColorBuffer = eng.textColors;
      } else if (activeShape === 'heart' && eng.heartPos) {
        targetPosBuffer = eng.heartPos;
        targetColorBuffer = eng.heartColors;
      } else if (activeShape === 'disperse' && eng.scatterPos) {
        targetPosBuffer = eng.scatterPos;
      }

      if (!targetPosBuffer) return;

      const repulsionRadius = 60;
      const repulsionStrength = 20;
      const damping = 0.86;
      const easeSpeed = eng.isTransitioning ? 0.048 : 0.07;
      let maxDelta = 0;

      for (let i = 0; i < eng.pointCount; i++) {
        const i3 = i * 3;

        let px = posArray[i3];
        let py = posArray[i3 + 1];
        let pz = posArray[i3 + 2];

        let tx = targetPosBuffer[i3];
        let ty = targetPosBuffer[i3 + 1];
        let tz = targetPosBuffer[i3 + 2];

        // Living breath effect
        if (activeShape === 'photo' && !eng.isTransitioning) {
          tz += Math.sin(eng.time * 1.8 + px * 0.02 + py * 0.02) * 1.8;
        } else if (activeShape === 'heart') {
          const pulse = Math.sin(eng.time * 4) * 0.08;
          tx *= 1 + pulse;
          ty *= 1 + pulse;
          tz *= 1 + pulse;
        }

        // Mouse repulsion
        const dx = px - mousePos.x;
        const dy = py - mousePos.y;
        const distSq = dx * dx + dy * dy;

        if (distSq < repulsionRadius * repulsionRadius && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const force = (1.0 - dist / repulsionRadius) * repulsionStrength;
          velocities[i3] += (dx / dist) * force;
          velocities[i3 + 1] += (dy / dist) * force;
          velocities[i3 + 2] += (Math.random() - 0.5) * force * 1.4;
        }

        velocities[i3] *= damping;
        velocities[i3 + 1] *= damping;
        velocities[i3 + 2] *= damping;

        px += (tx - px) * easeSpeed + velocities[i3];
        py += (ty - py) * easeSpeed + velocities[i3 + 1];
        pz += (tz - pz) * easeSpeed + velocities[i3 + 2];

        posArray[i3] = px;
        posArray[i3 + 1] = py;
        posArray[i3 + 2] = pz;

        // Color transition
        if (targetColorBuffer) {
          colorArray[i3] += (targetColorBuffer[i3] - colorArray[i3]) * 0.06;
          colorArray[i3 + 1] += (targetColorBuffer[i3 + 1] - colorArray[i3 + 1]) * 0.06;
          colorArray[i3 + 2] += (targetColorBuffer[i3 + 2] - colorArray[i3 + 2]) * 0.06;
        }

        const delta = Math.abs(tx - px) + Math.abs(ty - py);
        if (delta > maxDelta) maxDelta = delta;
      }

      posAttr.needsUpdate = true;
      if (colorAttr) colorAttr.needsUpdate = true;

      if (eng.isTransitioning && maxDelta < 3.0) {
        eng.isTransitioning = false;
        if (onAssembled) onAssembled();
      }

      eng.renderer.render(eng.scene, eng.camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [isAutoRotating, activeShape, onAssembled]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 z-20 backdrop-blur-sm pointer-events-none">
          <div className="relative w-16 h-16 mb-3">
            <div className="absolute inset-0 rounded-full border-2 border-pink-500/20 animate-ping"></div>
            <div className="absolute inset-0 rounded-full border-t-2 border-pink-500 animate-spin"></div>
            <div className="absolute inset-2 rounded-full border-r-2 border-amber-400 animate-spin" style={{ animationDirection: 'reverse' }}></div>
          </div>
          <p className="font-cinzel text-sm tracking-widest text-pink-300 animate-pulse">
            TRANSMUTING 3D DOTS...
          </p>
        </div>
      )}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
    </div>
  );
}
