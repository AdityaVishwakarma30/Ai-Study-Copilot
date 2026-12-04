const mongoose = require('mongoose');

const flashcardSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
    },
    subjectName: {
      type: String,
      required: true,
      trim: true,
    },
    material: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Material',
    },
    topic: {
      type: String,
      required: [true, 'Topic is required'],
      trim: true,
    },
    front: {
      type: String,
      required: [true, 'Front question is required'],
      trim: true,
    },
    back: {
      type: String,
      required: [true, 'Back answer is required'],
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Okay', 'Difficult'],
      default: 'Okay',
    },
    saved: {
      type: Boolean,
      default: false,
    },
    reviewCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    lastReviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

flashcardSchema.index({ user: 1, subjectName: 1, difficulty: 1 });

module.exports = mongoose.model('Flashcard', flashcardSchema);
