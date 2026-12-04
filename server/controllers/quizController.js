const { Quiz, QuizAttempt, StudySession } = require('../models');
const { generateStructuredJson } = require('../services/ai/geminiClient');
const { buildQuizPrompt, validateQuizPayload } = require('../services/ai/quizPrompts');
const { resolveSelectedMaterials, buildCombinedContext } = require('../services/documents/materialResolver');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const ALLOWED_COUNTS = new Set([5, 10, 15, 20]);
const ALLOWED_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);
const MAX_QUIZ_CONTEXT = env.aiProvider === 'groq' ? 5000 : 14000;

function sanitizeQuizForAttempt(quiz) {
  return {
    _id: quiz._id,
    material: quiz.material,
    materialName: quiz.materialName,
    subjectName: quiz.subjectName,
    difficulty: quiz.difficulty,
    questionCount: quiz.questions.length,
    questions: quiz.questions.map((q, idx) => ({
      index: idx,
      question: q.question,
      options: q.options,
      topic: q.topic,
    })),
    createdAt: quiz.createdAt,
  };
}

// POST /api/quizzes/generate
const generateQuiz = asyncHandler(async (req, res) => {
  const {
    selectionMode,
    materialId,
    materialIds,
    folderId,
    subjectId,
    difficulty = 'Medium',
    questionCount = 5,
  } = req.body;

  if (!materialId && !(Array.isArray(materialIds) && materialIds.length) && !folderId && !subjectId) {
    throw new ApiError(400, 'Please select a study file, multiple files, or a folder.');
  }

  const count = Number(questionCount);
  if (!ALLOWED_COUNTS.has(count)) {
    throw new ApiError(400, 'Number of questions must be 5, 10, 15, or 20.');
  }

  if (!ALLOWED_DIFFICULTIES.has(difficulty)) {
    throw new ApiError(400, 'Difficulty must be Easy, Medium, or Hard.');
  }

  const resolved = await resolveSelectedMaterials({
    userId: req.user._id,
    selectionMode,
    materialId,
    materialIds,
    folderId,
    subjectId,
  });

  if (resolved.readyMaterials.length === 0) {
    return res.json({
      success: true,
      insufficientContent: true,
      message:
        resolved.skippedFiles.length > 0
          ? `Selected files could not be processed: ${resolved.skippedFiles.join(', ')}`
          : 'No processed study materials were found in your selection.',
    });
  }

  const contextText = await buildCombinedContext({
    userId: req.user._id,
    readyMaterials: resolved.readyMaterials,
    maxChars: MAX_QUIZ_CONTEXT,
  });

  if (contextText.length < 120) {
    return res.json({
      success: true,
      insufficientContent: true,
      message:
        'The selected material does not contain enough extracted text to generate a reliable quiz. Try uploading more detailed notes.',
    });
  }

  const primaryMat = resolved.readyMaterials[0];
  const prompt = buildQuizPrompt({
    documentName: resolved.label || primaryMat.originalFileName,
    difficulty,
    count,
    contextText,
  });

  const raw = await generateStructuredJson({
    prompt,
    systemInstruction:
      'Generate strictly grounded MCQs from the provided student notes only. Never invent unsupported facts. Output valid JSON only.',
    temperature: 0.3,
  });

  const validated = validateQuizPayload(raw);

  if (!validated.enoughInfo) {
    return res.json({
      success: true,
      insufficientContent: true,
      message: validated.insufficientMessage,
    });
  }

  const quiz = await Quiz.create({
    user: req.user._id,
    material: primaryMat._id,
    materialName: resolved.label || primaryMat.originalFileName,
    subjectName: primaryMat.subjectName || 'GENERAL',
    difficulty,
    questionCount: validated.questions.length,
    questions: validated.questions,
  });

  res.status(201).json({
    success: true,
    insufficientContent: false,
    skippedFiles: resolved.skippedFiles,
    quiz: sanitizeQuizForAttempt(quiz),
  });
});

// GET /api/quizzes/:id
const getQuizById = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findOne({ _id: req.params.id, user: req.user._id });
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.');
  }
  res.json({ success: true, quiz: sanitizeQuizForAttempt(quiz) });
});

// POST /api/quizzes/:id/submit
const submitQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findOne({ _id: req.params.id, user: req.user._id });
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.');
  }

  const submittedAnswers = Array.isArray(req.body.answers) ? req.body.answers : [];
  const totalQuestions = quiz.questions.length;
  let correctCount = 0;
  const mistakeCountByTopic = new Map();
  const detailedAnswers = [];
  const review = [];

  for (let i = 0; i < totalQuestions; i += 1) {
    const q = quiz.questions[i];
    const rawAns = submittedAnswers[i];
    const selectedIndex =
      rawAns !== null && rawAns !== undefined && Number.isInteger(Number(rawAns))
        ? Number(rawAns)
        : -1;
    const isCorrect = selectedIndex === q.correctIndex;

    if (isCorrect) {
      correctCount += 1;
    } else {
      const topic = q.topic || 'General';
      mistakeCountByTopic.set(topic, (mistakeCountByTopic.get(topic) || 0) + 1);
    }

    detailedAnswers.push({ questionIndex: i, selectedIndex, isCorrect });
    review.push({
      index: i,
      question: q.question,
      options: q.options,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
      topic: q.topic,
    });
  }

  const incorrectCount = totalQuestions - correctCount;
  const scorePercent = Math.round((correctCount / totalQuestions) * 100);

  const mistakeTopics = [...mistakeCountByTopic.entries()]
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count);

  const weakTopics = mistakeTopics.map((m) => m.topic);

  const attempt = await QuizAttempt.create({
    user: req.user._id,
    quiz: quiz._id,
    material: quiz.material,
    materialName: quiz.materialName,
    difficulty: quiz.difficulty,
    totalQuestions,
    correctCount,
    incorrectCount,
    scorePercent,
    answers: detailedAnswers,
    mistakeTopics,
    weakTopics,
  });

  await StudySession.create({
    user: req.user._id,
    subjectName: quiz.subjectName,
    material: quiz.material,
    activityType: 'quiz',
    activityLabel: `Quiz · ${quiz.materialName} (${scorePercent}%)`,
    durationMinutes: Math.max(5, Math.round(totalQuestions * 1.5)),
  });

  res.status(201).json({
    success: true,
    attempt,
    review,
  });
});

// GET /api/quizzes/attempts
const getQuizAttempts = asyncHandler(async (req, res) => {
  const attempts = await QuizAttempt.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(15);
  res.json({ success: true, attempts });
});

module.exports = {
  generateQuiz,
  getQuizById,
  submitQuiz,
  getQuizAttempts,
};
