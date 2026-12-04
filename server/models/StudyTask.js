const mongoose = require('mongoose');

const studyTaskSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    studyPlan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyPlan',
      default: null,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null,
    },
    subjectName: {
      type: String,
      trim: true,
      default: 'General',
    },
    day: {
      type: String,
      enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      default: 'Mon',
    },
    scheduledDate: {
      type: Date,
      default: Date.now,
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: 180,
    },
    durationMinutes: {
      type: Number,
      min: 10,
      max: 240,
      default: 45,
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Okay', 'Difficult'],
      default: 'Okay',
    },
    completed: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

studyTaskSchema.index({ user: 1, completed: 1, day: 1 });

module.exports = mongoose.model('StudyTask', studyTaskSchema);
