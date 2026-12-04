const mongoose = require('mongoose');

const studySessionSchema = new mongoose.Schema(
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
      default: null,
    },
    subjectName: {
      type: String,
      trim: true,
      default: 'General',
    },
    material: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Material',
      default: null,
    },
    activityType: {
      type: String,
      enum: ['study_room', 'chat', 'summary', 'flashcards', 'questions', 'planner', 'code_explainer', 'quiz'],
      required: true,
    },
    activityLabel: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    durationMinutes: {
      type: Number,
      min: 1,
      max: 480,
      default: 20,
    },
    studiedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

studySessionSchema.index({ user: 1, studiedAt: -1 });

module.exports = mongoose.model('StudySession', studySessionSchema);
