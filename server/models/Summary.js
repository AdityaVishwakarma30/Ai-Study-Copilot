const mongoose = require('mongoose');

const summarySchema = new mongoose.Schema(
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
    summaryType: {
      type: String,
      enum: ['short', 'detailed', 'unitWise', 'definitions', 'revisionPoints', 'topicBreakdown'],
      required: true,
    },
    language: {
      type: String,
      enum: ['English', 'Hinglish'],
      default: 'English',
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
  },
  { timestamps: true }
);

summarySchema.index({ user: 1, material: 1, summaryType: 1 });

module.exports = mongoose.model('Summary', summarySchema);
