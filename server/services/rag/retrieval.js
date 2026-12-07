const { DocumentChunk, Material } = require('../../models');
const { generateEmbedding } = require('../ai/geminiClient');
const env = require('../../config/env');

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'of', 'to', 'in',
  'for', 'with', 'from', 'by', 'as', 'this', 'that', 'what', 'how', 'why',
  'explain', 'give', 'me', 'my', 'notes', 'pdf', 'chapter', 'unit', 'module',
  'short', 'answer', 'marks', 'hinglish', 'in', 'are', 'was', 'were', 'can',
]);

function tokenize(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

function cosineSimilarity(vecA = [], vecB = []) {
  if (!vecA.length || !vecB.length || vecA.length !== vecB.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i += 1) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function keywordScore(queryTokens, content) {
  if (!queryTokens.length || !content) return 0;
  const lower = content.toLowerCase();
  let hits = 0;
  for (const token of queryTokens) {
    if (lower.includes(token)) hits += 1;
  }
  return hits / queryTokens.length;
}

/**
 * Retrieve top-K relevant chunks strictly owned by `userId`.
 */
async function retrieveRelevantChunks({
  userId,
  query,
  materialId = null,
  materialIds = null,
  topK = 5,
  broad = false,
  afterPage = 0,
}) {
  const filter = { user: userId };
  if (Array.isArray(materialIds) && materialIds.length > 0) {
    filter.material = { $in: materialIds };
  } else if (materialId) {
    filter.material = materialId;
  }

  let chunks = await DocumentChunk.find(filter)
    .select('material chunkIndex content pageNumber sectionTitle embedding')
    .lean();

  if (broad && afterPage > 0) {
    const laterChunks = chunks.filter((chunk) => (chunk.pageNumber || 1) > afterPage);
    if (laterChunks.length) chunks = laterChunks;
  }

  if (!chunks.length) {
    return [];
  }

  // Try generating a query embedding only if chunks have stored embeddings and API key is configured
  let queryEmbedding = [];
  const hasAnyEmbeddings = chunks.some((c) => Array.isArray(c.embedding) && c.embedding.length > 0);
  if (!broad && hasAnyEmbeddings && env.geminiApiKey) {
    try {
      queryEmbedding = await generateEmbedding(query);
    } catch {
      queryEmbedding = [];
    }
  }

  const queryTokens = broad ? [] : tokenize(query);

  // For "start/next" teaching requests there is no useful search phrase.
  // Walk the document in its original chunk order instead of returning an
  // arbitrary set of zero-score chunks.
  if (broad) {
    chunks.sort((a, b) => (a.chunkIndex || 0) - (b.chunkIndex || 0));
  }

  const scored = chunks.map((ch) => {
    const kw = keywordScore(queryTokens, ch.content);
    const vec =
      queryEmbedding.length && ch.embedding?.length
        ? Math.max(0, cosineSimilarity(queryEmbedding, ch.embedding))
        : 0;
    const score = queryEmbedding.length ? vec * 0.65 + kw * 0.35 : kw;
    return { ...ch, score };
  });

  if (!broad) scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, topK);

  // Attach material filenames (strictly owned by userId)
  const matIds = [...new Set(top.map((c) => String(c.material)))];
  const materials = await Material.find({ _id: { $in: matIds }, user: userId })
    .select('originalFileName title subjectName moduleUnit chapterName')
    .lean();
  const matMap = new Map(materials.map((m) => [String(m._id), m]));

  return top.map((ch) => {
    const mat = matMap.get(String(ch.material));
    return {
      materialId: ch.material,
      documentName: mat?.originalFileName || 'Study Notes',
      subjectName: mat?.subjectName || 'GENERAL',
      unitName: mat?.moduleUnit || '',
      chapterName: mat?.chapterName || '',
      pageNumber: ch.pageNumber || 1,
      sectionTitle: ch.sectionTitle || `Page ${ch.pageNumber || 1}`,
      content: ch.content,
      score: Number(ch.score.toFixed(3)),
    };
  });
}

/**
 * Best-effort embedding population for newly uploaded chunks (does not block upload on failure).
 */
async function embedMaterialChunks(chunks = []) {
  if (env.aiProvider !== 'gemini' || !env.geminiApiKey || !chunks.length) return;
  // Cap automatic embedding batch at 25 chunks per upload to stay within free-tier limits
  const batch = chunks.slice(0, 25);
  for (const ch of batch) {
    try {
      const vec = await generateEmbedding(ch.content);
      if (vec.length > 0) {
        await DocumentChunk.updateOne({ _id: ch._id }, { $set: { embedding: vec } });
      }
    } catch {
      // Stop early on rate limit or transient error; keyword fallback remains active
      break;
    }
  }
}

module.exports = {
  retrieveRelevantChunks,
  embedMaterialChunks,
  cosineSimilarity,
  keywordScore,
};
