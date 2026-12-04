const mongoose = require('mongoose');

const sourceCitationSchema = new mongoose.Schema(
  {
    material: { type: mongoose.Schema.Types.ObjectId, ref: 'Material' },
    documentName: { type: String, required: true },
    pageNumber: { type: Number, default: 1 },
    sectionTitle: { type: String, default: '' },
    excerpt: { type: String, default: '' },
  },
  { _id: false }
);

const recommendationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    channelName: { type: String, default: '' },
    thumbnail: { type: String, default: '' },
    url: { type: String, required: true },
    type: { type: String, enum: ['video', 'playlist', 'channel', 'search'], default: 'video' },
    language: { type: String, default: 'English' },
    description: { type: String, default: '' },
    isFallback: { type: Boolean, default: false },
  },
  { _id: false }
);

const chatMessageSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatSession',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    foundInNotes: {
      type: Boolean,
      default: true,
    },
    sources: {
      type: [sourceCitationSchema],
      default: [],
    },
    recommendations: {
      type: [recommendationSchema],
      default: [],
    },
  },
  { timestamps: true }
);

chatMessageSchema.index({ session: 1, createdAt: 1 });

module.exports = mongoose.model('ChatMessage', chatMessageSchema);
