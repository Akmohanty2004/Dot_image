import express from 'express';
import { Wish } from '../models/Wish.js';
import mongoose from 'mongoose';

const router = express.Router();

// Fallback in-memory storage if MongoDB is not connected
let inMemoryWishes = [
  {
    _id: '1',
    name: 'Best Friend',
    message: 'Ashis & Kirti, you two are the most adorable couple ever! Keep smiling always! ❤️✨',
    emoji: '💖',
    createdAt: new Date()
  },
  {
    _id: '2',
    name: 'Family',
    message: 'May your bond grow stronger and more joyful with every passing day! 🥂🌹',
    emoji: '✨',
    createdAt: new Date()
  }
];

// GET couple information
router.get('/couple-info', (req, res) => {
  res.json({
    coupleName: 'Ashis & Kirti',
    tagline: 'Two Hearts, One Eternal Rhythm',
    since: 'Together Always',
    quote: 'Every dot in this artwork represents a moment of love, laughter, and lifelong friendship.'
  });
});

// GET all wishes
router.get('/wishes', async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const wishes = await Wish.find().sort({ createdAt: -1 }).limit(50);
      return res.json(wishes);
    }
    return res.json(inMemoryWishes);
  } catch (error) {
    console.error('Error fetching wishes:', error);
    res.json(inMemoryWishes);
  }
});

// POST a new wish
router.post('/wishes', async (req, res) => {
  try {
    const { name, message, emoji } = req.body;
    if (!message || message.trim() === '') {
      return res.status(400).json({ error: 'Message cannot be empty.' });
    }

    const newWish = {
      name: name && name.trim() ? name.trim() : 'Well Wisher',
      message: message.trim(),
      emoji: emoji || '❤️',
      createdAt: new Date()
    };

    if (mongoose.connection.readyState === 1) {
      const saved = await Wish.create(newWish);
      return res.status(201).json(saved);
    }

    const memoryItem = { ...newWish, _id: Date.now().toString() };
    inMemoryWishes.unshift(memoryItem);
    return res.status(201).json(memoryItem);
  } catch (error) {
    console.error('Error saving wish:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
