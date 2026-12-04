const mongoose = require('mongoose');

const topicProgressSchema = new mongoose.Schema(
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
      required: [true, 'Subject name is required'],
      trim: true,
    },
    topic: {
      type: String,
      required: [true, 'Topic name is required'],
      trim: true,
      maxlength: 160,
    },
    status: {
      type: String,
      enum: ['Easy', 'Okay', 'Difficult'],
      default: 'Okay',
    },
    lastStudiedAt: {
      type: Date,
      default: Date.now,
    },
    studyCount: {
      type: Number,
      min: 1,
      default: 1,
    },
  },
  { timestamps: true }
);

topicProgressSchema.index({ user: 1, subjectName: 1, topic: 1 }, { unique: true });

module.exports = mongoose.model('TopicProgress', topicProgressSchema);
