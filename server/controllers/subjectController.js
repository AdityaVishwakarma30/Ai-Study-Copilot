const { Subject } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/subjects
const getSubjects = asyncHandler(async (req, res) => {
  const subjects = await Subject.find({ user: req.user._id }).sort({ createdAt: 1 });
  res.json({ success: true, subjects });
});

// POST /api/subjects
const createSubject = asyncHandler(async (req, res) => {
  const { name, fullName, description, color, syllabusTopics } = req.body;
  if (!name || !String(name).trim()) {
    throw new ApiError(400, 'Subject code/name is required.');
  }

  const cleanName = String(name).trim().toUpperCase();
  const topicsList = Array.isArray(syllabusTopics)
    ? syllabusTopics.map((t) => String(t).trim()).filter(Boolean)
    : [];

  const subject = await Subject.create({
    user: req.user._id,
    name: cleanName,
    fullName: fullName ? String(fullName).trim() : cleanName,
    description: description ? String(description).trim() : '',
    color: color || 'blue',
    syllabusTopics: topicsList,
    totalTopics: topicsList.length,
  });

  res.status(201).json({ success: true, subject });
});

// PATCH /api/subjects/:id
const updateSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.id, user: req.user._id });
  if (!subject) {
    throw new ApiError(404, 'Subject not found.');
  }

  const { name, fullName, description, color, syllabusTopics, completedTopics, totalTopics } = req.body;
  if (name !== undefined && String(name).trim()) subject.name = String(name).trim().toUpperCase();
  if (fullName !== undefined) subject.fullName = String(fullName).trim();
  if (description !== undefined) subject.description = String(description).trim();
  if (color !== undefined) subject.color = color;
  if (Array.isArray(syllabusTopics)) {
    subject.syllabusTopics = syllabusTopics.map((t) => String(t).trim()).filter(Boolean);
    if (totalTopics === undefined) subject.totalTopics = subject.syllabusTopics.length;
  }
  if (totalTopics !== undefined) subject.totalTopics = Number(totalTopics);
  if (completedTopics !== undefined) subject.completedTopics = Number(completedTopics);

  await subject.save();
  res.json({ success: true, subject });
});

// DELETE /api/subjects/:id
const deleteSubject = asyncHandler(async (req, res) => {
  const deleted = await Subject.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!deleted) {
    throw new ApiError(404, 'Subject not found.');
  }
  res.json({ success: true, message: 'Subject deleted.' });
});

module.exports = { getSubjects, createSubject, updateSubject, deleteSubject };
