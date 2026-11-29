import React, { useRef } from 'react';
import { 
  Sparkles, 
  Heart, 
  Orbit, 
  RotateCcw, 
  Sliders, 
  Upload, 
  Eye, 
  EyeOff,
  Image as ImageIcon 
} from 'lucide-react';

export default function StoryControls({
  storyList,
  currentIndex,
  onSelectSlide,
  activeShape,
  setActiveShape,
  particleSize,
  setParticleSize,
  isAutoRotating,
  setIsAutoRotating,
  showOriginalPhoto,
  setShowOriginalPhoto,
  onImageUploaded,
  onTriggerFlyIn
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      onImageUploaded(url);
    }
  };

  return (
    <div className="absolute bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-30 w-[96%] max-w-4xl pointer-events-auto flex flex-col gap-2">
      {/* 1. Thumbnail Story Filmstrip */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto py-1 px-1.5 rounded-2xl glass-panel no-scrollbar justify-start sm:justify-center">
        {storyList.map((item, idx) => (
          <button
            key={item.id}
            onClick={() => onSelectSlide(idx)}
            className={`relative flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-xl overflow-hidden border-2 transition-all duration-300 group ${
              idx === currentIndex
                ? 'border-pink-500 scale-105 shadow-lg shadow-pink-500/40 ring-2 ring-pink-400/50'
                : 'border-white/10 opacity-60 hover:opacity-100 hover:border-pink-300/60'
            }`}
            title={item.title}
          >
            <img
              src={item.image}
              alt={item.title}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end justify-center p-0.5">
              <span className="text-[8px] font-mono font-bold text-white truncate max-w-full">
                {idx + 1}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* 2. Interactive Dock */}
      <div className="glass-panel rounded-2xl p-2 sm:p-3 flex flex-wrap items-center justify-between gap-2 border border-white/10">
        {/* Left: Shape Morph Modes */}
        <div className="flex items-center gap-1 sm:gap-1.5 flex-1 min-w-[240px]">
          {/* Photo Dots */}
          <button
            onClick={() => setActiveShape('photo')}
            className={`flex-1 py-1.5 sm:py-2 px-2 rounded-xl flex items-center justify-center gap-1 text-[11px] sm:text-xs font-semibold transition-all ${
              activeShape === 'photo'
                ? 'bg-gradient-to-r from-pink-500 to-rose-600 text-white shadow-md shadow-pink-500/30'
                : 'glass-btn text-gray-300 hover:text-white'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>3D Dots</span>
          </button>

          {/* Morph Names */}
          <button
            onClick={() => setActiveShape('text')}
            className={`flex-1 py-1.5 sm:py-2 px-2 rounded-xl flex items-center justify-center gap-1 text-[11px] sm:text-xs font-semibold transition-all ${
              activeShape === 'text'
                ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-md shadow-amber-500/30'
                : 'glass-btn text-gray-300 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span className="truncate">Ashis & Kirti</span>
          </button>

          {/* Morph Heart */}
          <button
            onClick={() => setActiveShape('heart')}
            className={`flex-1 py-1.5 sm:py-2 px-2 rounded-xl flex items-center justify-center gap-1 text-[11px] sm:text-xs font-semibold transition-all ${
              activeShape === 'heart'
                ? 'bg-gradient-to-r from-rose-600 to-pink-500 text-white shadow-md shadow-rose-500/30'
                : 'glass-btn text-gray-300 hover:text-white'
            }`}
          >
            <Heart className="w-3.5 h-3.5 text-rose-300 fill-rose-300/60" />
            <span>3D Heart</span>
          </button>

          {/* Fly-In Trigger */}
          <button
            onClick={onTriggerFlyIn}
            className="py-1.5 sm:py-2 px-2.5 rounded-xl glass-btn text-pink-300 hover:text-pink-200 flex items-center justify-center gap-1 text-[11px] font-semibold"
            title="Fly dots inward from outer space"
          >
            <RotateCcw className="w-3.5 h-3.5 text-pink-400" />
            <span className="hidden md:inline">Fly-In</span>
          </button>
        </div>

        {/* Right: Adjustments & Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Particle Size */}
          <div className="hidden sm:flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-pink-400" />
            <span className="text-[10px] text-gray-400">Dots:</span>
            <input
              type="range"
              min="1.2"
              max="4.0"
              step="0.2"
              value={particleSize}
              onChange={(e) => setParticleSize(parseFloat(e.target.value))}
              className="w-16 accent-pink-500 cursor-pointer h-1 bg-gray-700 rounded-lg"
            />
          </div>

          {/* Compare Real Photo Toggle */}
          <button
            onClick={() => setShowOriginalPhoto(!showOriginalPhoto)}
            className={`px-2.5 py-1.5 rounded-xl flex items-center gap-1 text-[11px] font-medium transition-all ${
              showOriginalPhoto
                ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                : 'glass-btn text-gray-400 hover:text-white'
            }`}
            title="Toggle overlay of original photo"
          >
            {showOriginalPhoto ? <Eye className="w-3.5 h-3.5 text-amber-400" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Original</span>
          </button>

          {/* Auto Orbit */}
          <button
            onClick={() => setIsAutoRotating(!isAutoRotating)}
            className={`px-2.5 py-1.5 rounded-xl flex items-center gap-1 text-[11px] font-medium transition-all ${
              isAutoRotating
                ? 'bg-pink-500/30 text-pink-200 border border-pink-500/60'
                : 'glass-btn text-gray-400 hover:text-white'
            }`}
            title="Toggle 3D Orbiting"
          >
            <Orbit className={`w-3.5 h-3.5 ${isAutoRotating ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Orbit</span>
          </button>

          {/* Custom Photo Upload */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1.5 rounded-xl glass-btn text-gray-300 hover:text-white flex items-center gap-1 text-[11px]"
            title="Upload any custom photo"
          >
            <Upload className="w-3.5 h-3.5 text-pink-400" />
            <span className="hidden sm:inline">Upload</span>
          </button>
        </div>
      </div>
    </div>
  );
}
