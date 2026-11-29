import mongoose from 'mongoose';

const wishSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      default: 'Well Wisher'
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    emoji: {
      type: String,
      default: '❤️'
    }
  },
  {
    timestamps: true
  }
);

export const Wish = mongoose.models.Wish || mongoose.model('Wish', wishSchema);
