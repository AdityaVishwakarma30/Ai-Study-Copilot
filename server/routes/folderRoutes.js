const express = require('express');
const {
  getFolderTree,
  createFolder,
  updateFolder,
  deleteFolder,
} = require('../controllers/folderController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.route('/').get(getFolderTree).post(createFolder);
router.route('/:id').patch(updateFolder).delete(deleteFolder);

module.exports = router;
