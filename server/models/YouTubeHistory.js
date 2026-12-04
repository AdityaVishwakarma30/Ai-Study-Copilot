const mongoose = require('mongoose');

const youtubeHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    queryText: { type: String, required: true, trim: true },
    language: { type: String, default: 'English' },
    recommendations: { type: Array, default: [] },
  },
  { timestamps: true }
);

youtubeHistorySchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('YouTubeRecommendationHistory', youtubeHistorySchema);
