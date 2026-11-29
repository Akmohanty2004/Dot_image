import React, { useState, useEffect } from 'react';
import { X, Heart, Send, Sparkles, MessageCircleHeart } from 'lucide-react';
import confetti from 'canvas-confetti';

const STORAGE_KEY = 'ashis_kirti_wishes';

const INITIAL_WISHES = [
  {
    id: '1',
    name: 'Best Friend',
    message: 'Ashis & Kirti, you two are the most adorable couple ever! Keep smiling always! ❤️✨',
    emoji: '💖',
    createdAt: new Date().toISOString()
  },
  {
    id: '2',
    name: 'Family',
    message: 'May your bond grow stronger and more joyful with every passing day! 🥂🌹',
    emoji: '✨',
    createdAt: new Date().toISOString()
  },
  {
    id: '3',
    name: 'Well Wisher',
    message: 'Two hearts beating as one. Wishing you a lifetime of love and happiness! 💍🕊️',
    emoji: '❤️',
    createdAt: new Date().toISOString()
  }
];

export default function WishesModal({ isOpen, onClose }) {
  const [wishes, setWishes] = useState([]);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [emoji, setEmoji] = useState('❤️');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const emojis = ['❤️', '💖', '✨', '🌹', '🥂', '💍', '🕊️', '👑'];

  // Load from localStorage or initialize with defaults
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setWishes(JSON.parse(stored));
      } else {
        setWishes(INITIAL_WISHES);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_WISHES));
      }
    } catch {
      setWishes(INITIAL_WISHES);
    }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!message.trim()) {
      setError('Please write a sweet message!');
      return;
    }
    setError('');
    setIsSubmitting(true);

    const newWish = {
      id: Date.now().toString(),
      name: name.trim() || 'Well Wisher',
      message: message.trim(),
      emoji: emoji || '❤️',
      createdAt: new Date().toISOString()
    };

    const updated = [newWish, ...wishes];
    setWishes(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.warn('Could not save to localStorage', err);
    }

    setMessage('');
    setName('');
    setIsSubmitting(false);

    confetti({
      particleCount: 50,
      spread: 80,
      origin: { y: 0.6 },
      colors: ['#ff4d79', '#ffd700', '#ffffff']
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="relative w-full max-w-lg glass-panel rounded-3xl p-6 border border-pink-500/30 shadow-2xl flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-pink-500/20 text-pink-400">
              <MessageCircleHeart className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-300 to-amber-200">
                Wishes for Ashis & Kirti
              </h2>
              <p className="text-xs text-gray-400">Leave your heartfelt blessings & love</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wishes List */}
        <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1">
          {wishes.map((w) => (
            <div
              key={w.id}
              className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/5 hover:border-pink-500/30 transition-all flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-pink-300 flex items-center gap-1.5">
                  <span>{w.emoji}</span>
                  <span>{w.name}</span>
                </span>
                <span className="text-[10px] text-gray-500">
                  {new Date(w.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-sm text-gray-200 leading-relaxed">{w.message}</p>
            </div>
          ))}
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="pt-4 border-t border-white/10 flex flex-col gap-3">
          {error && <p className="text-xs text-rose-400">{error}</p>}
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Your name (e.g., Friend, Suman)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="flex-1 px-3.5 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-pink-500"
            />
            {/* Emoji Selector */}
            <div className="flex items-center gap-1 bg-black/40 border border-white/10 rounded-xl px-2">
              {emojis.slice(0, 4).map((e) => (
                <button
                  type="button"
                  key={e}
                  onClick={() => setEmoji(e)}
                  className={`text-sm p-1 rounded hover:scale-125 transition-transform ${
                    emoji === e ? 'bg-pink-500/30' : ''
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Write a sweet message for the couple..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="flex-1 px-3.5 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-pink-500"
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-600 text-white text-xs font-semibold hover:shadow-lg hover:shadow-pink-500/30 disabled:opacity-50 transition-all flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
