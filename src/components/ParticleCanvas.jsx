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
  gradient.addColorStop(0.4, 'rgba(255, 255, 255, 0.95)');
  gradient.addColorStop(0.85, 'rgba(255, 255, 255, 0.4)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export default function ParticleCanvas({
  activeShape, // 'photo' | 'text' | 'heart' | 'disperse'
  particleSize,
  isAutoRotating,
  customImageUrl,
  onProgress,
  onAssembled
}) {
  const containerRef = useRef(null);
  const stateRef = useRef({
    scene: null,
    camera: null,
    renderer: null,
    points: null,
    geometry: null,
    material: null,
    currentPos: null,
    targetPos: null,
    photoPos: null,
    textPos: null,
    heartPos: null,
    scatterPos: null,
    colors: null,
    photoColors: null,
    textColors: null,
    heartColors: null,
    velocities: null,
    originalTargets: null,
    mouse: new THREE.Vector2(9999, 9999),
    targetRotation: new THREE.Vector2(0, 0),
    currentRotation: new THREE.Vector2(0, 0),
    mouseWorldPos: new THREE.Vector3(9999, 9999, 0),
    isHovered: false,
    pointCount: 0,
    aspect: 1,
    time: 0,
    animationProgress: 0,
    isTransitioning: true
  });

  const [loading, setLoading] = useState(true);

  // Initialize Three.js Scene and Load Image
  const initEngine = useCallback((imageUrl) => {
    if (!containerRef.current) return;
    setLoading(true);

    const container = containerRef.current;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 1, 5000);
    camera.position.set(0, 0, 520);

    // 2. Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Clear previous canvas
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    container.appendChild(renderer.domElement);

    // 3. Load Image
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.src = imageUrl || '/couple.jpg';

    img.onload = () => {
      // High sample resolution for crisp face details: 260px width
      const sampleData = sampleImagePixels(img, 260, 1);
      const count = sampleData.count;

      // Secondary target positions: "Ashis & Kirti" Text & 3D Heart
      const textPos = sampleTextPixels(count, 'Ashis & Kirti');
      const heartPos = sampleHeartPixels(count);

      // Colors for text/heart: Glowing romantic gradient (pink / gold / coral)
      const textColors = new Float32Array(count * 3);
      const heartColors = new Float32Array(count * 3);

      for (let i = 0; i < count; i++) {
        // Text colors: gold/champagne & rose gold
        const ratio = (i % 200) / 200;
        textColors[i * 3] = 1.0;
        textColors[i * 3 + 1] = 0.75 + ratio * 0.2;
        textColors[i * 3 + 2] = 0.4 + ratio * 0.4;

        // Heart colors: vibrant ruby / crimson & neon pink
        heartColors[i * 3] = 1.0;
        heartColors[i * 3 + 1] = 0.2 + (i % 50) / 100;
        heartColors[i * 3 + 2] = 0.45 + (i % 80) / 160;
      }

      // Geometry setup
      const geometry = new THREE.BufferGeometry();
      const currentPos = new Float32Array(sampleData.positions); // Start at scatter positions
      const colors = new Float32Array(sampleData.originalColors);
      const velocities = new Float32Array(count * 3); // For interactive physics spring dynamics

      geometry.setAttribute('position', new THREE.BufferAttribute(currentPos, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      // Material
      const circleTexture = createCircleTexture();
      const material = new THREE.PointsMaterial({
        size: particleSize || 2.4,
        vertexColors: true,
        map: circleTexture,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      const points = new THREE.Points(geometry, material);
      scene.add(points);

      // Save state references
      stateRef.current = {
        scene,
        camera,
        renderer,
        points,
        geometry,
        material,
        currentPos,
        targetPos: new Float32Array(sampleData.targetPositions), // Default target: photo
        originalTargets: new Float32Array(sampleData.targetPositions),
        photoPos: new Float32Array(sampleData.targetPositions),
        textPos,
        heartPos,
        scatterPos: new Float32Array(sampleData.positions),
        colors,
        photoColors: new Float32Array(sampleData.originalColors),
        textColors,
        heartColors,
        velocities,
        mouse: new THREE.Vector2(9999, 9999),
        targetRotation: new THREE.Vector2(0, 0),
        currentRotation: new THREE.Vector2(0, 0),
        mouseWorldPos: new THREE.Vector3(9999, 9999, 0),
        isHovered: false,
        pointCount: count,
        aspect: width / height,
        time: 0,
        animationProgress: 0,
        isTransitioning: true
      };

      setLoading(false);
      if (onProgress) onProgress(100);
    };

    img.onerror = () => {
      console.error('Failed to load image at', imageUrl);
      setLoading(false);
    };
  }, [particleSize, onProgress]);

  // Handle shape switching ('photo' | 'text' | 'heart' | 'disperse')
  useEffect(() => {
    const s = stateRef.current;
    if (!s.points || !s.geometry) return;

    let targetArray;
    let targetColorArray;

    switch (activeShape) {
      case 'text':
        targetArray = s.textPos;
        targetColorArray = s.textColors;
        break;
      case 'heart':
        targetArray = s.heartPos;
        targetColorArray = s.heartColors;
        break;
      case 'disperse':
        targetArray = s.scatterPos;
        targetColorArray = s.photoColors;
        break;
      case 'photo':
      default:
        targetArray = s.photoPos;
        targetColorArray = s.photoColors;
        break;
    }

    if (targetArray) {
      s.targetPos.set(targetArray);
      s.originalTargets.set(targetArray);
      s.isTransitioning = true;
      s.animationProgress = 0;
    }
  }, [activeShape]);

  // Update particle size dynamically
  useEffect(() => {
    if (stateRef.current.material) {
      stateRef.current.material.size = particleSize;
    }
  }, [particleSize]);

  // Initial mount & custom image change
  useEffect(() => {
    initEngine(customImageUrl || '/couple.jpg');

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth || window.innerWidth;
      const h = containerRef.current.clientHeight || window.innerHeight;
      const s = stateRef.current;
      if (s.camera && s.renderer) {
        s.camera.aspect = w / h;
        s.camera.updateProjectionMatrix();
        s.renderer.setSize(w, h);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [customImageUrl, initEngine]);

  // Mouse & Touch Tracking
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      const s = stateRef.current;
      s.mouse.set(x, y);
      s.isHovered = true;

      // 3D Parallax tilt
      s.targetRotation.x = y * 0.28;
      s.targetRotation.y = x * 0.38;

      // Project mouse into 3D world space at z = 0
      if (s.camera) {
        const vector = new THREE.Vector3(x, y, 0.5);
        vector.unproject(s.camera);
        const dir = vector.sub(s.camera.position).normalize();
        const distance = -s.camera.position.z / dir.z;
        const pos = s.camera.position.clone().add(dir.multiplyScalar(distance));
        s.mouseWorldPos.copy(pos);
      }
    };

    const handlePointerLeave = () => {
      const s = stateRef.current;
      s.isHovered = false;
      s.mouseWorldPos.set(9999, 9999, 0);
      s.targetRotation.set(0, 0);
    };

    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  // Main 60FPS WebGL Render Loop with GPU spring physics & flight interpolation
  useEffect(() => {
    let animId;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const s = stateRef.current;
      if (!s.points || !s.geometry) return;

      s.time += 0.015;

      // Smooth camera / mesh rotation
      if (isAutoRotating) {
        s.points.rotation.y += 0.003;
        s.points.rotation.x = Math.sin(s.time * 0.5) * 0.05;
      } else {
        s.currentRotation.x += (s.targetRotation.x - s.currentRotation.x) * 0.08;
        s.currentRotation.y += (s.targetRotation.y - s.currentRotation.y) * 0.08;
        s.points.rotation.x = s.currentRotation.x;
        s.points.rotation.y = s.currentRotation.y;
      }

      const posAttr = s.geometry.attributes.position;
      const colorAttr = s.geometry.attributes.color;
      const posArray = posAttr.array;
      const colorArray = colorAttr.array;
      const targetPos = s.targetPos;
      const origTarget = s.originalTargets;
      const velocities = s.velocities;
      const mousePos = s.mouseWorldPos;

      const repulsionRadius = 65; // Radius of interactive mouse wave
      const repulsionStrength = 22;
      const springFactor = 0.08;
      const damping = 0.86;
      const easeSpeed = s.isTransitioning ? 0.045 : 0.07;

      let maxDistFromTarget = 0;

      // Color target selection
      let targetColor;
      if (activeShape === 'text') targetColor = s.textColors;
      else if (activeShape === 'heart') targetColor = s.heartColors;
      else targetColor = s.photoColors;

      for (let i = 0; i < s.pointCount; i++) {
        const i3 = i * 3;

        // Current particle position
        let px = posArray[i3];
        let py = posArray[i3 + 1];
        let pz = posArray[i3 + 2];

        // Base target position
        let tx = targetPos[i3];
        let ty = targetPos[i3 + 1];
        let tz = targetPos[i3 + 2];

        // Add subtle living breath motion when assembled in photo mode
        if (activeShape === 'photo' && !s.isTransitioning) {
          tz += Math.sin(s.time * 1.5 + px * 0.02 + py * 0.02) * 2.2;
        } else if (activeShape === 'heart') {
          // Heart pulse
          const pulse = Math.sin(s.time * 4) * 0.08;
          tx *= 1 + pulse;
          ty *= 1 + pulse;
          tz *= 1 + pulse;
        }

        // --- Mouse / Touch Repulsion Physics ---
        const dx = px - mousePos.x;
        const dy = py - mousePos.y;
        const distSq = dx * dx + dy * dy;

        if (distSq < repulsionRadius * repulsionRadius && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const force = (1.0 - dist / repulsionRadius) * repulsionStrength;
          velocities[i3] += (dx / dist) * force;
          velocities[i3 + 1] += (dy / dist) * force;
          velocities[i3 + 2] += (Math.random() - 0.5) * force * 1.5;
        }

        // Apply velocity with damping
        velocities[i3] *= damping;
        velocities[i3 + 1] *= damping;
        velocities[i3 + 2] *= damping;

        // Spring toward target + fly-in easing
        px += (tx - px) * easeSpeed + velocities[i3];
        py += (ty - py) * easeSpeed + velocities[i3 + 1];
        pz += (tz - pz) * easeSpeed + velocities[i3 + 2];

        posArray[i3] = px;
        posArray[i3 + 1] = py;
        posArray[i3 + 2] = pz;

        // Color interpolation
        if (targetColor) {
          colorArray[i3] += (targetColor[i3] - colorArray[i3]) * 0.05;
          colorArray[i3 + 1] += (targetColor[i3 + 1] - colorArray[i3 + 1]) * 0.05;
          colorArray[i3 + 2] += (targetColor[i3 + 2] - colorArray[i3 + 2]) * 0.05;
        }

        const dToTarget = Math.abs(tx - px) + Math.abs(ty - py);
        if (dToTarget > maxDistFromTarget) maxDistFromTarget = dToTarget;
      }

      posAttr.needsUpdate = true;
      if (colorAttr) colorAttr.needsUpdate = true;

      // Check if arrival is complete
      if (s.isTransitioning && maxDistFromTarget < 2.5) {
        s.isTransitioning = false;
        if (onAssembled) onAssembled();
      }

      s.renderer.render(s.scene, s.camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      if (stateRef.current.renderer) {
        stateRef.current.renderer.dispose();
      }
    };
  }, [isAutoRotating, activeShape, onAssembled]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-20">
          <div className="relative w-20 h-20 mb-4">
            <div className="absolute inset-0 rounded-full border-2 border-pink-500/20 animate-ping"></div>
            <div className="absolute inset-0 rounded-full border-t-2 border-pink-500 animate-spin"></div>
            <div className="absolute inset-3 rounded-full border-r-2 border-amber-400 animate-spin" style={{ animationDirection: 'reverse' }}></div>
          </div>
          <p className="font-cinzel text-lg tracking-widest text-pink-400 animate-pulse">
            CALIBRATING 3D DOTS MATRIX...
          </p>
          <p className="text-xs text-gray-400 mt-2 font-mono">
            Extracting 50,000+ points for Ashis & Kirti
          </p>
        </div>
      )}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
    </div>
  );
}
