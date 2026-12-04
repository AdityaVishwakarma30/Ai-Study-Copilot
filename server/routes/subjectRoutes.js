const express = require('express');
const {
  getSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
} = require('../controllers/subjectController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.route('/').get(getSubjects).post(createSubject);
router.route('/:id').patch(updateSubject).delete(deleteSubject);

module.exports = router;
