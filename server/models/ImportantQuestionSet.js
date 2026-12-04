const mongoose = require('mongoose');

const questionItemSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['Short-answer', 'Long-answer', 'Definition', 'Conceptual', 'Exam-oriented'],
      required: true,
    },
    marks: { type: String, default: '5 Marks' },
    answerOutline: { type: String, default: '' },
  },
  { _id: false }
);

const importantQuestionSetSchema = new mongoose.Schema(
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
    moduleUnit: {
      type: String,
      trim: true,
      default: 'General',
    },
    topic: {
      type: String,
      required: true,
      trim: true,
    },
    questionType: {
      type: String,
      enum: ['All', 'Short-answer', 'Long-answer', 'Definition', 'Conceptual', 'Exam-oriented'],
      default: 'All',
    },
    questions: {
      type: [questionItemSchema],
      default: [],
    },
  },
  { timestamps: true }
);

importantQuestionSetSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('ImportantQuestionSet', importantQuestionSetSchema);
