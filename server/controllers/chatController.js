const {
  ChatSession,
  ChatMessage,
  Material,
  StudySession,
  YouTubeRecommendationHistory,
} = require('../models');
const { retrieveRelevantChunks } = require('../services/rag/retrieval');
const { resolveSelectedMaterials } = require('../services/documents/materialResolver');
const { generateStructuredJson } = require('../services/ai/geminiClient');
const { stripMarkdownSymbols } = require('../services/ai/studyPrompts');
const { searchYouTubeResources } = require('../services/youtube/youtubeService');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/chat/sessions
const getSessions = asyncHandler(async (req, res) => {
  const sessions = await ChatSession.find({ user: req.user._id })
    .sort({ lastMessageAt: -1 })
    .limit(20);
  res.json({ success: true, sessions });
});

// POST /api/chat/sessions
const createSession = asyncHandler(async (req, res) => {
  const { title = 'Study Notes Chat', scope = 'selected', materialId = null } = req.body;

  let validMaterialId = null;
  if (scope === 'selected' && materialId) {
    const mat = await Material.findOne({ _id: materialId, user: req.user._id });
    if (!mat) throw new ApiError(404, 'Selected material not found.');
    validMaterialId = mat._id;
  }

  const session = await ChatSession.create({
    user: req.user._id,
    title: String(title).trim().slice(0, 120) || 'Study Notes Chat',
    scope: scope === 'all' ? 'all' : 'selected',
    material: validMaterialId,
  });

  res.status(201).json({ success: true, session });
});

// GET /api/chat/sessions/:id/messages
const getSessionMessages = asyncHandler(async (req, res) => {
  const session = await ChatSession.findOne({ _id: req.params.id, user: req.user._id });
  if (!session) {
    throw new ApiError(404, 'Chat session not found.');
  }

  const messages = await ChatMessage.find({
    session: session._id,
    user: req.user._id,
  }).sort({ createdAt: 1 });

  res.json({ success: true, session, messages });
});

// DELETE /api/chat/sessions/:id
const deleteSession = asyncHandler(async (req, res) => {
  const session = await ChatSession.findOne({ _id: req.params.id, user: req.user._id });
  if (!session) {
    throw new ApiError(404, 'Chat session not found.');
  }

  await ChatMessage.deleteMany({ session: session._id, user: req.user._id });
  await ChatSession.deleteOne({ _id: session._id, user: req.user._id });

  res.json({ success: true, message: 'Chat session deleted.' });
});

// POST /api/chat/ask
const askNotes = asyncHandler(async (req, res) => {
  const {
    question,
    sessionId,
    scope = 'selected',
    selectionMode,
    materialId = null,
    materialIds = null,
    folderId = null,
    subjectId = null,
  } = req.body;

  const cleanQuestion = String(question || '').trim();
  if (!cleanQuestion) {
    throw new ApiError(400, 'Please enter a question to ask your notes.');
  }

  let session;
  if (sessionId) {
    session = await ChatSession.findOne({ _id: sessionId, user: req.user._id });
    if (!session) throw new ApiError(404, 'Chat session not found.');
  }

  const resolvedScope = scope === 'all' ? 'all' : 'selected';
  const startTeaching = /^(start|start teaching|begin|teach me|start learning|padhai shuru|shuru karo|notes se padhai|teach me from my notes)[.!\s]*$/i.test(cleanQuestion);
  const continueTeaching = /^(next|next topic|continue|go on|aage|aage padhao|next please)[.!\s]*$/i.test(cleanQuestion);
  const guidedStudy = startTeaching || continueTeaching;
  let targetMaterialIds = null;
  let primaryMaterialId = null;

  if (resolvedScope === 'selected') {
    if (
      selectionMode === 'multiple' ||
      selectionMode === 'folder' ||
      (Array.isArray(materialIds) && materialIds.length > 0) ||
      folderId ||
      subjectId ||
      materialId
    ) {
      const resolved = await resolveSelectedMaterials({
        userId: req.user._id,
        selectionMode,
        materialId,
        materialIds,
        folderId,
        subjectId,
      });
      targetMaterialIds = resolved.readyMaterials.map((m) => m._id);
      primaryMaterialId = targetMaterialIds[0] || null;
    } else if (session?.material) {
      targetMaterialIds = [session.material];
      primaryMaterialId = session.material;
    }
  }

  if (!session) {
    session = await ChatSession.create({
      user: req.user._id,
      title: cleanQuestion.slice(0, 60),
      scope: resolvedScope,
      material: primaryMaterialId,
    });
  }

  const asksForYouTube = /\b(youtube|video|videos|playlist|playlists|channel|channels|tutorial|tutorials|lecture|lectures)\b/i.test(
    cleanQuestion
  );

  let priorMessages = [];
  if (guidedStudy && session) {
    priorMessages = await ChatMessage.find({ session: session._id, user: req.user._id })
      .sort({ createdAt: -1 }).limit(12).lean();
    priorMessages.reverse();
  }

  let retrieved = [];
  const coveredPages = continueTeaching
    ? priorMessages
        .filter((message) => message.role === 'assistant')
        .flatMap((message) => message.sources || [])
        .filter((source) => !targetMaterialIds?.length || !source.material || targetMaterialIds.some((id) => String(id) === String(source.material)))
        .map((source) => Number(source.pageNumber) || 0)
    : [];
  // Page numbers are only a useful continuation cursor for one selected file;
  // in a folder or all-notes scope each document has its own page sequence.
  const lastCoveredPage = resolvedScope === 'selected' && targetMaterialIds?.length === 1
    ? Math.max(0, ...coveredPages)
    : 0;
  if (resolvedScope === 'all' || (Array.isArray(targetMaterialIds) && targetMaterialIds.length > 0)) {
    retrieved = await retrieveRelevantChunks({
      userId: req.user._id,
      query: guidedStudy ? '' : cleanQuestion,
      materialIds: resolvedScope === 'all' ? null : targetMaterialIds,
      topK: env.aiProvider === 'groq' ? 3 : 5,
      broad: guidedStudy,
      afterPage: lastCoveredPage,
    });
  }

  // If no chunks exist AND student is not asking for YouTube resources, return honest not-found
  if (retrieved.length === 0 && !asksForYouTube) {
    const userMessage = await ChatMessage.create({
      user: req.user._id,
      session: session._id,
      role: 'user',
      content: cleanQuestion,
    });
    const assistantMessage = await ChatMessage.create({
      user: req.user._id,
      session: session._id,
      role: 'assistant',
      foundInNotes: false,
      content:
        'No extracted study text was found in your selected scope. Please upload a text-based PDF, DOCX, or PPTX first, or switch scope to All My Notes.',
      sources: [],
      recommendations: [],
    });

    session.lastMessageAt = new Date();
    await session.save();

    return res.status(201).json({
      success: true,
      session,
      userMessage,
      assistantMessage,
    });
  }

  const excerptsBlock = retrieved.length
    ? retrieved
        .map(
          (chunk, idx) =>
            `[Excerpt ${idx}] Document: ${chunk.documentName} | Unit: ${chunk.unitName || 'General'} | Page: ${chunk.pageNumber}\n${chunk.content}`
        )
        .join('\n\n---\n\n')
    : 'No uploaded notes excerpts in this request.';

  const userPreferredLang = req.user.preferredLanguage || 'English';

  const previousStudy = priorMessages.length
    ? priorMessages.map((message) => `${message.role}: ${message.content}`).join('\n')
    : 'No earlier study conversation.';
  const guidedInstruction = startTeaching
    ? 'The student said START. Teach the first major topic found in the provided excerpts as a patient teacher. Begin with a simple roadmap, then teach the first concept.'
    : continueTeaching
    ? 'The student said NEXT. Continue with the next not-yet-taught topic from the excerpts, using the prior conversation and source pages to avoid repeating already taught material. If all excerpts were covered, teach the next useful subtopic from the available excerpts.'
    : '';

  const prompt = `You are AI Study Copilot helping an MCA/college student.

Rules:
1. If the student asks a subject/notes question, base your answer strictly on the Excerpts below. Do NOT invent facts outside the excerpts. If the answer is not in the excerpts (and they didn't solely ask for YouTube links), set "foundInNotes": false and clearly say it was not found in their uploaded notes.
2. If the student asks for YouTube videos, playlists, or channels (or asks to learn a topic AND suggests videos), set "wantsYouTube": true and generate 1-3 focused YouTube search queries in "youtubeQueries" tailored to beginner-friendly tutorials and their preferred language (${userPreferredLang}, or Hindi/Hinglish/English if mentioned in the question).
3. If the student asks for Hinglish, write "answer" in natural Hinglish; otherwise write in clear English.
4. Teach like a patient, effective classroom teacher. For normal or detailed study questions, give a clear, point-wise explanation (use numbered points 1., 2., 3. with plain-text section titles): explain the idea in plain language, define important terms, walk through how/why it works, and include a relevant concrete example. End with a short recap or one quick check-your-understanding question. Keep an explicitly requested short/marks answer concise.
5. Formatting rule (VERY IMPORTANT): Write "answer" in clean plain text only. Do NOT use Markdown symbols like **, *, ###, ##, \`\`, or --- anywhere in your answer.
6. ${guidedInstruction || 'Answer the exact question and use a concrete example when it helps understanding.'} For guided teaching, select topics only from the uploaded excerpts, explain them fully, and do not just list headings.

Excerpts:
${excerptsBlock}

Student Question: "${cleanQuestion}"
Previous study conversation (use for continuity only):
${previousStudy}

Return strictly valid JSON:
{
  "foundInNotes": true,
  "answer": "Detailed teacher-style answer grounded in notes, with a clear explanation and relevant example",
  "usedIndices": [0],
  "wantsYouTube": ${asksForYouTube},
  "youtubeLanguage": "English | Hindi | Hinglish",
  "youtubeQueries": [
    {
      "query": "beginner friendly search query",
      "type": "video | playlist | channel",
      "relevance": "1-sentence explanation of why this helps"
    }
  ]
}`;

  const aiResult = await generateStructuredJson({
    prompt,
    systemInstruction:
      'You are a strict RAG academic assistant and study resource guide. Never fabricate YouTube URLs or claim unmentioned facts are in notes. Output valid JSON only.',
    temperature: 0.25,
  });

  if (!aiResult || typeof aiResult.answer !== 'string' || !aiResult.answer.trim()) {
    throw new ApiError(502, 'AI returned an invalid chat response. Please retry.');
  }

  const foundInNotes = retrieved.length > 0 ? Boolean(aiResult.foundInNotes) : asksForYouTube;
  const usedIndices = Array.isArray(aiResult.usedIndices) ? aiResult.usedIndices : [];

  const sources = [];
  const seenKeys = new Set();
  if (foundInNotes && retrieved.length > 0) {
    const indicesToUse = usedIndices.length > 0 ? usedIndices : [0];
    for (const idx of indicesToUse) {
      const ch = retrieved[idx];
      if (!ch) continue;
      const key = `${ch.documentName}:${ch.pageNumber}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      sources.push({
        material: ch.materialId,
        documentName: ch.documentName,
        pageNumber: ch.pageNumber,
        sectionTitle: ch.sectionTitle,
      });
    }
  }

  let recommendations = [];
  if (aiResult.wantsYouTube || asksForYouTube) {
    const queries =
      Array.isArray(aiResult.youtubeQueries) && aiResult.youtubeQueries.length > 0
        ? aiResult.youtubeQueries
        : [{ query: cleanQuestion, type: 'video', relevance: 'Relevant learning resource for your question.' }];
    const ytLang = aiResult.youtubeLanguage || userPreferredLang;
    recommendations = await searchYouTubeResources(queries, ytLang);

    if (recommendations.length > 0) {
      await YouTubeRecommendationHistory.create({
        user: req.user._id,
        queryText: cleanQuestion,
        language: ytLang,
        recommendations,
      });
    }
  }

  const userMessage = await ChatMessage.create({
    user: req.user._id,
    session: session._id,
    role: 'user',
    content: cleanQuestion,
  });

  const assistantMessage = await ChatMessage.create({
    user: req.user._id,
    session: session._id,
    role: 'assistant',
    foundInNotes,
    content: stripMarkdownSymbols(aiResult.answer),
    sources,
    recommendations,
  });

  session.lastMessageAt = new Date();
  await session.save();

  await StudySession.create({
    user: req.user._id,
    material: primaryMaterialId,
    activityType: 'chat',
    activityLabel: `Ask My Notes · ${cleanQuestion.slice(0, 50)}`,
    durationMinutes: 10,
  });

  return res.status(201).json({
    success: true,
    session,
    userMessage,
    assistantMessage,
  });
});

module.exports = {
  getSessions,
  createSession,
  getSessionMessages,
  deleteSession,
  askNotes,
};
