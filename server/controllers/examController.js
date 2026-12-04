const { Exam, Subject } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

function formatExam(exam) {
  const now = new Date();
  const diffMs = new Date(exam.examDate).getTime() - now.getTime();
  const daysLeft = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  return {
    id: exam._id,
    _id: exam._id,
    subject: exam.subjectName,
    subjectId: exam.subject,
    title: exam.title,
    date: new Date(exam.examDate).toISOString().split('T')[0],
    examDate: exam.examDate,
    daysLeft,
    syllabusUnits: exam.syllabusUnits,
    readiness: exam.readiness,
  };
}

// GET /api/exams
const getExams = asyncHandler(async (req, res) => {
  const exams = await Exam.find({ user: req.user._id }).sort({ examDate: 1 });
  res.json({ success: true, exams: exams.map(formatExam) });
});

// POST /api/exams
const createExam = asyncHandler(async (req, res) => {
  const { subjectName, subject, title, examDate, date, syllabusUnits } = req.body;
  const resolvedSubject = subjectName || subject;
  const resolvedDate = examDate || date;

  if (!resolvedSubject || !title || !resolvedDate) {
    throw new ApiError(400, 'Subject, exam title, and exam date are required.');
  }

  const parsedDate = new Date(resolvedDate);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new ApiError(400, 'Invalid exam date.');
  }

  const linkedSubject = await Subject.findOne({
    user: req.user._id,
    name: String(resolvedSubject).trim().toUpperCase(),
  });

  const exam = await Exam.create({
    user: req.user._id,
    subject: linkedSubject ? linkedSubject._id : null,
    subjectName: String(resolvedSubject).trim().toUpperCase(),
    title: String(title).trim(),
    examDate: parsedDate,
    syllabusUnits: Array.isArray(syllabusUnits) ? syllabusUnits : [],
  });

  res.status(201).json({ success: true, exam: formatExam(exam) });
});

// PATCH /api/exams/:id
const updateExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findOne({ _id: req.params.id, user: req.user._id });
  if (!exam) {
    throw new ApiError(404, 'Exam not found.');
  }

  const { title, examDate, date, readiness, syllabusUnits } = req.body;
  if (title !== undefined) exam.title = String(title).trim();
  if (examDate || date) {
    const parsed = new Date(examDate || date);
    if (Number.isNaN(parsed.getTime())) throw new ApiError(400, 'Invalid exam date.');
    exam.examDate = parsed;
  }
  if (readiness !== undefined) exam.readiness = Number(readiness);
  if (Array.isArray(syllabusUnits)) exam.syllabusUnits = syllabusUnits;

  await exam.save();
  res.json({ success: true, exam: formatExam(exam) });
});

// DELETE /api/exams/:id
const deleteExam = asyncHandler(async (req, res) => {
  const deleted = await Exam.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!deleted) {
    throw new ApiError(404, 'Exam not found.');
  }
  res.json({ success: true, message: 'Exam deleted.' });
});

module.exports = { getExams, createExam, updateExam, deleteExam, formatExam };
