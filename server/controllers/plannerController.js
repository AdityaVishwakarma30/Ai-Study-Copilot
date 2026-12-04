const { StudyTask, StudyPlan, Subject, Exam, TopicProgress, User } = require('../models');
const { buildRealisticWeeklyTasks } = require('../services/planner/planGenerator');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/planner/tasks
const getTasks = asyncHandler(async (req, res) => {
  const tasks = await StudyTask.find({ user: req.user._id }).sort({ createdAt: 1 });
  res.json({ success: true, tasks });
});

// POST /api/planner/tasks
const createTask = asyncHandler(async (req, res) => {
  const { day, subjectName, subject, title, durationMinutes, difficulty } = req.body;
  if (!title || !String(title).trim()) {
    throw new ApiError(400, 'Task title is required.');
  }

  const cleanSub = (subjectName || subject || 'General').trim().toUpperCase();
  const linkedSubject = await Subject.findOne({ user: req.user._id, name: cleanSub });

  const task = await StudyTask.create({
    user: req.user._id,
    subject: linkedSubject ? linkedSubject._id : null,
    subjectName: cleanSub,
    day: day || 'Mon',
    title: String(title).trim(),
    durationMinutes: Number(durationMinutes) || (difficulty === 'Difficult' ? 50 : 35),
    difficulty: difficulty || 'Okay',
  });

  res.status(201).json({ success: true, task });
});

// PATCH /api/planner/tasks/:id
const updateTask = asyncHandler(async (req, res) => {
  const task = await StudyTask.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) {
    throw new ApiError(404, 'Study task not found.');
  }

  const { completed, day, title, difficulty, durationMinutes } = req.body;
  if (completed !== undefined) {
    task.completed = Boolean(completed);
    task.completedAt = task.completed ? new Date() : null;
  }
  if (day !== undefined) task.day = day;
  if (title !== undefined) task.title = String(title).trim();
  if (difficulty !== undefined) task.difficulty = difficulty;
  if (durationMinutes !== undefined) task.durationMinutes = Number(durationMinutes);

  await task.save();
  res.json({ success: true, task });
});

// POST /api/planner/tasks/reschedule
const rescheduleIncomplete = asyncHandler(async (req, res) => {
  const incompleteTasks = await StudyTask.find({
    user: req.user._id,
    completed: false,
  }).sort({ createdAt: 1 });

  const days = ['Thu', 'Fri', 'Sat', 'Sun'];
  for (let i = 0; i < incompleteTasks.length; i += 1) {
    incompleteTasks[i].day = days[i % days.length];
    await incompleteTasks[i].save();
  }

  const tasks = await StudyTask.find({ user: req.user._id }).sort({ createdAt: 1 });
  res.json({ success: true, tasks });
});

// DELETE /api/planner/tasks/:id
const deleteTask = asyncHandler(async (req, res) => {
  const deleted = await StudyTask.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!deleted) {
    throw new ApiError(404, 'Study task not found.');
  }
  res.json({ success: true, message: 'Task deleted.' });
});

// POST /api/planner/generate
const generatePlan = asyncHandler(async (req, res) => {
  const dailyStudyHours = Number(req.body.dailyStudyHours) || req.user.dailyStudyHours || 3;

  if (req.body.dailyStudyHours !== undefined) {
    await User.findByIdAndUpdate(req.user._id, { dailyStudyHours });
  }

  const [exams, subjects, topicProgress] = await Promise.all([
    Exam.find({ user: req.user._id }).sort({ examDate: 1 }).lean(),
    Subject.find({ user: req.user._id }).lean(),
    TopicProgress.find({ user: req.user._id }).lean(),
  ]);

  await StudyPlan.updateMany({ user: req.user._id, isActive: true }, { $set: { isActive: false } });
  const plan = await StudyPlan.create({
    user: req.user._id,
    title: 'Balanced Revision Plan',
    exam: exams[0]?._id || null,
    dailyStudyHours,
    isActive: true,
  });

  // Replace incomplete tasks with freshly balanced plan while preserving completed history
  await StudyTask.deleteMany({ user: req.user._id, completed: false });

  const generated = buildRealisticWeeklyTasks({
    exams,
    subjects,
    topicProgress,
    dailyStudyHours,
  });

  if (generated.length > 0) {
    await StudyTask.insertMany(
      generated.map((t) => ({
        user: req.user._id,
        studyPlan: plan._id,
        ...t,
      }))
    );
  }

  const tasks = await StudyTask.find({ user: req.user._id }).sort({ createdAt: 1 });
  res.status(201).json({ success: true, plan, tasks });
});

module.exports = {
  getTasks,
  createTask,
  updateTask,
  rescheduleIncomplete,
  deleteTask,
  generatePlan,
};
