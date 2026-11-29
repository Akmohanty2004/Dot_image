import React from 'react';
import { Heart, Sparkles, MessageCircleHeart, Volume2, VolumeX } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function HeroHeader({ onOpenWishes, isMuted, onToggleMute }) {
  const triggerHeartsConfetti = () => {
    confetti({
      particleCount: 40,
      spread: 70,
      origin: { y: 0.15 },
      colors: ['#ff4d79', '#ff758c', '#ffd700', '#ffffff'],
      shapes: ['heart', 'circle']
    });
  };

  return (
    <header className="absolute top-0 left-0 right-0 z-20 pointer-events-none p-4 md:p-6 flex flex-col md:flex-row items-center justify-between gap-4">
      {/* Couple Branding & Unique Typography */}
      <div className="pointer-events-auto flex items-center gap-3">
        <button
          onClick={triggerHeartsConfetti}
          className="group relative flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500/20 to-amber-500/20 border border-pink-500/40 backdrop-blur-md shadow-lg shadow-pink-500/10 hover:scale-105 active:scale-95 transition-all duration-300"
          title="Click for love celebration!"
        >
          <Heart className="w-6 h-6 text-pink-400 fill-pink-500/40 group-hover:scale-110 group-hover:fill-pink-500 transition-transform" />
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-pink-500"></span>
          </span>
        </button>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-cinzel text-xl md:text-2xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-pink-300 via-rose-100 to-amber-200 neon-glow-pink">
              Ashis <span className="text-pink-500 font-vibes text-2xl md:text-3xl">&</span> Kirti
            </h1>
            <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
          </div>
          <p className="text-[11px] md:text-xs tracking-widest uppercase font-medium text-pink-200/60 flex items-center gap-1">
            <span>✨ 3D Dot Matrix Art</span>
            <span>•</span>
            <span className="text-amber-300/80">Together Forever</span>
          </p>
        </div>
      </div>

      {/* Quick Action Badges */}
      <div className="pointer-events-auto flex items-center gap-2">
        {/* Audio Toggle */}
        <button
          onClick={onToggleMute}
          className="glass-btn px-3 py-2 rounded-xl text-xs font-medium text-gray-300 hover:text-white flex items-center gap-2"
          title={isMuted ? 'Turn Sound On' : 'Mute Sound'}
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-gray-400" /> : <Volume2 className="w-4 h-4 text-pink-400 animate-pulse" />}
          <span className="hidden sm:inline">{isMuted ? 'Sound Off' : 'Ambient Music'}</span>
        </button>

        {/* Wishes / Messages Button */}
        <button
          onClick={onOpenWishes}
          className="glass-btn px-4 py-2 rounded-xl text-xs font-semibold text-pink-300 hover:text-pink-200 flex items-center gap-2 bg-pink-500/10 border-pink-500/30 hover:bg-pink-500/20"
        >
          <MessageCircleHeart className="w-4 h-4 text-pink-400" />
          <span>Love Wishes</span>
        </button>
      </div>
    </header>
  );
}
