const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Subject code/short name is required'],
      trim: true,
      uppercase: true,
      maxlength: 20,
    },
    fullName: {
      type: String,
      required: [true, 'Subject full name is required'],
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    color: {
      type: String,
      enum: ['blue', 'sage', 'yellow', 'peach'],
      default: 'blue',
    },
    syllabusTopics: {
      type: [String],
      default: [],
    },
    totalTopics: {
      type: Number,
      min: 0,
      default: 0,
    },
    completedTopics: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  { timestamps: true }
);

subjectSchema.index({ user: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Subject', subjectSchema);
