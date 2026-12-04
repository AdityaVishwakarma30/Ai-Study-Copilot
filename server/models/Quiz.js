const mongoose = require('mongoose');

const quizQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    options: {
      type: [String],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 4,
        message: 'Each MCQ must have exactly 4 options.',
      },
      required: true,
    },
    correctIndex: {
      type: Number,
      min: 0,
      max: 3,
      required: true,
    },
    explanation: { type: String, required: true, trim: true },
    topic: { type: String, trim: true, default: 'General' },
  },
  { _id: false }
);

const quizSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    material: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Material',
      required: true,
      index: true,
    },
    materialName: { type: String, required: true, trim: true },
    subjectName: { type: String, trim: true, default: 'GENERAL' },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium',
    },
    questionCount: {
      type: Number,
      min: 1,
      max: 20,
      required: true,
    },
    questions: {
      type: [quizQuestionSchema],
      default: [],
    },
  },
  { timestamps: true }
);

quizSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Quiz', quizSchema);
