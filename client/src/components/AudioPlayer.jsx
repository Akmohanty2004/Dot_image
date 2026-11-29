import { useEffect, useRef } from 'react';

// Soft ambient romantic harmonic audio generator via Web Audio API
export default function AudioPlayer({ isMuted }) {
  const audioCtxRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (isMuted) {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state === 'running') {
        audioCtxRef.current.suspend();
      }
      return;
    }

    // Initialize Web Audio Context
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
    } else if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }

    const ctx = audioCtxRef.current;

    // Harmonic pentatonic frequencies (peaceful, romantic, fairy-tale vibe)
    const notes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

    const playHarmonicChime = () => {
      if (ctx.state !== 'running') return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Pick a random harmonious note
      const freq = notes[Math.floor(Math.random() * notes.length)];
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      // Soft envelope (slow attack, long celestial decay)
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 1.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 4.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 4.6);
    };

    // Play periodic soft chimes
    playHarmonicChime();
    timerRef.current = setInterval(playHarmonicChime, 3200);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isMuted]);

  return null;
}
