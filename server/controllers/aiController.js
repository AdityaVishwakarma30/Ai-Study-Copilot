const crypto = require('crypto');
const {
  Material,
  Summary,
  ImportantQuestionSet,
  Flashcard,
  StudySession,
  Subject,
  CodeExplanationHistory,
} = require('../models');
const { generateStructuredJson } = require('../services/ai/geminiClient');
const { resolveSelectedMaterials, buildCombinedContext } = require('../services/documents/materialResolver');
const {
  buildExplanationPrompt,
  validateExplanationPayload,
  buildSummaryPrompt,
  validateSummaryPayload,
  buildQuestionsPrompt,
  validateQuestionsPayload,
  buildFlashcardsPrompt,
  validateFlashcardsPayload,
} = require('../services/ai/studyPrompts');
const {
  SUPPORTED_CODE_LANGUAGES,
  buildCodeExplainPrompt,
  validateCodeExplainPayload,
  buildCodeLineDetailPrompt,
  validateCodeLineDetailPayload,
} = require('../services/ai/codePrompts');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const MAX_CONTEXT_CHARS = env.aiProvider === 'groq' ? 4500 : 12000;

async function getSelectionContext(userId, body) {
  const { selectionMode, materialId, materialIds, folderId, subjectId } = body || {};
  const resolved = await resolveSelectedMaterials({
    userId,
    selectionMode,
    materialId,
    materialIds,
    folderId,
    subjectId,
  });

  if (resolved.materials.length > 0 && resolved.readyMaterials.length === 0) {
    throw new ApiError(
      400,
      `None of the selected files could be processed: ${resolved.skippedFiles.join(', ')}`
    );
  }

  const contextText = await buildCombinedContext({
    userId,
    readyMaterials: resolved.readyMaterials,
    maxChars: MAX_CONTEXT_CHARS,
  });

  return {
    material: resolved.readyMaterials[0] || null,
    readyMaterials: resolved.readyMaterials,
    skippedFiles: resolved.skippedFiles,
    selectionLabel: resolved.label,
    contextText,
  };
}

// POST /api/ai/explain
const explainTopic = asyncHandler(async (req, res) => {
  const {
    topic,
    question,
    previousTopic = '',
    mode = 'Exam-ready',
    language = 'English',
    length = 'Detailed',
  } = req.body;

  const rawTopic = String(topic || question || '').trim();
  const guidedStart = /^(start|begin|teach me|start teaching|start learning|padhai shuru|shuru karo)[.!\s]*$/i.test(rawTopic);
  const guidedNext = /^(next|next topic|continue|go on|aage|aage padhao)[.!\s]*$/i.test(rawTopic);
  const cleanTopic = guidedStart
    ? 'the first major topic in the selected study material'
    : guidedNext
    ? 'the next not-yet-explained topic in the selected study material'
    : rawTopic;
  if (!cleanTopic) {
    throw new ApiError(400, 'Please enter a topic or question to explain.');
  }

  const { material, selectionLabel, skippedFiles, contextText } = await getSelectionContext(
    req.user._id,
    req.body
  );

  const prompt = buildExplanationPrompt({
    topic: cleanTopic,
    question: guidedStart
      ? 'Identify the first important concept actually present in the selected PDF/notes and teach it from the beginning.'
      : guidedNext
      ? `Continue from the next important concept in the selected PDF/notes. Avoid repeating this already explained topic: ${String(previousTopic || 'none')}.`
      : question ? String(question).trim() : '',
    mode,
    language,
    length,
    contextText,
  });

  const raw = await generateStructuredJson({
    prompt,
    systemInstruction: 'You are AI Study Copilot, a clear, accurate academic tutor. Output valid JSON only.',
  });
  const explanation = validateExplanationPayload(raw);

  await StudySession.create({
    user: req.user._id,
    subjectName: material?.subjectName || 'General',
    material: material?._id || null,
    activityType: 'study_room',
    activityLabel: `Study Room · ${explanation.title} (${mode})`,
    durationMinutes: 15,
  });

  res.json({
    success: true,
    skippedFiles,
    explanation: {
      ...explanation,
      subject: material?.subjectName || 'General',
      materialName: selectionLabel || material?.originalFileName || 'General Syllabus',
      mode,
      language,
    },
  });
});

// POST /api/ai/summarize
const summarizeMaterial = asyncHandler(async (req, res) => {
  const { summaryType = 'short', language = 'English', forceRegenerate = false } = req.body;
  const chosenLang = language === 'Hinglish' ? 'Hinglish' : 'English';

  const {
    material,
    readyMaterials,
    skippedFiles,
    selectionLabel,
    contextText,
  } = await getSelectionContext(req.user._id, req.body);

  if (!readyMaterials.length || !contextText) {
    throw new ApiError(400, 'Please select at least one processed study material or folder to summarize.');
  }

  if (!forceRegenerate && readyMaterials.length === 1) {
    const langFilter =
      chosenLang === 'Hinglish'
        ? { language: 'Hinglish' }
        : { $or: [{ language: 'English' }, { language: { $exists: false } }] };

    const existing = await Summary.findOne({
      user: req.user._id,
      material: material._id,
      summaryType,
      ...langFilter,
    }).sort({ createdAt: -1 });
    if (existing) {
      return res.json({ success: true, summary: existing, cached: true, skippedFiles });
    }
  }

  const prompt = buildSummaryPrompt({
    documentName: selectionLabel || material.originalFileName,
    summaryType,
    language: chosenLang,
    contextText,
  });

  const raw = await generateStructuredJson({
    prompt,
    systemInstruction: 'You summarize academic notes accurately for college students. Output valid JSON only.',
  });
  const validatedContent = validateSummaryPayload(raw, summaryType);

  const saved = await Summary.create({
    user: req.user._id,
    material: material._id,
    summaryType,
    language: chosenLang,
    title: `${selectionLabel || material.originalFileName} — ${summaryType}`,
    content: validatedContent,
  });

  await StudySession.create({
    user: req.user._id,
    subjectName: material.subjectName,
    material: material._id,
    activityType: 'summary',
    activityLabel: `Summarized ${selectionLabel} (${summaryType})`,
    durationMinutes: 10,
  });

  res.status(201).json({ success: true, summary: saved, skippedFiles });
});

// GET /api/ai/summaries
const getSummaries = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.materialId) filter.material = req.query.materialId;
  const summaries = await Summary.find(filter).sort({ createdAt: -1 }).limit(20);
  res.json({ success: true, summaries });
});

// POST /api/ai/questions
const generateQuestions = asyncHandler(async (req, res) => {
  const {
    subject = 'General',
    moduleUnit = 'General',
    topic,
    questionType = 'All',
    count = 5,
  } = req.body;

  const { material, selectionLabel, skippedFiles, contextText } = await getSelectionContext(
    req.user._id,
    req.body
  );
  const resolvedTopic = (topic || selectionLabel || material?.moduleUnit || material?.title || '').trim();
  if (!resolvedTopic) {
    throw new ApiError(400, 'Please enter a topic or select study material.');
  }

  const safeCount = Math.min(Math.max(Number(count) || 5, 1), 15);
  const resolvedSubject = (material?.subjectName || subject || 'General').trim().toUpperCase();

  const prompt = buildQuestionsPrompt({
    subject: resolvedSubject,
    moduleUnit,
    topic: resolvedTopic,
    questionType,
    count: safeCount,
    contextText,
  });

  const raw = await generateStructuredJson({
    prompt,
    systemInstruction: 'Generate written university exam questions only (never MCQs). Output valid JSON only.',
  });
  const questions = validateQuestionsPayload(raw);

  const linkedSubject = await Subject.findOne({ user: req.user._id, name: resolvedSubject });

  const questionSet = await ImportantQuestionSet.create({
    user: req.user._id,
    subject: linkedSubject?._id || null,
    subjectName: resolvedSubject,
    material: material?._id || null,
    moduleUnit,
    topic: resolvedTopic,
    questionType,
    questions,
  });

  await StudySession.create({
    user: req.user._id,
    subjectName: resolvedSubject,
    material: material?._id || null,
    activityType: 'questions',
    activityLabel: `Important Questions · ${resolvedTopic}`,
    durationMinutes: 15,
  });

  res.status(201).json({ success: true, questionSet, skippedFiles });
});

// GET /api/ai/questions
const getQuestionSets = asyncHandler(async (req, res) => {
  const sets = await ImportantQuestionSet.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(15);
  res.json({ success: true, questionSets: sets });
});

// POST /api/ai/flashcards/generate
const generateFlashcards = asyncHandler(async (req, res) => {
  const { subject = 'General', topic, count = 6 } = req.body;

  const { material, selectionLabel, skippedFiles, contextText } = await getSelectionContext(
    req.user._id,
    req.body
  );
  const resolvedTopic = (topic || selectionLabel || material?.moduleUnit || material?.title || '').trim();
  if (!resolvedTopic && !contextText) {
    throw new ApiError(400, 'Please select a material or enter a topic for flashcards.');
  }

  const safeCount = Math.min(Math.max(Number(count) || 6, 1), 15);
  const resolvedSubject = (material?.subjectName || subject || 'General').trim().toUpperCase();

  const prompt = buildFlashcardsPrompt({
    subject: resolvedSubject,
    topic: resolvedTopic || material.originalFileName,
    count: safeCount,
    contextText,
  });

  const raw = await generateStructuredJson({
    prompt,
    systemInstruction: 'Create concise active-recall flashcards for college revision. Output valid JSON only.',
  });
  const cards = validateFlashcardsPayload(raw);

  const linkedSubject = await Subject.findOne({ user: req.user._id, name: resolvedSubject });

  const created = await Flashcard.insertMany(
    cards.map((c) => ({
      user: req.user._id,
      subject: linkedSubject?._id || null,
      subjectName: resolvedSubject,
      material: material?._id || null,
      topic: c.topic,
      front: c.front,
      back: c.back,
      difficulty: c.difficulty,
    }))
  );

  await StudySession.create({
    user: req.user._id,
    subjectName: resolvedSubject,
    material: material?._id || null,
    activityType: 'flashcards',
    activityLabel: `Generated ${created.length} flashcards (${resolvedTopic || resolvedSubject})`,
    durationMinutes: 10,
  });

  res.status(201).json({ success: true, flashcards: created, skippedFiles });
});

// GET /api/ai/flashcards
const getFlashcards = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.subject && req.query.subject !== 'All') {
    filter.subjectName = String(req.query.subject).trim().toUpperCase();
  }
  const flashcards = await Flashcard.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, flashcards });
});

// PATCH /api/ai/flashcards/:id
const updateFlashcard = asyncHandler(async (req, res) => {
  const card = await Flashcard.findOne({ _id: req.params.id, user: req.user._id });
  if (!card) {
    throw new ApiError(404, 'Flashcard not found.');
  }

  const { difficulty, saved } = req.body;
  if (difficulty !== undefined) {
    card.difficulty = difficulty;
    card.reviewCount += 1;
    card.lastReviewedAt = new Date();
  }
  if (saved !== undefined) {
    card.saved = Boolean(saved);
  }

  await card.save();
  res.json({ success: true, flashcard: card });
});

// DELETE /api/ai/flashcards/:id
const deleteFlashcard = asyncHandler(async (req, res) => {
  const deleted = await Flashcard.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!deleted) {
    throw new ApiError(404, 'Flashcard not found.');
  }
  res.json({ success: true, message: 'Flashcard deleted.' });
});

// POST /api/ai/code-explain
const explainCode = asyncHandler(async (req, res) => {
  const {
    code,
    programmingLanguage = 'Auto Detect Language',
    explanationLanguage = 'English',
  } = req.body;

  const cleanCode = String(code || '').trimEnd();
  if (!cleanCode.trim()) {
    throw new ApiError(400, 'Please paste or write some code to explain.');
  }
  if (cleanCode.length > 6000) {
    throw new ApiError(400, 'Code snippet is too long (max 6000 characters).');
  }
  if (!SUPPORTED_CODE_LANGUAGES.has(programmingLanguage)) {
    throw new ApiError(400, 'Unsupported programming or query language selected.');
  }

  const expLang = explanationLanguage === 'Hinglish' ? 'Hinglish' : 'English';
  const codeHash = crypto.createHash('sha256').update(cleanCode).digest('hex');

  // Return cached explanation if identical code + language + preference was already analyzed
  const cached = await CodeExplanationHistory.findOne({
    user: req.user._id,
    codeHash,
    programmingLanguage,
    explanationLanguage: expLang,
  }).lean();

  if (cached?.result) {
    return res.json({
      success: true,
      cached: true,
      result: cached.result,
    });
  }

  const prompt = buildCodeExplainPrompt({
    code: cleanCode,
    programmingLanguage,
    explanationLanguage: expLang,
  });

  const raw = await generateStructuredJson({
    prompt,
    systemInstruction:
      'You are a patient, beginner-friendly coding & database tutor. Statically analyze code without executing it. Output valid JSON only.',
    temperature: 0.25,
  });

  const validated = validateCodeExplainPayload(raw, cleanCode, programmingLanguage);
  const result = {
    ...validated,
    programmingLanguage,
    explanationLanguage: expLang,
  };

  await CodeExplanationHistory.findOneAndUpdate(
    {
      user: req.user._id,
      codeHash,
      programmingLanguage,
      explanationLanguage: expLang,
    },
    {
      $set: {
        detectedLanguage: result.detectedLanguage,
        result,
      },
    },
    { upsert: true }
  );

  await StudySession.create({
    user: req.user._id,
    subjectName: (result.detectedLanguage || programmingLanguage).toUpperCase(),
    activityType: 'code_explainer',
    activityLabel: `Live Code Explainer · ${result.detectedLanguage || programmingLanguage}`,
    durationMinutes: 10,
  });

  res.json({
    success: true,
    cached: false,
    result,
  });
});

// POST /api/ai/code-explain-line
const explainCodeLine = asyncHandler(async (req, res) => {
  const {
    code,
    lineNumber,
    lineText,
    programmingLanguage = 'Java',
    explanationLanguage = 'English',
  } = req.body;

  const cleanCode = String(code || '').trim();
  const cleanLine = String(lineText || '').trim();
  const num = Number(lineNumber);

  if (!cleanCode || !cleanLine || !num) {
    throw new ApiError(400, 'Code, lineNumber, and lineText are required.');
  }

  const prompt = buildCodeLineDetailPrompt({
    code: cleanCode.slice(0, 4500),
    lineNumber: num,
    lineText: cleanLine,
    programmingLanguage,
    explanationLanguage: explanationLanguage === 'Hinglish' ? 'Hinglish' : 'English',
  });

  const raw = await generateStructuredJson({
    prompt,
    systemInstruction: 'You explain individual lines of code clearly for beginners. Output valid JSON only.',
    temperature: 0.25,
  });

  const detail = validateCodeLineDetailPayload(raw, num);
  res.json({ success: true, detail });
});

module.exports = {
  explainTopic,
  summarizeMaterial,
  getSummaries,
  generateQuestions,
  getQuestionSets,
  generateFlashcards,
  getFlashcards,
  updateFlashcard,
  deleteFlashcard,
  explainCode,
  explainCodeLine,
};
