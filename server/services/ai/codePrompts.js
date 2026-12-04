const ApiError = require('../../utils/ApiError');

const PROGRAMMING_LANGUAGES = [
  'Java',
  'Python',
  'C',
  'C++',
  'C#',
  'JavaScript',
  'TypeScript',
  'PHP',
  'Kotlin',
  'Swift',
  'Go',
  'Rust',
  'Node.js',
  'React / JSX',
];

const QUERY_DATA_LANGUAGES = [
  'SQL',
  'MySQL',
  'PostgreSQL',
  'MongoDB Query',
  'JSON',
  'XML',
  'YAML',
  'HTML',
  'CSS',
  'Bash / Shell',
];

const SUPPORTED_CODE_LANGUAGES = new Set([
  'Auto Detect Language',
  ...PROGRAMMING_LANGUAGES,
  ...QUERY_DATA_LANGUAGES,
]);

function getLanguageSpecificGuidance(lang) {
  if (['JSON', 'XML', 'YAML'].includes(lang)) {
    return 'Explain structure, keys, values, nesting, and formatting/validation issues.';
  }
  if (['SQL', 'MySQL', 'PostgreSQL', 'MongoDB Query'].includes(lang)) {
    return 'Explain queries, clauses, joins, filters, conditions, and database operations.';
  }
  if (['HTML', 'CSS'].includes(lang)) {
    return 'Explain elements, tags, attributes, selectors, and styling rules.';
  }
  return 'Explain variables, functions, loops, conditions, operators, program flow, and how lines connect with each other.';
}

function buildCodeExplainPrompt({ code, programmingLanguage, explanationLanguage }) {
  const lines = code.split(/\r?\n/);
  const numbered = lines.map((l, idx) => `${idx + 1}: ${l}`).join('\n');

  const isAuto = programmingLanguage === 'Auto Detect Language';
  const langTarget = isAuto
    ? 'First detect the exact programming, query, or data language (e.g., Java, Python, SQL, MySQL, JSON, HTML, CSS, JavaScript, etc.), then explain according to that language’s actual syntax rules.'
    : `Language selected: ${programmingLanguage}. ${getLanguageSpecificGuidance(programmingLanguage)}`;

  const expGuide =
    explanationLanguage === 'Hinglish'
      ? 'Write all explanations in clear, beginner-friendly Hinglish (Hindi in Roman/English script mixed with simple technical terms).'
      : 'Write all explanations in clear, beginner-friendly English, as if teaching a beginner.';

  return `You are a friendly coding & database tutor.
${langTarget}
${expGuide}

Important rules:
1. Support complete programs, single lines, small snippets, incomplete statements, SQL/MySQL queries, JSON/XML/YAML objects, and HTML/CSS snippets.
2. NEVER force a complete program. If code is incomplete, explain the visible portion clearly and mention what additional context/code may be needed.
3. Explain each non-empty line in "lineByLine" using its exact 1-based "lineNumber", including how it connects to other lines.
4. Check for real syntax or formatting errors. If a single-line snippet is valid as a standalone statement/query/pair, do NOT invent fake missing-program errors.
5. Provide "expectedOutput" (console output, query result, or rendered behavior) whenever applicable.

Code:
\`\`\`
${numbered}
\`\`\`

Return strictly valid JSON:
{
  "detectedLanguage": "${isAuto ? 'Detected language name' : programmingLanguage}",
  "summary": "2-3 sentence beginner-friendly overview of what this code/query/data does",
  "lineByLine": [
    {
      "lineNumber": 1,
      "code": "exact line text",
      "explanation": "beginner-friendly explanation of this line and how it connects"
    }
  ],
  "syntaxIssues": [
    {
      "lineNumber": 1,
      "issue": "clear description of syntax or formatting error",
      "suggestion": "how to fix it"
    }
  ],
  "correctedCode": "full corrected code ONLY if syntaxIssues is non-empty, otherwise empty string",
  "expectedOutput": "expected output, query result, or behavior"
}`;
}

function validateCodeExplainPayload(data, originalCode, requestedLang) {
  if (!data || typeof data !== 'object' || !data.summary || typeof data.summary !== 'string') {
    throw new ApiError(502, 'AI code explanation was missing required fields. Please retry.');
  }

  const rawLines = originalCode.split(/\r?\n/);
  const lineByLine = Array.isArray(data.lineByLine)
    ? data.lineByLine
        .filter((item) => item && typeof item.explanation === 'string')
        .map((item) => {
          const num = Number(item.lineNumber) || 1;
          return {
            lineNumber: num,
            code: String(item.code ?? rawLines[num - 1] ?? '').trimEnd(),
            explanation: item.explanation.trim(),
          };
        })
    : [];

  const syntaxIssues = Array.isArray(data.syntaxIssues)
    ? data.syntaxIssues
        .filter((s) => s && s.issue)
        .map((s) => ({
          lineNumber: Number(s.lineNumber) || 1,
          issue: String(s.issue).trim(),
          suggestion: String(s.suggestion || '').trim(),
        }))
    : [];

  return {
    detectedLanguage:
      requestedLang === 'Auto Detect Language'
        ? String(data.detectedLanguage || 'Detected Code').trim()
        : requestedLang,
    summary: data.summary.trim(),
    lineByLine,
    syntaxIssues,
    correctedCode: syntaxIssues.length > 0 ? String(data.correctedCode || '').trim() : '',
    expectedOutput: String(data.expectedOutput || 'No console output').trim(),
  };
}

function buildCodeLineDetailPrompt({ code, lineNumber, lineText, programmingLanguage, explanationLanguage }) {
  const langGuide =
    explanationLanguage === 'Hinglish'
      ? 'Explain in clear, beginner-friendly Hinglish (Hindi in Roman script + English coding terms).'
      : 'Explain in clear, beginner-friendly English.';

  return `You are a friendly ${programmingLanguage} tutor.
${langGuide}

Full code context:
\`\`\`
${code}
\`\`\`

The student clicked on Line ${lineNumber}:
\`${lineText}\`

Give a detailed, beginner-friendly explanation of Line ${lineNumber}: explain every important keyword, symbol, operator, or key, why this line is used, and how it connects with other lines.

Return strictly valid JSON:
{
  "lineNumber": ${lineNumber},
  "detailedExplanation": "Clear, thorough beginner-friendly explanation of this specific line",
  "keyTerms": ["term1: short meaning", "term2: short meaning"]
}`;
}

function validateCodeLineDetailPayload(data, lineNumber) {
  if (!data || typeof data !== 'object' || !data.detailedExplanation) {
    throw new ApiError(502, 'AI detailed line explanation was empty. Please retry.');
  }
  return {
    lineNumber: Number(data.lineNumber) || lineNumber,
    detailedExplanation: String(data.detailedExplanation).trim(),
    keyTerms: Array.isArray(data.keyTerms)
      ? data.keyTerms.map((t) => String(t).trim()).filter(Boolean)
      : [],
  };
}

module.exports = {
  PROGRAMMING_LANGUAGES,
  QUERY_DATA_LANGUAGES,
  SUPPORTED_CODE_LANGUAGES,
  buildCodeExplainPrompt,
  validateCodeExplainPayload,
  buildCodeLineDetailPrompt,
  validateCodeLineDetailPayload,
};
