const ApiError = require('../../utils/ApiError');

function buildQuizPrompt({ documentName, difficulty, count, contextText }) {
  return `You are creating a multiple-choice quiz strictly from the student's uploaded study notes below.

Document: "${documentName}"
Difficulty: ${difficulty}
Requested number of MCQs: ${count}

Strict rules:
1. EVERY question, option, and explanation MUST come strictly from the provided study material text. Do NOT use outside internet knowledge or invent unsupported facts.
2. If the provided text does NOT contain enough information to create at least ${Math.min(count, 3)} well-supported MCQs, set "enoughInfo": false and write a helpful "insufficientMessage" explaining why.
3. Otherwise set "enoughInfo": true and generate up to ${count} MCQs (if the text only supports fewer distinct questions without repeating or inventing facts, generate as many well-grounded questions as the notes genuinely support).
4. Each MCQ must have:
   - "question": clear question text
   - "options": array of EXACTLY 4 distinct options (1 clearly correct + 3 plausible but incorrect distractors)
   - "correctIndex": integer 0, 1, 2, or 3
   - "explanation": short 1-2 sentence explanation grounded in the notes
   - "topic": short 2-4 word topic label from the notes

Study Material Excerpts:
"""
${contextText}
"""

Return strictly valid JSON:
{
  "enoughInfo": true,
  "insufficientMessage": "",
  "questions": [
    {
      "question": "...",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "...",
      "topic": "..."
    }
  ]
}`;
}

function validateQuizPayload(data) {
  if (!data || typeof data !== 'object') {
    throw new ApiError(502, 'AI returned an invalid quiz response. Please retry.');
  }

  if (data.enoughInfo === false) {
    return {
      enoughInfo: false,
      insufficientMessage:
        String(data.insufficientMessage || '').trim() ||
        'This document does not contain enough information to generate a grounded quiz.',
      questions: [],
    };
  }

  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    throw new ApiError(502, 'AI did not return any quiz questions. Please retry.');
  }

  const validQuestions = data.questions
    .filter(
      (q) =>
        q &&
        typeof q.question === 'string' &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        Number.isInteger(Number(q.correctIndex)) &&
        Number(q.correctIndex) >= 0 &&
        Number(q.correctIndex) <= 3
    )
    .map((q) => ({
      question: q.question.trim(),
      options: q.options.map((opt) => String(opt).trim()),
      correctIndex: Number(q.correctIndex),
      explanation: String(q.explanation || 'Grounded in your uploaded notes.').trim(),
      topic: String(q.topic || 'Core Concept').trim(),
    }));

  if (validQuestions.length === 0) {
    throw new ApiError(502, 'AI quiz questions failed validation. Please retry.');
  }

  return {
    enoughInfo: true,
    insufficientMessage: '',
    questions: validQuestions,
  };
}

module.exports = { buildQuizPrompt, validateQuizPayload };
