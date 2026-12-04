const express = require('express');
const {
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
} = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');
const { aiLimiter } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

router.use(protect);

router.post('/explain', aiLimiter, explainTopic);

router.post('/summarize', aiLimiter, summarizeMaterial);
router.get('/summaries', getSummaries);

router.post('/questions', aiLimiter, generateQuestions);
router.get('/questions', getQuestionSets);

router.post('/flashcards/generate', aiLimiter, generateFlashcards);
router.get('/flashcards', getFlashcards);
router.patch('/flashcards/:id', updateFlashcard);
router.delete('/flashcards/:id', deleteFlashcard);

router.post('/code-explain', aiLimiter, explainCode);
router.post('/code-explain-line', aiLimiter, explainCodeLine);

module.exports = router;
