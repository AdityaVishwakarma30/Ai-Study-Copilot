const mongoose = require('mongoose');

const studyPlanSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      default: 'Weekly Revision Plan',
    },
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      default: null,
    },
    dailyStudyHours: {
      type: Number,
      min: 0.5,
      max: 16,
      default: 3,
    },
    weekStartDate: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

studyPlanSchema.index({ user: 1, isActive: 1 });

module.exports = mongoose.model('StudyPlan', studyPlanSchema);
