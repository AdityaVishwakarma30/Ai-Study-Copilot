const express = require('express');
const {
  getProgressOverview,
  upsertTopicProgress,
  logStudySession,
} = require('../controllers/progressController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/', getProgressOverview);
router.post('/topics', upsertTopicProgress);
router.post('/sessions', logStudySession);

module.exports = router;
