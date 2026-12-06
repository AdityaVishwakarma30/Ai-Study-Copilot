const express = require('express');
const {
  getProgressOverview,
  upsertTopicProgress,
  logStudySession,
  deleteTopicProgress,
  deleteStudySession,
} = require('../controllers/progressController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/', getProgressOverview);
router.post('/topics', upsertTopicProgress);
router.delete('/topics/:id', deleteTopicProgress);
router.post('/sessions', logStudySession);
router.delete('/sessions/:id', deleteStudySession);

module.exports = router;
