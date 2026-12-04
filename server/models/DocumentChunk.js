const mongoose = require('mongoose');

const documentChunkSchema = new mongoose.Schema(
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
    chunkIndex: {
      type: Number,
      required: true,
      min: 0,
    },
    content: {
      type: String,
      required: true,
    },
    pageNumber: {
      type: Number,
      min: 1,
      default: 1,
    },
    sectionTitle: {
      type: String,
      trim: true,
      default: '',
    },
    embedding: {
      type: [Number],
      default: [],
    },
    tokenEstimate: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  { timestamps: true }
);

documentChunkSchema.index({ user: 1, material: 1, chunkIndex: 1 });

module.exports = mongoose.model('DocumentChunk', documentChunkSchema);
