const express = require('express');
const {
  generateQuiz,
  getQuizById,
  submitQuiz,
  getQuizAttempts,
} = require('../controllers/quizController');
const { protect } = require('../middleware/authMiddleware');
const { aiLimiter } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

router.use(protect);

router.get('/attempts', getQuizAttempts);
router.post('/generate', aiLimiter, generateQuiz);
router.get('/:id', getQuizById);
router.post('/:id/submit', submitQuiz);

module.exports = router;
