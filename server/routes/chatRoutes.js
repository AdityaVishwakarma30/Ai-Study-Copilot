const express = require('express');
const {
  getSessions,
  createSession,
  getSessionMessages,
  deleteSession,
  askNotes,
} = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');
const { aiLimiter } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

router.use(protect);

router.get('/sessions', getSessions);
router.post('/sessions', createSession);
router.get('/sessions/:id/messages', getSessionMessages);
router.delete('/sessions/:id', deleteSession);
router.post('/ask', aiLimiter, askNotes);

module.exports = router;
