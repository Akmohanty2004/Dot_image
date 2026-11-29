import React, { useState, useEffect, useCallback, useRef } from 'react';
import ParticleCanvas from './components/ParticleCanvas';
import StoryHeader from './components/StoryHeader';
import StoryControls from './components/StoryControls';
import WishesModal from './components/WishesModal';
import AudioPlayer from './components/AudioPlayer';
import { STORY_DATA } from './data/storyData';
import confetti from 'canvas-confetti';
import { Sparkles, Heart } from 'lucide-react';

const SLIDE_DURATION = 7000; // 7 seconds per slide in autoplay

export default function App() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [activeShape, setActiveShape] = useState('photo'); // 'photo' | 'text' | 'heart' | 'disperse'
  const [particleSize, setParticleSize] = useState(2.3);
  const [isAutoRotating, setIsAutoRotating] = useState(false);
  const [showOriginalPhoto, setShowOriginalPhoto] = useState(false);
  const [isWishesOpen, setIsWishesOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [customImage, setCustomImage] = useState(null);

  const currentSlide = STORY_DATA[currentIndex];
  const activeImage = customImage || currentSlide.image;

  // Touch swipe handling for mobile
  const touchStartRef = useRef(0);

  // Autoplay timer with progress bar
  useEffect(() => {
    if (!isPlaying) {
      setProgress(0);
      return;
    }

    const intervalTime = 50; // Update progress every 50ms
    const step = (intervalTime / SLIDE_DURATION) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          // Advance to next slide
          setCurrentIndex((idx) => {
            const nextIdx = (idx + 1) % STORY_DATA.length;
            // Celebrate on finale
            if (nextIdx === STORY_DATA.length - 1) {
              confetti({
                particleCount: 80,
                spread: 100,
                origin: { y: 0.6 },
                colors: ['#ff4d79', '#fbbf24', '#ffffff', '#e11d48']
              });
            }
            return nextIdx;
          });
          return 0;
        }
        return prev + step;
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, [isPlaying, currentIndex]);

  const handleNext = useCallback(() => {
    setProgress(0);
    setCurrentIndex((prev) => (prev + 1) % STORY_DATA.length);
  }, []);

  const handlePrev = useCallback(() => {
    setProgress(0);
    setCurrentIndex((prev) => (prev - 1 + STORY_DATA.length) % STORY_DATA.length);
  }, []);

  const handleSelectSlide = (idx) => {
    setProgress(0);
    setCurrentIndex(idx);
    setCustomImage(null);
    if (idx === STORY_DATA.length - 1) {
      confetti({
        particleCount: 60,
        spread: 90,
        origin: { y: 0.6 },
        colors: ['#ff4d79', '#fbbf24', '#ffffff', '#f43f5e']
      });
    }
  };

  const handleTriggerFlyIn = () => {
    setActiveShape('disperse');
    setTimeout(() => {
      setActiveShape('photo');
    }, 650);
  };

  const handleImageUploaded = (url) => {
    setCustomImage(url);
    setIsPlaying(false);
  };

  // Keyboard navigation (Arrow keys)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev]);

  // Touch gestures for mobile
  const handleTouchStart = (e) => {
    touchStartRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStartRef.current - touchEnd;
    if (diff > 50) handleNext(); // swipe left -> next
    if (diff < -50) handlePrev(); // swipe right -> prev
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-screen h-[100dvh] bg-[#020409] text-white overflow-hidden select-none flex flex-col justify-between"
    >
      {/* Background Ambient Glows */}
      <div className="absolute top-1/4 left-1/5 w-80 h-80 sm:w-96 sm:h-96 bg-pink-600/15 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/5 w-80 h-80 sm:w-96 sm:h-96 bg-amber-500/15 rounded-full blur-[140px] pointer-events-none" />

      {/* Top Story Header & Dynamic Animated Romantic Text */}
      <StoryHeader
        currentSlide={currentSlide}
        storyList={STORY_DATA}
        currentIndex={currentIndex}
        onSelectSlide={handleSelectSlide}
        onNext={handleNext}
        onPrev={handlePrev}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying(!isPlaying)}
        isMuted={isMuted}
        onToggleMute={() => setIsMuted(!isMuted)}
        onOpenWishes={() => setIsWishesOpen(true)}
        progress={progress}
      />

      {/* 3D WebGL Particle Engine */}
      <div className="absolute inset-0 z-10 w-full h-full">
        <ParticleCanvas
          imageUrl={activeImage}
          activeShape={activeShape}
          particleSize={particleSize}
          isAutoRotating={isAutoRotating}
        />
      </div>

      {/* Optional HD Real Photo Overlay (For 1:1 comparison) */}
      {showOriginalPhoto && (
        <div className="absolute right-4 top-24 z-20 pointer-events-auto rounded-2xl overflow-hidden border-2 border-pink-500/60 shadow-2xl shadow-pink-500/30 max-w-[140px] sm:max-w-[200px] bg-black/60 backdrop-blur-md animate-subtle-float">
          <img
            src={activeImage}
            alt="Original"
            className="w-full h-auto object-cover"
          />
          <div className="p-1 bg-black/80 text-[10px] text-center text-pink-300 font-mono">
            Original Photo
          </div>
        </div>
      )}

      {/* Bottom Story Controls & Filmstrip */}
      <StoryControls
        storyList={STORY_DATA}
        currentIndex={currentIndex}
        onSelectSlide={handleSelectSlide}
        activeShape={activeShape}
        setActiveShape={setActiveShape}
        particleSize={particleSize}
        setParticleSize={setParticleSize}
        isAutoRotating={isAutoRotating}
        setIsAutoRotating={setIsAutoRotating}
        showOriginalPhoto={showOriginalPhoto}
        setShowOriginalPhoto={setShowOriginalPhoto}
        onImageUploaded={handleImageUploaded}
        onTriggerFlyIn={handleTriggerFlyIn}
      />

      {/* Wishes Modal */}
      <WishesModal
        isOpen={isWishesOpen}
        onClose={() => setIsWishesOpen(false)}
      />

      {/* Procedural Romantic Web Audio Generator */}
      <AudioPlayer isMuted={isMuted} />
    </div>
  );
}
