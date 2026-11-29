import React, { useState, useCallback } from 'react';
import ParticleCanvas from './components/ParticleCanvas';
import HeroHeader from './components/HeroHeader';
import Controls from './components/Controls';
import WishesModal from './components/WishesModal';
import AudioPlayer from './components/AudioPlayer';
import confetti from 'canvas-confetti';
import { Heart } from 'lucide-react';

export default function App() {
  const [activeShape, setActiveShape] = useState('photo'); // 'photo' | 'text' | 'heart' | 'disperse'
  const [particleSize, setParticleSize] = useState(2.2);
  const [isAutoRotating, setIsAutoRotating] = useState(false);
  const [customImageUrl, setCustomImageUrl] = useState('/couple.jpg');
  const [isWishesOpen, setIsWishesOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [hasCelebrated, setHasCelebrated] = useState(false);

  const handleAssembled = useCallback(() => {
    if (!hasCelebrated) {
      setHasCelebrated(true);
      confetti({
        particleCount: 60,
        spread: 90,
        origin: { y: 0.7 },
        colors: ['#ff4d79', '#fbbf24', '#ffffff', '#f43f5e']
      });
    }
  }, [hasCelebrated]);

  const handleTriggerFlyIn = () => {
    // Briefly explode, then re-assemble
    setActiveShape('disperse');
    setTimeout(() => {
      setActiveShape('photo');
    }, 600);
  };

  return (
    <div className="relative w-screen h-screen bg-[#02040a] overflow-hidden select-none">
      {/* Subtle Background Glow Spheres */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-pink-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-[140px] pointer-events-none" />

      {/* Top Header */}
      <HeroHeader
        onOpenWishes={() => setIsWishesOpen(true)}
        isMuted={isMuted}
        onToggleMute={() => setIsMuted(!isMuted)}
      />

      {/* 3D WebGL Particle Canvas */}
      <div className="w-full h-full">
        <ParticleCanvas
          activeShape={activeShape}
          particleSize={particleSize}
          isAutoRotating={isAutoRotating}
          customImageUrl={customImageUrl}
          onAssembled={handleAssembled}
        />
      </div>

      {/* Floating Interactive Guide Pill */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
        <div className="px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/10 backdrop-blur-md text-[11px] text-gray-300 shadow-xl flex items-center gap-2">
          <Heart className="w-3 h-3 text-pink-400 fill-pink-500/50 animate-pulse" />
          <span>Move cursor or touch screen to interact with dots in 3D</span>
        </div>
      </div>

      {/* Bottom Controls Dock */}
      <Controls
        activeShape={activeShape}
        setActiveShape={setActiveShape}
        particleSize={particleSize}
        setParticleSize={setParticleSize}
        isAutoRotating={isAutoRotating}
        setIsAutoRotating={setIsAutoRotating}
        onImageUploaded={(url) => setCustomImageUrl(url)}
        onTriggerFlyIn={handleTriggerFlyIn}
      />

      {/* Love Wishes Modal (MERN Stack) */}
      <WishesModal
        isOpen={isWishesOpen}
        onClose={() => setIsWishesOpen(false)}
      />

      {/* Audio Engine */}
      <AudioPlayer isMuted={isMuted} />
    </div>
  );
}
