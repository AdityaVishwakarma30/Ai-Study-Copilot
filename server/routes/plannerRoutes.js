const express = require('express');
const {
  getTasks,
  createTask,
  updateTask,
  rescheduleIncomplete,
  deleteTask,
  generatePlan,
} = require('../controllers/plannerController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.post('/generate', generatePlan);
router.get('/tasks', getTasks);
router.post('/tasks', createTask);
router.post('/tasks/reschedule', rescheduleIncomplete);
router.patch('/tasks/:id', updateTask);
router.delete('/tasks/:id', deleteTask);

module.exports = router;
