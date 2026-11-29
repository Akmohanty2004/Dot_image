import React, { useRef } from 'react';
import { 
  Image as ImageIcon, 
  Sparkles, 
  Heart, 
  Orbit, 
  Maximize2, 
  Upload, 
  RotateCcw,
  Sliders
} from 'lucide-react';

export default function Controls({
  activeShape,
  setActiveShape,
  particleSize,
  setParticleSize,
  isAutoRotating,
  setIsAutoRotating,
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
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 w-[94%] max-w-2xl pointer-events-auto">
      <div className="glass-panel rounded-2xl p-3 md:p-4 flex flex-col gap-3">
        {/* Main Shape Morph Dock */}
        <div className="flex items-center justify-between gap-1 sm:gap-2">
          {/* Photo Button */}
          <button
            onClick={() => setActiveShape('photo')}
            className={`flex-1 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold transition-all ${
              activeShape === 'photo'
                ? 'bg-gradient-to-r from-pink-500 to-rose-600 text-white shadow-lg shadow-pink-500/30 border border-pink-400'
                : 'glass-btn text-gray-300 hover:text-white'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>Exact Photo</span>
          </button>

          {/* Text Names Button */}
          <button
            onClick={() => setActiveShape('text')}
            className={`flex-1 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold transition-all ${
              activeShape === 'text'
                ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-lg shadow-amber-500/30 border border-amber-300'
                : 'glass-btn text-gray-300 hover:text-white'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span className="truncate">Ashis & Kirti</span>
          </button>

          {/* Heart Button */}
          <button
            onClick={() => setActiveShape('heart')}
            className={`flex-1 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold transition-all ${
              activeShape === 'heart'
                ? 'bg-gradient-to-r from-rose-600 to-pink-500 text-white shadow-lg shadow-rose-500/30 border border-rose-400'
                : 'glass-btn text-gray-300 hover:text-white'
            }`}
          >
            <Heart className="w-4 h-4 text-rose-300 fill-rose-300/60" />
            <span>3D Heart</span>
          </button>

          {/* Fly In / Disperse Button */}
          <button
            onClick={onTriggerFlyIn}
            className="py-2 sm:py-2.5 px-3 rounded-xl glass-btn text-pink-300 hover:text-pink-200 flex items-center justify-center gap-1.5 text-xs font-semibold"
            title="Fly dots inward from outer space"
          >
            <RotateCcw className="w-4 h-4 text-pink-400" />
            <span className="hidden sm:inline">Fly-In</span>
          </button>
        </div>

        {/* Secondary Adjustment Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10 text-xs text-gray-300">
          {/* Particle Size Slider */}
          <div className="flex items-center gap-2 flex-1 min-w-[160px]">
            <Sliders className="w-3.5 h-3.5 text-pink-400" />
            <span className="text-[11px] text-gray-400">Dot Size:</span>
            <input
              type="range"
              min="1.2"
              max="4.0"
              step="0.2"
              value={particleSize}
              onChange={(e) => setParticleSize(parseFloat(e.target.value))}
              className="w-full accent-pink-500 cursor-pointer h-1.5 bg-gray-700 rounded-lg"
            />
            <span className="text-[11px] font-mono text-pink-300 w-6">{particleSize.toFixed(1)}</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Auto Orbit Toggle */}
            <button
              onClick={() => setIsAutoRotating(!isAutoRotating)}
              className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 text-xs transition-all ${
                isAutoRotating
                  ? 'bg-pink-500/30 border border-pink-500/60 text-pink-200'
                  : 'glass-btn text-gray-400 hover:text-white'
              }`}
              title="Toggle automatic 3D rotation"
            >
              <Orbit className={`w-3.5 h-3.5 ${isAutoRotating ? 'animate-spin' : ''}`} />
              <span>3D Orbit</span>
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
              className="px-2.5 py-1.5 rounded-lg glass-btn text-gray-300 hover:text-white flex items-center gap-1.5 text-xs"
              title="Upload your own custom image"
            >
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">New Photo</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
