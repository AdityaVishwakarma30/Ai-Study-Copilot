const express = require('express');
const {
  uploadMaterial,
  uploadMultipleMaterials,
  getMaterials,
  getMaterialById,
  updateMaterial,
  deleteMaterial,
  bulkDeleteMaterials,
} = require('../controllers/materialController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getMaterials);
router.post('/upload', upload.single('file'), uploadMaterial);
router.post('/upload-multiple', upload.array('files', 10), uploadMultipleMaterials);
router.post('/bulk-delete', bulkDeleteMaterials);
router.get('/:id', getMaterialById);
router.patch('/:id', updateMaterial);
router.delete('/:id', deleteMaterial);

module.exports = router;
