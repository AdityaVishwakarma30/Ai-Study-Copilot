const mongoose = require('mongoose');

const codeExplanationHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    codeHash: { type: String, required: true, index: true },
    programmingLanguage: { type: String, required: true },
    detectedLanguage: { type: String, default: '' },
    explanationLanguage: { type: String, default: 'English' },
    result: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

codeExplanationHistorySchema.index(
  { user: 1, codeHash: 1, programmingLanguage: 1, explanationLanguage: 1 },
  { unique: true }
);

module.exports = mongoose.model('CodeExplanationHistory', codeExplanationHistorySchema);
