const mongoose = require('mongoose');

const examSchema = new mongoose.Schema(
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
      required: [true, 'Subject name is required'],
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Exam title is required'],
      trim: true,
      maxlength: 140,
    },
    examDate: {
      type: Date,
      required: [true, 'Exam date is required'],
    },
    syllabusUnits: {
      type: [String],
      default: [],
    },
    readiness: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
  },
  { timestamps: true }
);

examSchema.index({ user: 1, examDate: 1 });

module.exports = mongoose.model('Exam', examSchema);
