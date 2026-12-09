const ApiError = require('../../utils/ApiError');

function stripMarkdownSymbols(text = '') {
  return String(text)
    .replace(/\r\n/g, '\n')
    .replace(/```[\w-]*\n?/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/(^|\s)\*([^*\n]+)\*(?=\s|$|[.,;:!?])/g, '$1$2')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/^\s*[-*_]{3,}\s*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildExplanationPrompt({ topic, question, mode, language, length, contextText }) {
  const target = question ? `${topic} — specifically answering: "${question}"` : topic;

  const guided = /first major topic|next not-yet-explained topic/i.test(topic);
  const modeGuide =
    mode === 'Beginner'
      ? 'Use very simple everyday language and relatable analogies so a beginner grasps it immediately.'
      : mode === 'Deep dive'
      ? 'Provide a thorough technical explanation including formal concepts, edge cases, and deeper mechanisms.'
      : 'Structure the answer clearly for a college/MCA examination with crisp definitions and key points.';

  const langGuide =
    language === 'Hinglish'
      ? 'Write the explanation in natural Hinglish (Hindi written in Roman/English script mixed with clear English technical terms).'
      : 'Write in clear, readable academic English.';

  const lengthGuide =
    length === 'Short'
      ? 'Keep the summary concise (2-3 crisp sentences) and provide 2-3 short bullet points.'
      : 'Teach like a patient classroom teacher. Structure the "summary" clearly in point-wise format (numbered points 1., 2., 3. with short plain-text headings on separate lines): start with intuition/definition, explain the mechanism step by step, give a worked example or relatable scenario, mention common confusion, and end with a short recap. Put 4-6 crisp takeaways in "points".';

  return `You are an expert college tutor helping an MCA student.
Topic to explain: ${target}
Mode: ${mode} (${modeGuide})
Language: ${language} (${langGuide})
Length: ${length} (${lengthGuide})

Formatting rule (VERY IMPORTANT): Write in clean plain text only. Do NOT use Markdown symbols like **, *, ###, ##, \`\`, or --- anywhere in your text. Use numbered points (1., 2., 3.) and plain line breaks for structure.

${contextText ? `Student's uploaded study notes context:\n"""\n${contextText}\n"""\nPrioritize accuracy with these notes.` : 'No document selected; explain from standard computer science / academic knowledge.'}

${guided ? 'This is a guided lesson request. Identify a real topic from the provided notes and teach it fully. For the first topic, begin at the start of the material. For the next topic, move forward beyond the previous topic named in the question. Never answer with only a topic list. Ground claims in the notes.' : 'Use the selected notes as the primary source, and teach the requested concept with a relevant example.'}

Return strictly valid JSON matching this exact structure:
{
  "title": "Short clear topic title",
  "summary": "Main explanation paragraph(s)",
  "exampleLabel": "short label like 'example' or 'exam example'",
  "exampleCode": "One crisp concrete example, formula, or ASCII diagram line",
  "points": ["Key point 1", "Key point 2", "Key point 3"],
  "pros": ["Advantage 1", "Advantage 2"],
  "cons": ["Limitation or trade-off 1", "Limitation or trade-off 2"]
}`;
}

function validateExplanationPayload(data) {
  if (!data || typeof data !== 'object' || !data.summary || typeof data.summary !== 'string') {
    throw new ApiError(502, 'AI explanation response was missing required fields. Please retry.');
  }

  return {
    title: stripMarkdownSymbols(data.title || 'Concept Explanation'),
    summary: stripMarkdownSymbols(data.summary),
    exampleLabel: stripMarkdownSymbols(data.exampleLabel || 'example'),
    exampleCode: String(data.exampleCode || '').trim(),
    points: Array.isArray(data.points) ? data.points.map((p) => stripMarkdownSymbols(p)).filter(Boolean) : [],
    pros: Array.isArray(data.pros) ? data.pros.map((p) => stripMarkdownSymbols(p)).filter(Boolean) : [],
    cons: Array.isArray(data.cons) ? data.cons.map((c) => stripMarkdownSymbols(c)).filter(Boolean) : [],
  };
}

function buildSummaryPrompt({ documentName, summaryType, language = 'English', contextText }) {
  const schemaHint = {
    short: '{ "summary": "A concise 1-paragraph summary (4-6 sentences)" }',
    detailed: '{ "summary": "A comprehensive point-wise summary (numbered 1., 2., 3. with clear plain-text section titles) covering all major concepts" }',
    unitWise: '{ "items": [{ "unit": "Unit/Section heading", "summary": "Point-wise key takeaways for this unit" }] }',
    definitions: '{ "items": [{ "term": "Key Term", "def": "Clear exam-ready definition" }] }',
    revisionPoints: '{ "points": ["High-yield revision bullet 1", "High-yield revision bullet 2"] }',
    topicBreakdown: '{ "items": [{ "unit": "Topic name", "summary": "Focused point-wise breakdown of this topic" }] }',
  }[summaryType] || '{ "summary": "Concise summary" }';

  const langGuide =
    language === 'Hinglish'
      ? 'Write all summary explanations, definitions, and bullet points in natural Hinglish (Hindi written in Roman/English script mixed with clear English technical terms).'
      : 'Write in clear, readable academic English.';

  return `Summarize the following study material: "${documentName}".
Summary format requested: ${summaryType}.
Language: ${language} (${langGuide})
Formatting rule: Write in clean plain text only. Use numbered points (1., 2., 3.) for detailed explanations and NEVER use Markdown symbols like **, *, ###, ##, \`\`, or ---.

Study material text:
"""
${contextText}
"""

Return strictly valid JSON matching this schema:
${schemaHint}`;
}

function validateSummaryPayload(data, summaryType) {
  if (!data || typeof data !== 'object') {
    throw new ApiError(502, 'AI summary response was invalid. Please retry.');
  }

  if (summaryType === 'short' || summaryType === 'detailed') {
    if (!data.summary || typeof data.summary !== 'string') {
      throw new ApiError(502, 'AI summary text was missing. Please retry.');
    }
    return { text: stripMarkdownSymbols(data.summary) };
  }

  if (summaryType === 'revisionPoints') {
    if (!Array.isArray(data.points) || data.points.length === 0) {
      throw new ApiError(502, 'AI revision points were empty. Please retry.');
    }
    return { points: data.points.map((p) => stripMarkdownSymbols(p)).filter(Boolean) };
  }

  if (summaryType === 'definitions') {
    if (!Array.isArray(data.items) || data.items.length === 0) {
      throw new ApiError(502, 'AI definitions list was empty. Please retry.');
    }
    return {
      items: data.items
        .filter((i) => i && i.term && i.def)
        .map((i) => ({ term: stripMarkdownSymbols(i.term), def: stripMarkdownSymbols(i.def) })),
    };
  }

  // unitWise or topicBreakdown
  if (!Array.isArray(data.items) || data.items.length === 0) {
    throw new ApiError(502, 'AI unit-wise breakdown was empty. Please retry.');
  }
  return {
    items: data.items
      .filter((i) => i && i.unit && i.summary)
      .map((i) => ({ unit: stripMarkdownSymbols(i.unit), summary: stripMarkdownSymbols(i.summary) })),
  };
}

function buildQuestionsPrompt({ subject, moduleUnit, topic, questionType, count, contextText }) {
  return `Generate ${count} important college/MCA exam questions (NO MCQs or multiple-choice quizzes).
Subject: ${subject}
Module/Unit: ${moduleUnit}
Topic: ${topic}
Requested Question Type: ${questionType === 'All' ? 'Mix of Short-answer, Long-answer, Definition, Conceptual, and Exam-oriented' : questionType}

${contextText ? `Reference study material:\n"""\n${contextText}\n"""` : 'Use standard university syllabus depth for this topic.'}

Return strictly valid JSON:
{
  "questions": [
    {
      "question": "Full written exam question",
      "type": "Short-answer | Long-answer | Definition | Conceptual | Exam-oriented",
      "marks": "e.g., 3 Marks or 5 Marks or 8 Marks",
      "answerOutline": "2-3 sentence scoring outline of what the student should write"
    }
  ]
}`;
}

const VALID_Q_TYPES = new Set([
  'Short-answer',
  'Long-answer',
  'Definition',
  'Conceptual',
  'Exam-oriented',
]);

function validateQuestionsPayload(data) {
  if (!data || !Array.isArray(data.questions) || data.questions.length === 0) {
    throw new ApiError(502, 'AI did not return a valid question list. Please retry.');
  }

  const cleaned = data.questions
    .filter((q) => q && q.question)
    .map((q) => ({
      question: String(q.question).trim(),
      type: VALID_Q_TYPES.has(q.type) ? q.type : 'Exam-oriented',
      marks: String(q.marks || '5 Marks').trim(),
      answerOutline: String(q.answerOutline || '').trim(),
    }));

  if (cleaned.length === 0) {
    throw new ApiError(502, 'AI question list was empty. Please retry.');
  }
  return cleaned;
}

function buildFlashcardsPrompt({ subject, topic, count, contextText }) {
  return `Generate ${count} concise, high-value active-recall study flashcards for an MCA/college student.
Subject: ${subject}
Topic focus: ${topic}

${contextText ? `Source study material:\n"""\n${contextText}\n"""` : 'Use standard academic syllabus knowledge.'}

Return strictly valid JSON:
{
  "flashcards": [
    {
      "front": "Clear question or prompt on the front of the card",
      "back": "Crisp, memorable answer on the back (1-3 sentences)",
      "topic": "Short subtopic label",
      "difficulty": "Easy | Okay | Difficult"
    }
  ]
}`;
}

function validateFlashcardsPayload(data) {
  if (!data || !Array.isArray(data.flashcards) || data.flashcards.length === 0) {
    throw new ApiError(502, 'AI did not return valid flashcards. Please retry.');
  }

  const validDiffs = new Set(['Easy', 'Okay', 'Difficult']);
  const cleaned = data.flashcards
    .filter((fc) => fc && fc.front && fc.back)
    .map((fc) => ({
      front: String(fc.front).trim(),
      back: String(fc.back).trim(),
      topic: String(fc.topic || 'Core Concept').trim(),
      difficulty: validDiffs.has(fc.difficulty) ? fc.difficulty : 'Okay',
    }));

  if (cleaned.length === 0) {
    throw new ApiError(502, 'AI flashcards list was empty. Please retry.');
  }
  return cleaned;
}

module.exports = {
  stripMarkdownSymbols,
  buildExplanationPrompt,
  validateExplanationPayload,
  buildSummaryPrompt,
  validateSummaryPayload,
  buildQuestionsPrompt,
  validateQuestionsPayload,
  buildFlashcardsPrompt,
  validateFlashcardsPayload,
};
