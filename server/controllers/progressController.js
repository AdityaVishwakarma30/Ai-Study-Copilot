const { TopicProgress, StudySession, Subject } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/progress
const getProgressOverview = asyncHandler(async (req, res) => {
  const [topicProgress, sessions] = await Promise.all([
    TopicProgress.find({ user: req.user._id }).sort({ lastStudiedAt: -1 }),
    StudySession.find({ user: req.user._id }).sort({ studiedAt: -1 }).limit(20),
  ]);

  res.json({
    success: true,
    topicProgress,
    sessions,
  });
});

// POST /api/progress/topics
const upsertTopicProgress = asyncHandler(async (req, res) => {
  const { subjectName, topic, status } = req.body;
  if (!topic || !String(topic).trim()) {
    throw new ApiError(400, 'Topic name is required.');
  }

  const cleanSub = (subjectName || 'GENERAL').trim().toUpperCase();
  const cleanTopic = String(topic).trim();
  const linkedSubject = await Subject.findOne({ user: req.user._id, name: cleanSub });

  const record = await TopicProgress.findOneAndUpdate(
    { user: req.user._id, subjectName: cleanSub, topic: cleanTopic },
    {
      $set: {
        subject: linkedSubject ? linkedSubject._id : null,
        status: status || 'Okay',
        lastStudiedAt: new Date(),
      },
      $inc: { studyCount: 1 },
    },
    { new: true, upsert: true, runValidators: true }
  );

  res.json({ success: true, topicProgress: record });
});

// POST /api/progress/sessions
const logStudySession = asyncHandler(async (req, res) => {
  const { subjectName, activityType, activityLabel, durationMinutes } = req.body;
  if (!activityType || !activityLabel) {
    throw new ApiError(400, 'Activity type and label are required.');
  }

  const session = await StudySession.create({
    user: req.user._id,
    subjectName: (subjectName || 'General').trim(),
    activityType,
    activityLabel: String(activityLabel).trim(),
    durationMinutes: Number(durationMinutes) || 20,
  });

  res.status(201).json({ success: true, session });
});

// DELETE /api/progress/topics/:id
const deleteTopicProgress = asyncHandler(async (req, res) => {
  const deleted = await TopicProgress.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!deleted) throw new ApiError(404, 'Topic progress not found.');
  res.json({ success: true, message: 'Topic progress deleted.' });
});

// DELETE /api/progress/sessions/:id
const deleteStudySession = asyncHandler(async (req, res) => {
  const deleted = await StudySession.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!deleted) throw new ApiError(404, 'Study session not found.');
  res.json({ success: true, message: 'Study session deleted.' });
});

module.exports = {
  getProgressOverview,
  upsertTopicProgress,
  logStudySession,
  deleteTopicProgress,
  deleteStudySession,
};
