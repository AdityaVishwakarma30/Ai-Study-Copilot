const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema(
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
      index: true,
    },
    folder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Folder',
      default: null,
      index: true,
    },
    subjectName: {
      type: String,
      trim: true,
      default: 'General',
    },
    title: {
      type: String,
      required: [true, 'Document title is required'],
      trim: true,
      maxlength: 160,
    },
    moduleUnit: {
      type: String,
      trim: true,
      default: 'General Notes',
    },
    chapterName: {
      type: String,
      trim: true,
      default: '',
    },
    originalFileName: {
      type: String,
      required: true,
      trim: true,
    },
    storedFileName: {
      type: String,
      required: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      enum: ['PDF', 'DOCX', 'PPTX'],
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
      min: 0,
    },
    pageCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    extractedTextLength: {
      type: Number,
      min: 0,
      default: 0,
    },
    previewText: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending', 'Processing', 'Ready', 'Failed'],
      default: 'Pending',
    },
    errorMessage: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

materialSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Material', materialSchema);
