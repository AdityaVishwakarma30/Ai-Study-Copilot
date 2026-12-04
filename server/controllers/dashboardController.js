const {
  Subject,
  Material,
  Exam,
  StudyTask,
  TopicProgress,
} = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { formatExam } = require('./examController');
const { formatMaterial } = require('./materialController');

// GET /api/dashboard
const getDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [subjects, materials, exams, tasks, topicProgress] = await Promise.all([
    Subject.find({ user: userId }).sort({ createdAt: 1 }),
    Material.find({ user: userId }).sort({ createdAt: -1 }).limit(5),
    Exam.find({ user: userId }).sort({ examDate: 1 }),
    StudyTask.find({ user: userId }).sort({ createdAt: 1 }),
    TopicProgress.find({ user: userId }).sort({ lastStudiedAt: -1 }),
  ]);

  res.json({
    success: true,
    data: {
      subjects,
      materials: materials.map((m) => formatMaterial(m)),
      exams: exams.map(formatExam),
      tasks,
      topicProgress,
    },
  });
});

module.exports = { getDashboard };
