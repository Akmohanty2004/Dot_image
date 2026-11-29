import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, 
  Sparkles, 
  Volume2, 
  VolumeX, 
  MessageCircleHeart, 
  Play, 
  Pause,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function StoryHeader({
  currentSlide,
  storyList,
  currentIndex,
  onSelectSlide,
  onNext,
  onPrev,
  isPlaying,
  onTogglePlay,
  isMuted,
  onToggleMute,
  onOpenWishes,
  progress
}) {
  const triggerCelebration = () => {
    confetti({
      particleCount: 50,
      spread: 80,
      origin: { y: 0.15 },
      colors: ['#ff4d79', '#fbbf24', '#ffffff', '#e11d48']
    });
  };

  return (
    <header className="absolute top-0 left-0 right-0 z-30 pointer-events-none p-3 sm:p-5 flex flex-col gap-2.5 max-w-5xl mx-auto">
      {/* 1. Instagram-Style Story Progress Indicators */}
      <div className="pointer-events-auto flex items-center gap-1.5 w-full px-1">
        {storyList.map((item, idx) => (
          <button
            key={item.id}
            onClick={() => onSelectSlide(idx)}
            className="flex-1 h-1.5 sm:h-2 rounded-full overflow-hidden bg-white/15 hover:bg-white/30 transition-all cursor-pointer relative"
            title={item.title}
          >
            {idx < currentIndex && (
              <div className="absolute inset-0 bg-gradient-to-r from-pink-500 to-amber-300" />
            )}
            {idx === currentIndex && (
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-pink-500 to-amber-300 transition-all duration-100"
                style={{ width: `${progress}%` }}
              />
            )}
          </button>
        ))}
      </div>

      {/* 2. Top Navigation Bar & Action Icons */}
      <div className="pointer-events-auto flex items-center justify-between gap-3 w-full">
        {/* Couple Branding & Play/Pause */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={triggerCelebration}
            className="relative flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-pink-500/20 to-amber-500/20 border border-pink-500/40 backdrop-blur-md shadow-lg shadow-pink-500/10 hover:scale-105 active:scale-95 transition-all"
            title="Click for love celebration!"
          >
            <Heart className="w-5 h-5 text-pink-400 fill-pink-500/50" />
            <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-pink-500"></span>
            </span>
          </button>

          <div>
            <h1 className="font-cinzel text-base sm:text-lg md:text-xl font-bold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-pink-200 via-rose-100 to-amber-200 neon-glow-pink">
              Ashis <span className="text-pink-500 font-vibes text-xl sm:text-2xl">&</span> Kirti
            </h1>
            <p className="text-[10px] sm:text-xs text-pink-300/70 font-medium">
              3D Holographic Love Story
            </p>
          </div>
        </div>

        {/* Story Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Prev */}
          <button
            onClick={onPrev}
            className="glass-btn p-2 rounded-xl text-gray-300 hover:text-white"
            title="Previous Story"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Play/Pause */}
          <button
            onClick={onTogglePlay}
            className={`p-2 rounded-xl flex items-center gap-1.5 text-xs font-semibold transition-all ${
              isPlaying
                ? 'bg-pink-500/30 border border-pink-500/50 text-pink-200'
                : 'glass-btn text-gray-300 hover:text-white'
            }`}
            title={isPlaying ? 'Pause Story' : 'Autoplay Story'}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 text-pink-400" />}
          </button>

          {/* Next */}
          <button
            onClick={onNext}
            className="glass-btn p-2 rounded-xl text-gray-300 hover:text-white"
            title="Next Story"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Ambient Music */}
          <button
            onClick={onToggleMute}
            className="glass-btn p-2 rounded-xl text-gray-300 hover:text-white"
            title={isMuted ? 'Turn Sound On' : 'Mute Music'}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-gray-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-pink-400 animate-pulse" />
            )}
          </button>

          {/* Love Wishes */}
          <button
            onClick={onOpenWishes}
            className="glass-btn px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold text-pink-300 hover:text-pink-200 flex items-center gap-1.5 bg-pink-500/10 border-pink-500/30"
            title="View Love Wishes"
          >
            <MessageCircleHeart className="w-4 h-4 text-pink-400" />
            <span className="hidden sm:inline">Wishes</span>
          </button>
        </div>
      </div>

      {/* 3. Dynamic Animated Text for Current Image (Framer Motion) */}
      <div className="w-full mt-1 flex justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide.id}
            initial={{ opacity: 0, y: -16, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 16, filter: 'blur(8px)' }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto text-center max-w-2xl px-4 py-2.5 rounded-2xl glass-panel border border-pink-500/30 shadow-2xl backdrop-blur-md"
          >
            {/* Chapter Tag Badge */}
            <div className="flex items-center justify-center gap-2 mb-1">
              <span className="text-[10px] sm:text-[11px] font-bold tracking-widest uppercase text-amber-300/90 font-mono">
                {currentSlide.tag}
              </span>
              <span className="text-gray-500">•</span>
              <span className="text-[10px] sm:text-[11px] font-semibold text-pink-300 bg-pink-500/20 px-2 py-0.5 rounded-full border border-pink-500/30">
                {currentSlide.badge}
              </span>
            </div>

            {/* Title */}
            <h2 className="font-cinzel text-base sm:text-xl md:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-100 via-rose-200 to-amber-200 drop-shadow-md">
              {currentSlide.title}
            </h2>

            {/* Subtitle */}
            <p className="text-xs sm:text-sm font-vibes text-pink-300 text-shadow-sm mt-0.5 text-lg sm:text-xl">
              {currentSlide.subtitle}
            </p>

            {/* Romantic Poetic Line */}
            <p className="text-[11px] sm:text-xs text-gray-200 mt-1 max-w-xl mx-auto italic leading-relaxed font-light">
              "{currentSlide.quote}"
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
    </header>
  );
}
